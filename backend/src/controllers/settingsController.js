import { z } from "zod";
import { pool } from "../config/db.js";
const defaults = { academicYear: "2025-2026", maintenanceMode: false };
export async function get(req, res) {
  const [rows] = await pool.query(
    "SELECT setting_key,setting_value FROM app_settings WHERE setting_key IN ('academicYear','maintenanceMode')",
  );
  const out = { ...defaults };
  for (const r of rows)
    out[r.setting_key] =
      r.setting_key === "maintenanceMode"
        ? r.setting_value === "true"
        : r.setting_value;
  res.json(out);
}
export async function update(req, res) {
  const i = z
    .object({
      academicYear: z.string().regex(/^\d{4}-\d{4}$/),
      maintenanceMode: z.boolean(),
    })
    .parse(req.body);
  for (const [key, value] of Object.entries(i))
    await pool.execute(
      "INSERT INTO app_settings (setting_key,setting_value,updated_by) VALUES (?,?,?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value),updated_by=VALUES(updated_by)",
      [key, String(value), req.user.id],
    );
  res.json(i);
}
