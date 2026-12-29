import { randomUUID } from "node:crypto";
import { z } from "zod";
import { pool, withTransaction } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { phoneSchema, todayIso } from "../utils/validation.js";

const needSelect = `SELECT n.id AS internal_id,n.code AS id,n.type,n.description,n.target_amount AS amount,n.zakat_eligible AS zakatEligible,
  COALESCE(SUM(CASE WHEN d.status<>'Cancelled' THEN d.amount ELSE 0 END),0) AS collected,n.status
  FROM donation_needs n LEFT JOIN donations d ON d.need_id=n.id`;
export async function listNeeds(req, res) {
  const [rows] = await pool.query(
    `${needSelect} GROUP BY n.id ORDER BY n.created_at DESC`,
  );
  res.json(
    rows.map(({ internal_id, ...r }) => ({
      ...r,
      amount: Number(r.amount),
      collected: Number(r.collected),
      zakatEligible: Boolean(r.zakatEligible),
    })),
  );
}
function statusFor(collected, target, current) {
  if (current === "Closed") return current;
  if (collected >= target) return "Completed";
  if (collected > 0) return "In Progress";
  return "Pending";
}
export async function createNeed(req, res) {
  const i = z
    .object({
      type: z.string().min(2).max(100),
      description: z.string().min(2).max(5000),
      amount: z.coerce.number().positive().max(100000000),
      zakatEligible: z.coerce.boolean().optional().default(false),
    })
    .parse(req.body);
  const code = `ND-${Date.now().toString().slice(-8)}`;
  await pool.execute(
    "INSERT INTO donation_needs (code,type,description,target_amount,zakat_eligible,created_by) VALUES (?,?,?,?,?,?)",
    [code, i.type, i.description, i.amount, i.zakatEligible, req.user.id],
  );
  res.status(201).json({ id: code });
}
export async function updateNeed(req, res) {
  const i = z
    .object({
      type: z.string().min(2).max(100),
      description: z.string().min(2).max(5000),
      amount: z.coerce.number().positive().max(100000000),
      zakatEligible: z.coerce.boolean().optional().default(false),
    })
    .parse(req.body);
  const [x] = await pool.execute(
    "UPDATE donation_needs SET type=?,description=?,target_amount=?,zakat_eligible=? WHERE code=?",
    [i.type, i.description, i.amount, i.zakatEligible, req.params.id],
  );
  if (!x.affectedRows) throw new AppError(404, "Donation need not found.");
  res.json({ message: "Donation need updated." });
}
export async function removeNeed(req, res) {
  const [[count]] = await pool.execute(
    "SELECT COUNT(*) AS total FROM donations d JOIN donation_needs n ON n.id=d.need_id WHERE n.code=?",
    [req.params.id],
  );
  if (Number(count.total))
    throw new AppError(
      409,
      "A need with donation records cannot be deleted; close it instead.",
    );
  const [x] = await pool.execute("DELETE FROM donation_needs WHERE code=?", [
    req.params.id,
  ]);
  if (!x.affectedRows) throw new AppError(404, "Donation need not found.");
  res.status(204).end();
}
export async function listDonations(req, res) {
  const params = [];
  let where = "";
  if (req.user.role !== "admin") {
    where = " WHERE d.donor_user_id=?";
    params.push(req.user.id);
  }
  const [rows] = await pool.execute(
    `SELECT d.id,d.reference_no AS reference,n.type AS need,d.donation_kind AS donationKind,d.amount,
     DATE_FORMAT(d.donated_at,'%b %d, %Y') AS date,DATE_FORMAT(d.donated_at,'%Y-%m-%d') AS donatedOn,
     DATE_FORMAT(COALESCE(d.confirmed_at,d.donated_at),'%Y-%m-%d') AS paidOn,
     d.status,u.public_id AS userId,u.name AS donorName,u.email AS donorEmail
     FROM donations d JOIN donation_needs n ON n.id=d.need_id JOIN users u ON u.id=d.donor_user_id${where} ORDER BY d.donated_at DESC`,
    params,
  );
  res.json(
    rows.map((r) => ({ ...r, id: String(r.id), amount: Number(r.amount) })),
  );
}
export async function donate(req, res) {
  const i = z
    .object({
      needId: z.string().optional(),
      need: z.string().optional(),
      amount: z.coerce.number().positive().max(100000000),
      donationKind: z
        .enum([
          "Zakat",
          "Sadaqah",
          "Fitrana",
          "Education Support",
          "General Donation",
        ])
        .optional()
        .default("General Donation"),
      status: z
        .enum(["Pledged", "Received", "Delivered"])
        .optional()
        .default("Pledged"),
    })
    .refine((value) => value.needId || value.need, {
      message: "A donation need is required.",
      path: ["needId"],
    })
    .passthrough()
    .parse(req.body);
  const result = await withTransaction(async (c) => {
    let need;
    if (i.needId)
      [[need]] = await c.execute(
        "SELECT * FROM donation_needs WHERE code=? FOR UPDATE",
        [i.needId],
      );
    else
      [[need]] = await c.execute(
        "SELECT * FROM donation_needs WHERE type=? FOR UPDATE",
        [i.need],
      );
    if (!need) throw new AppError(404, "Donation need not found.");
    if (["Completed", "Closed"].includes(need.status))
      throw new AppError(
        409,
        "This donation need is no longer accepting pledges.",
      );
    if (i.donationKind === "Zakat" && !need.zakat_eligible)
      throw new AppError(422, "This need has not been verified as Zakat eligible. Please choose another giving type.");
    const ref = `DON-${randomUUID().slice(0, 8).toUpperCase()}`;
    const [x] = await c.execute(
      "INSERT INTO donations (reference_no,need_id,donor_user_id,donation_kind,amount,status,donated_at) VALUES (?,?,?,?,?,?,NOW())",
      [ref, need.id, req.user.id, i.donationKind, i.amount, i.status],
    );
    const [[sum]] = await c.execute(
      "SELECT COALESCE(SUM(amount),0) AS total FROM donations WHERE need_id=? AND status<>'Cancelled'",
      [need.id],
    );
    await c.execute("UPDATE donation_needs SET status=? WHERE id=?", [
      statusFor(Number(sum.total), Number(need.target_amount), need.status),
      need.id,
    ]);
    return { x, ref };
  });
  res
    .status(201)
    .json({ id: String(result.x.insertId), reference: result.ref });
}
export async function removeDonation(req, res) {
  await withTransaction(async (c) => {
    const [[d]] = await c.execute(
      "SELECT need_id FROM donations WHERE id=? FOR UPDATE",
      [req.params.id],
    );
    if (!d) throw new AppError(404, "Donation not found.");
    await c.execute("DELETE FROM donations WHERE id=?", [req.params.id]);
    const [[need]] = await c.execute(
      "SELECT target_amount,status FROM donation_needs WHERE id=? FOR UPDATE",
      [d.need_id],
    );
    const [[sum]] = await c.execute(
      "SELECT COALESCE(SUM(amount),0) AS total FROM donations WHERE need_id=? AND status<>'Cancelled'",
      [d.need_id],
    );
    await c.execute("UPDATE donation_needs SET status=? WHERE id=?", [
      statusFor(Number(sum.total), Number(need.target_amount), need.status),
      d.need_id,
    ]);
  });
  res.status(204).end();
}

