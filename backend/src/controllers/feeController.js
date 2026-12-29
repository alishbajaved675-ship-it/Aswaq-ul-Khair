import { z } from "zod";
import { access, unlink } from "node:fs/promises";
import path from "node:path";
import { pool } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { todayIso } from "../utils/validation.js";
import { feeProofRoot } from "../middleware/feeProofUpload.js";

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const money = z.coerce.number().min(0).max(10000000);
const voucherInput = z.object({
  studentId: z.string().min(1).optional(), courseId: z.union([z.string(), z.number()]).optional(),
  month: z.coerce.number().int().min(1).max(12), year: z.coerce.number().int().min(2020).max(2100),
  tuitionFee: money, hostelFee: money.default(0), otherCharges: money.default(0),
  discount: money.default(0), previousBalance: money.default(0), dueDate: z.iso.date(),
  notes: z.string().max(500).optional().default(""),
});

function totalFor(input) {
  const total = input.tuitionFee + input.hostelFee + input.otherCharges + input.previousBalance - input.discount;
  if (total <= 0) throw new AppError(422, "Voucher total must be greater than zero.");
  return Number(total.toFixed(2));
}
const voucherNo = (studentId, year, month) => `AKF-${year}${String(month).padStart(2, "0")}-${studentId}`;
function validateVoucherYear(input) {
  const currentYear = Number(todayIso().slice(0, 4));
  if (input.year < currentYear) throw new AppError(422, `Fee vouchers cannot be generated for a year before ${currentYear}.`);
}
const mapVoucher = (row) => ({
  ...row, id: String(row.id), requestId: row.requestId ? String(row.requestId) : null,
  month: months[Number(row.billingMonth) - 1],
  status: row.status === "Unpaid" && String(row.dueDate).slice(0, 10) < todayIso() ? "Overdue" : row.status,
});

export async function list(req, res) {
  const params = []; let joins = ""; let where = "";
  if (req.user.role === "student") { where = " WHERE s.user_id=?"; params.push(req.user.id); }
  if (req.user.role === "parent") { joins = " JOIN student_guardians sg ON sg.student_id=s.id"; where = " WHERE sg.parent_user_id=?"; params.push(req.user.id); }
  if (["donor", "teacher"].includes(req.user.role)) return res.json([]);
  const [rows] = await pool.execute(
    `SELECT f.id,s.roll_no AS studentId,s.name AS studentName,f.amount,MONTHNAME(STR_TO_DATE(f.billing_month, '%m')) AS month,
     f.billing_year AS year,f.payment_date AS paymentDate FROM fee_payments f JOIN students s ON s.id=f.student_id${joins}${where}
     ORDER BY f.payment_date DESC`, params);
  res.json(rows.map((r) => ({ ...r, id: String(r.id) })));
}

export async function listVouchers(req, res) {
  if (["teacher", "donor"].includes(req.user.role)) return res.json([]);
  const params = []; let guardianJoin = ""; let where = "";
  if (req.user.role === "student") { where = "WHERE s.user_id=?"; params.push(req.user.id); }
  if (req.user.role === "parent") { guardianJoin = "JOIN student_guardians sg ON sg.student_id=s.id"; where = "WHERE sg.parent_user_id=?"; params.push(req.user.id); }
  const [rows] = await pool.execute(
    `SELECT v.id,v.voucher_no AS voucherNo,s.roll_no AS studentId,s.name AS studentName,COALESCE(c.name,'Not assigned') AS courseName,
      v.billing_month AS billingMonth,v.billing_year AS year,v.tuition_fee AS tuitionFee,v.hostel_fee AS hostelFee,
      v.other_charges AS otherCharges,v.discount,v.previous_balance AS previousBalance,v.total_amount AS totalAmount,
      DATE_FORMAT(v.issue_date,'%Y-%m-%d') AS issueDate,DATE_FORMAT(v.due_date,'%Y-%m-%d') AS dueDate,v.status,v.notes,
      pr.id AS requestId,pr.transaction_reference AS transactionReference,pr.payment_method AS paymentMethod,
      pr.status AS requestStatus,DATE_FORMAT(pr.submitted_at,'%Y-%m-%d %H:%i') AS submittedAt,
      pr.proof_original_name AS proofOriginalName,pr.proof_mime_type AS proofMimeType,pr.proof_size AS proofSize,
      (pr.proof_stored_name IS NOT NULL) AS proofAvailable,
      pr.review_note AS reviewNote FROM fee_vouchers v JOIN students s ON s.id=v.student_id LEFT JOIN courses c ON c.id=s.course_id
      ${guardianJoin} LEFT JOIN fee_payment_requests pr ON pr.id=(SELECT MAX(pr2.id) FROM fee_payment_requests pr2 WHERE pr2.voucher_id=v.id)
      ${where} ORDER BY v.billing_year DESC,v.billing_month DESC,s.name`, params);
  res.json(rows.map(mapVoucher));
}

