import { pool } from "../config/db.js";

const [[column]] = await pool.query(`SELECT COUNT(*) AS total FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='donation_needs' AND COLUMN_NAME='zakat_eligible'`);
if (!Number(column.total))
  await pool.query("ALTER TABLE donation_needs ADD COLUMN zakat_eligible BOOLEAN NOT NULL DEFAULT FALSE AFTER target_amount");

await pool.query(`CREATE TABLE IF NOT EXISTS zakat_profiles (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  donor_user_id BIGINT UNSIGNED NOT NULL,
  zakat_year SMALLINT UNSIGNED NOT NULL,
  gold_value DECIMAL(14,2) NOT NULL DEFAULT 0,
  silver_value DECIMAL(14,2) NOT NULL DEFAULT 0,
  cash_savings DECIMAL(14,2) NOT NULL DEFAULT 0,
  investments DECIMAL(14,2) NOT NULL DEFAULT 0,
  business_assets DECIMAL(14,2) NOT NULL DEFAULT 0,
  receivables DECIMAL(14,2) NOT NULL DEFAULT 0,
  liabilities DECIMAL(14,2) NOT NULL DEFAULT 0,
  nisab_threshold DECIMAL(14,2) NOT NULL DEFAULT 0,
  calculated_due DECIMAL(14,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_zakat_profile_donor_year (donor_user_id, zakat_year),
  CONSTRAINT fk_zakat_profile_donor FOREIGN KEY (donor_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB`);

console.log("Donor Zakat profile migration applied.");
await pool.end();