const zakatProfileSchema = z.object({
  zakatYear: z.coerce.number().int().min(2020).max(2100),
  goldValue: z.coerce.number().min(0).max(10000000000),
  silverValue: z.coerce.number().min(0).max(10000000000),
  cashSavings: z.coerce.number().min(0).max(10000000000),
  investments: z.coerce.number().min(0).max(10000000000),
  businessAssets: z.coerce.number().min(0).max(10000000000),
  receivables: z.coerce.number().min(0).max(10000000000),
  liabilities: z.coerce.number().min(0).max(10000000000),
  nisabThreshold: z.coerce.number().min(0).max(10000000000),
});

function serializeZakatProfile(row) {
  if (!row) return null;
  return {
    zakatYear: Number(row.zakat_year),
    goldValue: Number(row.gold_value),
    silverValue: Number(row.silver_value),
    cashSavings: Number(row.cash_savings),
    investments: Number(row.investments),
    businessAssets: Number(row.business_assets),
    receivables: Number(row.receivables),
    liabilities: Number(row.liabilities),
    nisabThreshold: Number(row.nisab_threshold),
    calculatedDue: Number(row.calculated_due),
    updatedAt: row.updated_at,
  };
}

export async function getZakatProfile(req, res) {
  const year = Number(req.query.year || new Date().getFullYear());
  if (!Number.isInteger(year) || year < 2020 || year > 2100)
    throw new AppError(422, "Invalid Zakat year.");
  const [[row]] = await pool.execute(
    "SELECT * FROM zakat_profiles WHERE donor_user_id=? AND zakat_year=?",
    [req.user.id, year],
  );
  res.json(serializeZakatProfile(row));
}

