import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { pool } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.get("authorization");
  if (!header?.startsWith("Bearer "))
    throw new AppError(401, "Authentication required.");
  let payload;
  try {
    payload = jwt.verify(header.slice(7), env.jwtSecret);
  } catch {
    throw new AppError(401, "Your session is invalid or has expired.");
  }
  const [rows] = await pool.execute(
    "SELECT id, public_id, name, email, role, phone, verified FROM users WHERE id = ? AND is_active = TRUE",
    [payload.sub],
  );
  if (!rows[0]) throw new AppError(401, "This account is no longer active.");
  req.user = rows[0];
  next();
});

export const allow =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user.role))
      return next(
        new AppError(403, "You do not have permission to perform this action."),
      );
    next();
  };
