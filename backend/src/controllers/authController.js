import bcrypt from "bcryptjs";
import { z } from "zod";
import { pool } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { loginUser, registerPublicUser } from "../services/authService.js";
import { publicUser } from "../models/userModel.js";
import { strongPassword } from "../utils/validation.js";

const credentials = z.object({
  email: z.string().email().max(190),
  password: z.string().min(8).max(128),
});
const registration = credentials.extend({
  password: strongPassword,
  name: z.string().trim().min(2).max(120),
  role: z.literal("donor"),
});

export async function login(req, res) {
  const input = credentials.parse(req.body);
  res.json(await loginUser(input.email, input.password));
}

export async function register(req, res) {
  const result = await registerPublicUser(registration.parse(req.body));
  res.status(201).json(result);
}

export async function me(req, res) {
  res.json({ user: publicUser(req.user) });
}

export async function forgotPassword(req, res) {
  z.object({ email: z.string().email() }).parse(req.body);
  res.json({
    message:
      "If an account exists, an administrator can issue a password reset.",
  });
}

export async function changePassword(req, res) {
  const input = z
    .object({
      currentPassword: z.string().min(6),
      newPassword: strongPassword,
    })
    .parse(req.body);
  const [rows] = await pool.execute(
    "SELECT password_hash FROM users WHERE id = ?",
    [req.user.id],
  );
  if (!(await bcrypt.compare(input.currentPassword, rows[0].password_hash)))
    throw new AppError(422, "Current password is incorrect.");
  await pool.execute("UPDATE users SET password_hash = ? WHERE id = ?", [
    await bcrypt.hash(input.newPassword, 12),
    req.user.id,
  ]);
  res.json({ message: "Password updated successfully." });
}