export async function saveZakatProfile(req, res) {
  const input = zakatProfileSchema.parse(req.body);
  const totalAssets = input.goldValue + input.silverValue + input.cashSavings + input.investments + input.businessAssets + input.receivables;
  const netAssets = Math.max(0, totalAssets - input.liabilities);
  const calculatedDue = input.nisabThreshold > 0 && netAssets >= input.nisabThreshold ? Number((netAssets * 0.025).toFixed(2)) : 0;
  await pool.execute(
    `INSERT INTO zakat_profiles
     (donor_user_id,zakat_year,gold_value,silver_value,cash_savings,investments,business_assets,receivables,liabilities,nisab_threshold,calculated_due)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE gold_value=VALUES(gold_value),silver_value=VALUES(silver_value),cash_savings=VALUES(cash_savings),investments=VALUES(investments),business_assets=VALUES(business_assets),receivables=VALUES(receivables),liabilities=VALUES(liabilities),nisab_threshold=VALUES(nisab_threshold),calculated_due=VALUES(calculated_due)`,
    [req.user.id, input.zakatYear, input.goldValue, input.silverValue, input.cashSavings, input.investments, input.businessAssets, input.receivables, input.liabilities, input.nisabThreshold, calculatedDue],
  );
  const [[row]] = await pool.execute(
    "SELECT * FROM zakat_profiles WHERE donor_user_id=? AND zakat_year=?",
    [req.user.id, input.zakatYear],
  );
  res.json(serializeZakatProfile(row));
}

export async function updateDonationStatus(req, res) {
  const input = z.object({ status: z.enum(["Pledged", "Received", "Delivered", "Cancelled"]) }).parse(req.body);
  await withTransaction(async (connection) => {
    const [[donation]] = await connection.execute("SELECT need_id FROM donations WHERE id=? FOR UPDATE", [req.params.id]);
    if (!donation) throw new AppError(404, "Donation not found.");
    await connection.execute(
      "UPDATE donations SET status=?,confirmed_at=CASE WHEN ? IN ('Received','Delivered') THEN COALESCE(confirmed_at,NOW()) ELSE confirmed_at END WHERE id=?",
      [input.status, input.status, req.params.id],
    );
    const [[need]] = await connection.execute("SELECT target_amount,status FROM donation_needs WHERE id=? FOR UPDATE", [donation.need_id]);
    const [[sum]] = await connection.execute("SELECT COALESCE(SUM(amount),0) AS total FROM donations WHERE need_id=? AND status<>'Cancelled'", [donation.need_id]);
    await connection.execute("UPDATE donation_needs SET status=? WHERE id=?", [statusFor(Number(sum.total), Number(need.target_amount), need.status), donation.need_id]);
  });
  res.json({ message: "Donation status updated." });
}

