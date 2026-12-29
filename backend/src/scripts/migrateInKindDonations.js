import { pool } from "../config/db.js";

await pool.query(`CREATE TABLE IF NOT EXISTS in_kind_donations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference_no VARCHAR(40) NOT NULL UNIQUE,
  donor_user_id BIGINT UNSIGNED NOT NULL,
  category ENUM('Ration','Clothing','Footwear','Household','Other') NOT NULL,
  donor_phone VARCHAR(30) NOT NULL,
  pickup_address VARCHAR(500) NOT NULL,
  preferred_date DATE NOT NULL,
  notes VARCHAR(1000) NULL,
  status ENUM('Pledged','Scheduled','Received','Distributed','Cancelled') NOT NULL DEFAULT 'Pledged',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_in_kind_donor FOREIGN KEY (donor_user_id) REFERENCES users(id) ON DELETE RESTRICT,
  INDEX idx_in_kind_donor (donor_user_id), INDEX idx_in_kind_status (status)
) ENGINE=InnoDB`);

await pool.query(`CREATE TABLE IF NOT EXISTS in_kind_donation_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  donation_id BIGINT UNSIGNED NOT NULL,
  item_name VARCHAR(120) NOT NULL,
  quantity DECIMAL(10,2) NOT NULL,
  unit ENUM('Packet','Kg','Litre','Piece','Pair','Box','Bag','Carton') NOT NULL,
  item_condition ENUM('New','Sealed','Good') NOT NULL,
  CONSTRAINT chk_in_kind_quantity CHECK (quantity > 0),
  CONSTRAINT fk_in_kind_item_donation FOREIGN KEY (donation_id) REFERENCES in_kind_donations(id) ON DELETE CASCADE
) ENGINE=InnoDB`);

console.log("In-kind donation migration applied.");
await pool.end();