async function insertVoucher(connection, student, input, creatorId) {
  const number = voucherNo(student.roll_no.replace(/[^A-Za-z0-9]/g, ""), input.year, input.month);
  const [result] = await connection.execute(
    `INSERT INTO fee_vouchers (voucher_no,student_id,billing_month,billing_year,tuition_fee,hostel_fee,other_charges,discount,
      previous_balance,total_amount,issue_date,due_date,status,notes,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,CURDATE(),?,'Unpaid',?,?)
     ON DUPLICATE KEY UPDATE tuition_fee=VALUES(tuition_fee),hostel_fee=VALUES(hostel_fee),other_charges=VALUES(other_charges),
      discount=VALUES(discount),previous_balance=VALUES(previous_balance),total_amount=VALUES(total_amount),due_date=VALUES(due_date),
      notes=VALUES(notes),created_by=VALUES(created_by)`,
    [number, student.id, input.month, input.year, input.tuitionFee, input.hostelFee, input.otherCharges, input.discount,
     input.previousBalance, totalFor(input), input.dueDate, input.notes || null, creatorId]);
  return result.insertId;
}

export async function createVoucher(req, res) {
  const input = voucherInput.parse(req.body);
  validateVoucherYear(input);
  if (!input.studentId) throw new AppError(422, "Select a student.");
  if (input.dueDate < todayIso()) throw new AppError(422, "Voucher due date cannot be in the past.");
  const [[student]] = await pool.execute("SELECT id,roll_no FROM students WHERE roll_no=? AND status='Active'", [input.studentId]);
  if (!student) throw new AppError(422, "Active student not found.");
  const id = await insertVoucher(pool, student, input, req.user.id);
  res.status(201).json({ id: id ? String(id) : null, message: "Fee voucher generated." });
}

export async function createBulkVouchers(req, res) {
  const input = voucherInput.parse(req.body);
  validateVoucherYear(input);
  if (input.dueDate < todayIso()) throw new AppError(422, "Voucher due date cannot be in the past.");
  const params = []; let where = "s.status='Active'";
  if (input.courseId && input.courseId !== "all") { where += " AND c.code=?"; params.push(input.courseId); }
  const [students] = await pool.execute(`SELECT s.id,s.roll_no FROM students s LEFT JOIN courses c ON c.id=s.course_id WHERE ${where}`, params);
  if (!students.length) throw new AppError(422, "No active students found for this selection.");
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    for (const student of students) await insertVoucher(connection, student, input, req.user.id);
    await connection.commit();
  } catch (error) { await connection.rollback(); throw error; } finally { connection.release(); }
  res.status(201).json({ count: students.length, message: `${students.length} fee vouchers generated.` });
}

export async function submitPayment(req, res) {
  const removeUpload = async () => { if (req.file?.path) await unlink(req.file.path).catch(() => {}); };
  const connection = await pool.getConnection();
  try {
    const input = z.object({
      transactionReference: z.string().trim().min(6).max(80).regex(/^[A-Za-z0-9._/-]+$/, "Transaction reference contains invalid characters."),
      paymentMethod: z.enum(["Raast QR", "JazzCash", "Easypaisa", "Bank Transfer"]),
    }).parse(req.body);
    if (!req.file) throw new AppError(422, "Upload the payment receipt or transaction proof.");
    await connection.beginTransaction();
    const [[voucher]] = await connection.execute(
      `SELECT v.id,v.status FROM fee_vouchers v JOIN student_guardians sg ON sg.student_id=v.student_id
       WHERE v.id=? AND sg.parent_user_id=? FOR UPDATE`, [req.params.id, req.user.id]);
    if (!voucher) throw new AppError(404, "Voucher not found for your child.");
    if (["Paid", "Cancelled"].includes(voucher.status)) throw new AppError(422, `This voucher is already ${voucher.status.toLowerCase()}.`);
    const [result] = await connection.execute(
      `INSERT INTO fee_payment_requests (voucher_id,transaction_reference,payment_method,proof_stored_name,
       proof_original_name,proof_mime_type,proof_size,submitted_by) VALUES (?,?,?,?,?,?,?,?)`,
      [voucher.id, input.transactionReference, input.paymentMethod, req.file.filename, req.file.originalname,
       req.file.mimetype, req.file.size, req.user.id]);
    await connection.execute("UPDATE fee_vouchers SET status='Pending Verification' WHERE id=?", [voucher.id]);
    await connection.commit();
    res.status(201).json({ id: String(result.insertId), message: "Receipt uploaded and payment submitted for verification." });
  } catch (error) {
    await connection.rollback().catch(() => {});
    await removeUpload();
    throw error;
  } finally { connection.release(); }
}

