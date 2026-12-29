import { randomUUID } from "node:crypto";
import { pool } from "../config/db.js";

export async function findUserByEmail(email) {
  const [rows] = await pool.execute(
    "SELECT * FROM users WHERE email = ? LIMIT 1",
    [email.toLowerCase()],
  );
  return rows[0] || null;
}

export async function createUser(
  {
    name,
    email,
    passwordHash,
    role,
    phone = null,
    subject = null,
    verified = false,
  },
  connection = pool,
) {
  const publicId = randomUUID();
  const [result] = await connection.execute(
    `INSERT INTO users (public_id, name, email, password_hash, role, phone, subject, verified)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      publicId,
      name,
      email.toLowerCase(),
      passwordHash,
      role,
      phone,
      subject,
      verified,
    ],
  );
  return { id: result.insertId, publicId };
}

export function publicUser(row) {
  return {
    uid: row.public_id,
    id: row.public_id,
    name: row.name,
    displayName: row.name,
    email: row.email,
    role: row.role,
    phone: row.phone || "",
    subject: row.subject || "",
    verified: Boolean(row.verified),
    createdAt: row.created_at,
  };
}
