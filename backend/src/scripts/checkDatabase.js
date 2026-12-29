import { pool } from "../config/db.js";

try {
  await pool.query("SELECT id FROM users LIMIT 1");
  console.log("Database connection and users table are available.");
} catch (error) {
  console.error("Database is not ready. Check backend/.env, start MySQL and import database/schema.sql.");
  console.error(error.code || error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