export async function paymentProof(req, res) {
  const [[proof]] = await pool.execute(
    `SELECT pr.proof_stored_name AS storedName,pr.proof_original_name AS originalName,pr.proof_mime_type AS mimeType
     FROM fee_payment_requests pr WHERE pr.voucher_id=? AND pr.id=(SELECT MAX(id) FROM fee_payment_requests WHERE voucher_id=?)`,
    [req.params.id, req.params.id]);
  if (!proof?.storedName) throw new AppError(404, "No payment proof was uploaded for this voucher.");
  const storedName = path.basename(proof.storedName);
  const filePath = path.join(feeProofRoot, storedName);
  await access(filePath).catch(() => { throw new AppError(404, "The uploaded payment proof file could not be found."); });
  const originalName = String(proof.originalName || "payment-proof").replace(/["\r\n]/g, "");
  res.type(proof.mimeType || "application/octet-stream");
  res.setHeader("Content-Disposition", `inline; filename="${originalName}"`);
  res.sendFile(filePath);
}

export async function reviewPayment(req, res) {
  const input = z.object({ decision: z.enum(["Verified", "Rejected"]), reviewNote: z.string().trim().max(500).optional().default("") })
    .refine((value) => value.decision !== "Rejected" || value.reviewNote.length >= 5, { message: "A clear rejection reason of at least 5 characters is required.", path: ["reviewNote"] })
    .parse(req.body);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[request]] = await connection.execute(
      `SELECT pr.id,pr.status,v.id AS voucher_id,v.student_id,v.total_amount,v.billing_month,v.billing_year
       FROM fee_payment_requests pr JOIN fee_vouchers v ON v.id=pr.voucher_id WHERE v.id=?
       AND pr.id=(SELECT MAX(id) FROM fee_payment_requests WHERE voucher_id=v.id) FOR UPDATE`, [req.params.id]);
    if (!request) throw new AppError(404, "Payment submission not found.");
    if (request.status !== "Pending") throw new AppError(422, "This payment submission has already been reviewed.");
    await connection.execute("UPDATE fee_payment_requests SET status=?,reviewed_by=?,reviewed_at=NOW(),review_note=? WHERE id=?",
      [input.decision, req.user.id, input.reviewNote || null, request.id]);
    await connection.execute("UPDATE fee_vouchers SET status=? WHERE id=?", [input.decision === "Verified" ? "Paid" : "Rejected", request.voucher_id]);
    if (input.decision === "Verified") await connection.execute(
      `INSERT INTO fee_payments (student_id,amount,billing_month,billing_year,payment_date,recorded_by)
       SELECT ?,?,?,?,NOW(),? WHERE NOT EXISTS (SELECT 1 FROM fee_payments WHERE student_id=? AND billing_month=? AND billing_year=?)`,
      [request.student_id, request.total_amount, request.billing_month, request.billing_year, req.user.id,
       request.student_id, request.billing_month, request.billing_year]);
    await connection.commit();
    res.json({ message: input.decision === "Verified" ? "Payment verified and receipt issued." : "Payment submission rejected. The parent has been notified with the reason." });
  } catch (error) { await connection.rollback(); throw error; } finally { connection.release(); }
}

export async function create(req, res) {
  const input = z.object({ studentId: z.string(), amount: z.coerce.number().positive().max(10000000), month: z.enum(months), year: z.coerce.number().int().min(2000).max(2100), paymentDate: z.iso.date() }).parse(req.body);
  if (input.paymentDate > todayIso()) throw new AppError(422, "Payment date cannot be in the future.");
  const [[student]] = await pool.execute("SELECT id FROM students WHERE roll_no=?", [input.studentId]);
  if (!student) throw new AppError(422, "Student not found.");
  const [result] = await pool.execute("INSERT INTO fee_payments (student_id,amount,billing_month,billing_year,payment_date,recorded_by) VALUES (?,?,?,?,?,?)",
    [student.id, input.amount, months.indexOf(input.month) + 1, input.year, input.paymentDate, req.user.id]);
  res.status(201).json({ id: String(result.insertId) });
}

export async function remove(req, res) {
  const [result] = await pool.execute("DELETE FROM fee_payments WHERE id=?", [req.params.id]);
  if (!result.affectedRows) throw new AppError(404, "Fee record not found.");
  res.status(204).end();
}
