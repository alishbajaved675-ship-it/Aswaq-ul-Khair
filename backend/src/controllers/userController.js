import bcrypt from "bcryptjs";
import { z } from "zod";
import { pool } from "../config/db.js";
import { createUser, publicUser } from "../models/userModel.js";
import { AppError } from "../utils/AppError.js";
import { optionalPhoneSchema, strongPassword } from "../utils/validation.js";

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().email().max(190),
  password: strongPassword,
  role: z.enum(["teacher", "student", "parent", "donor"]),
  subject: z.string().max(120).optional(),
});

export async function list(req, res) {
  const [rows] = await pool.query(
    "SELECT * FROM users WHERE is_active = TRUE ORDER BY created_at DESC",
  );
  res.json(rows.map(publicUser));
}

export async function create(req, res) {
  const input = createSchema.parse(req.body);
  const created = await createUser({
    ...input,
    passwordHash: await bcrypt.hash(input.password, 12),
    verified: true,
  });
  res.status(201).json({ id: created.publicId, uid: created.publicId });
}

export async function update(req, res) {
  const input = z
    .object({
      name: z.string().trim().min(2).max(120).optional(),
      phone: optionalPhoneSchema.optional(),
      subject: z.string().max(120).optional(),
      verified: z.boolean().optional(),
    })
    .parse(req.body);
  const entries = Object.entries(input);
  if (!entries.length)
    throw new AppError(422, "No supported fields were provided.");
  await pool.execute(
    `UPDATE users SET ${entries.map(([key]) => `${key} = ?`).join(", ")} WHERE public_id = ?`,
    [...entries.map(([, value]) => value), req.params.id],
  );
  res.json({ message: "User updated." });
}

export async function updateMe(req, res) {
  const input = z
    .object({
      phone: optionalPhoneSchema.optional().default(""),
    })
    .strict()
    .parse(req.body);
  await pool.execute("UPDATE users SET phone = ? WHERE id = ?", [input.phone,req.user.id]);
  const [rows] = await pool.execute("SELECT * FROM users WHERE id = ?", [
    req.user.id,
  ]);
  res.json({ user: publicUser(rows[0]) });
}

export async function remove(req, res) {
  if (req.params.id === req.user.public_id)
    throw new AppError(422, "You cannot deactivate your own account.");
  const [result] = await pool.execute(
    "UPDATE users SET is_active = FALSE WHERE public_id = ?",
    [req.params.id],
  );
  if (!result.affectedRows) throw new AppError(404, "User not found.");
  res.status(204).end();
}