export async function listInKind(req, res) {
  const params = [];
  const where = req.user.role === "admin" ? "" : " WHERE ik.donor_user_id=?";
  if (req.user.role !== "admin") params.push(req.user.id);
  const [donations] = await pool.execute(
    `SELECT ik.id,ik.reference_no AS reference,ik.category,ik.donor_phone AS phone,
     ik.pickup_address AS pickupAddress,ik.preferred_date AS preferredDate,
     ik.notes,ik.status,ik.created_at AS createdAt,u.name AS donorName,u.email AS donorEmail
     FROM in_kind_donations ik JOIN users u ON u.id=ik.donor_user_id${where}
     ORDER BY ik.created_at DESC`,
    params,
  );
  if (!donations.length) return res.json([]);
  const [items] = await pool.query(
    `SELECT donation_id,item_name AS name,quantity,unit,item_condition AS itemCondition
     FROM in_kind_donation_items WHERE donation_id IN (?) ORDER BY id`,
    [donations.map((donation) => donation.id)],
  );
  res.json(
    donations.map((donation) => ({
      ...donation,
      id: String(donation.id),
      items: items
        .filter((item) => item.donation_id === donation.id)
        .map(({ donation_id, ...item }) => ({ ...item, quantity: Number(item.quantity) })),
    })),
  );
}

export async function createInKind(req, res) {
  const input = z
    .object({
      category: z.enum(["Ration", "Clothing", "Footwear", "Household", "Other"]),
      phone: phoneSchema,
      pickupAddress: z.string().trim().min(10).max(500),
      preferredDate: z.iso.date(),
      notes: z.string().trim().max(1000).optional().default(""),
      items: z
        .array(
          z.object({
            name: z.string().trim().min(2).max(120),
            quantity: z.coerce.number().positive().max(100000),
            unit: z.enum(["Packet", "Kg", "Litre", "Piece", "Pair", "Box", "Bag", "Carton"]),
            itemCondition: z.enum(["New", "Sealed", "Good"]),
          }),
        )
        .min(1)
        .max(20),
    })
    .parse(req.body);
  if (input.preferredDate < todayIso())
    throw new AppError(422, "Pickup date cannot be in the past.");
  if (input.category === "Ration" && input.items.some((item) => item.itemCondition !== "Sealed"))
    throw new AppError(422, "Ration and food items must be sealed.");
  const reference = `INK-${randomUUID().slice(0, 8).toUpperCase()}`;
  const id = await withTransaction(async (connection) => {
    const [result] = await connection.execute(
      `INSERT INTO in_kind_donations
       (reference_no,donor_user_id,category,donor_phone,pickup_address,preferred_date,notes)
       VALUES (?,?,?,?,?,?,?)`,
      [reference, req.user.id, input.category, input.phone, input.pickupAddress, input.preferredDate, input.notes || null],
    );
    for (const item of input.items)
      await connection.execute(
        `INSERT INTO in_kind_donation_items
         (donation_id,item_name,quantity,unit,item_condition) VALUES (?,?,?,?,?)`,
        [result.insertId, item.name, item.quantity, item.unit, item.itemCondition],
      );
    return result.insertId;
  });
  res.status(201).json({ id: String(id), reference });
}

export async function updateInKindStatus(req, res) {
  const input = z.object({ status: z.enum(["Pledged", "Scheduled", "Received", "Distributed", "Cancelled"]) }).parse(req.body);
  const [result] = await pool.execute(
    "UPDATE in_kind_donations SET status=? WHERE id=?",
    [input.status, req.params.id],
  );
  if (!result.affectedRows) throw new AppError(404, "In-kind donation not found.");
  res.json({ message: "In-kind donation status updated." });
}

export async function removeInKind(req, res) {
  const [result] = await pool.execute(
    "DELETE FROM in_kind_donations WHERE id=?",
    [req.params.id],
  );
  if (!result.affectedRows) throw new AppError(404, "In-kind donation not found.");
  res.status(204).end();
}
