import { pool } from "../config/db.js";

await pool.query(`CREATE TABLE IF NOT EXISTS fee_vouchers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  voucher_no VARCHAR(40) NOT NULL UNIQUE,
  student_id BIGINT UNSIGNED NOT NULL,
  billing_month TINYINT UNSIGNED NOT NULL,
  billing_year SMALLINT UNSIGNED NOT NULL,
  tuition_fee DECIMAL(12,2) NOT NULL DEFAULT 0,
  hostel_fee DECIMAL(12,2) NOT NULL DEFAULT 0,
  other_charges DECIMAL(12,2) NOT NULL DEFAULT 0,
  discount DECIMAL(12,2) NOT NULL DEFAULT 0,
  previous_balance DECIMAL(12,2) NOT NULL DEFAULT 0,
  total_amount DECIMAL(12,2) NOT NULL,
  issue_date DATE NOT NULL,
  due_date DATE NOT NULL,
  status ENUM('Unpaid','Pending Verification','Paid','Overdue','Rejected','Cancelled') NOT NULL DEFAULT 'Unpaid',
  notes VARCHAR(500) NULL,
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_fee_voucher_period (student_id,billing_year,billing_month),
  INDEX idx_fee_voucher_status (status,due_date),
  CONSTRAINT fk_fee_voucher_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_fee_voucher_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB`);

await pool.query(`CREATE TABLE IF NOT EXISTS fee_payment_requests (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  voucher_id BIGINT UNSIGNED NOT NULL,
  transaction_reference VARCHAR(80) NOT NULL,
  payment_method ENUM('Raast QR','JazzCash','Easypaisa','Bank Transfer') NOT NULL,
  proof_stored_name VARCHAR(255) NULL,
  proof_original_name VARCHAR(255) NULL,
  proof_mime_type VARCHAR(120) NULL,
  proof_size INT UNSIGNED NULL,
  submitted_by BIGINT UNSIGNED NOT NULL,
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status ENUM('Pending','Verified','Rejected') NOT NULL DEFAULT 'Pending',
  reviewed_by BIGINT UNSIGNED NULL,
  reviewed_at DATETIME NULL,
  review_note VARCHAR(500) NULL,
  INDEX idx_fee_request_voucher (voucher_id,status),
  CONSTRAINT fk_fee_request_voucher FOREIGN KEY (voucher_id) REFERENCES fee_vouchers(id) ON DELETE CASCADE,
  CONSTRAINT fk_fee_request_submitter FOREIGN KEY (submitted_by) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_fee_request_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB`);

console.log("Fee voucher and payment verification migration applied.");
await pool.end();
