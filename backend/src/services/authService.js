import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import {
  createUser,
  findUserByEmail,
  publicUser,
} from "../models/userModel.js";
import { withTransaction } from "../config/db.js";

const publicRegistrationRoles = new Set(["donor"]);

function issueToken(user) {
  return jwt.sign(
    { role: user.role, publicId: user.public_id },
    env.jwtSecret,
    {
      subject: String(user.id),
      expiresIn: env.jwtExpiresIn,
    },
  );
}

export async function loginUser(email, password) {
  const user = await findUserByEmail(email);
  if (
    !user ||
    !user.is_active ||
    !(await bcrypt.compare(password, user.password_hash))
  ) {
    throw new AppError(401, "Invalid email or password.");
  }
  return { token: issueToken(user), user: publicUser(user) };
}

export async function registerPublicUser(input) {
  if (!publicRegistrationRoles.has(input.role)) {
    throw new AppError(
      403,
      "Only donor accounts can be registered publicly. Student, parent, teacher, and admin accounts must be created by an administrator.",
    );
  }
  const passwordHash = await bcrypt.hash(input.password, 12);
  const created = await withTransaction(async (connection) => {
    const account = await createUser({ ...input, passwordHash }, connection);
    return account;
  });
  const user = await findUserByEmail(input.email);
  return {
    token: issueToken(user),
    user: publicUser(user),
    id: created.publicId,
  };
}
