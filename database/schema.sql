CREATE DATABASE IF NOT EXISTS aswaq_ul_khair
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE aswaq_ul_khair;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  public_id VARCHAR(36) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','teacher','student','parent','donor') NOT NULL,
  phone VARCHAR(30) NULL,
  subject VARCHAR(120) NULL,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS courses (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL UNIQUE,
  description TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS course_subjects (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  display_order TINYINT UNSIGNED NOT NULL DEFAULT 1,
  UNIQUE KEY uq_course_subject (course_id,name),
  CONSTRAINT fk_course_subject_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS students (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  roll_no VARCHAR(30) NOT NULL UNIQUE,
  user_id BIGINT UNSIGNED NULL UNIQUE,
  course_id BIGINT UNSIGNED NULL,
  name VARCHAR(120) NOT NULL,
  age TINYINT UNSIGNED NULL,
  guardian_name VARCHAR(120) NULL,
  status ENUM('Active','On Leave','Inactive','Graduated','Transferred','Withdrawn') NOT NULL DEFAULT 'Active',
  email VARCHAR(190) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_students_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_students_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL,
  INDEX idx_students_course (course_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS student_guardians (
  student_id BIGINT UNSIGNED NOT NULL,
  parent_user_id BIGINT UNSIGNED NOT NULL,
  relationship VARCHAR(40) NOT NULL DEFAULT 'Guardian',
  PRIMARY KEY (student_id, parent_user_id),
  CONSTRAINT fk_guardian_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_guardian_parent FOREIGN KEY (parent_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS student_course_enrollments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  course_id BIGINT UNSIGNED NOT NULL,
  enrolled_at DATE NOT NULL DEFAULT (CURRENT_DATE),
  status ENUM('Active','Completed','Withdrawn') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_student_course (student_id,course_id),
  INDEX idx_enrollment_course_status (course_id,status),
  CONSTRAINT fk_enrollment_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_enrollment_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS academic_sessions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status ENUM('Planned','Active','Closed') NOT NULL DEFAULT 'Planned',
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_academic_session_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS course_progressions (
  from_course_id BIGINT UNSIGNED PRIMARY KEY,
  to_course_id BIGINT UNSIGNED NULL,
  is_terminal BOOLEAN NOT NULL DEFAULT FALSE,
  updated_by BIGINT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_progression_source FOREIGN KEY (from_course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_progression_destination FOREIGN KEY (to_course_id) REFERENCES courses(id) ON DELETE SET NULL,
  CONSTRAINT fk_progression_editor FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS student_promotions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_id BIGINT UNSIGNED NOT NULL,
  student_id BIGINT UNSIGNED NOT NULL,
  from_course_id BIGINT UNSIGNED NOT NULL,
  to_course_id BIGINT UNSIGNED NULL,
  decision ENUM('Promoted','Repeat Class','Graduated','Transferred','Withdrawn','Result Pending') NOT NULL,
  effective_date DATE NOT NULL,
  notes VARCHAR(500) NULL,
  processed_by BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_student_session_decision (session_id,student_id),
  CONSTRAINT fk_promotion_session FOREIGN KEY (session_id) REFERENCES academic_sessions(id) ON DELETE RESTRICT,
  CONSTRAINT fk_promotion_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_promotion_source FOREIGN KEY (from_course_id) REFERENCES courses(id) ON DELETE RESTRICT,
  CONSTRAINT fk_promotion_destination FOREIGN KEY (to_course_id) REFERENCES courses(id) ON DELETE RESTRICT,
  CONSTRAINT fk_promotion_processor FOREIGN KEY (processed_by) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS course_lessons (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id BIGINT UNSIGNED NOT NULL,
  teacher_id BIGINT UNSIGNED NOT NULL,
  subject VARCHAR(120) NOT NULL,
  lesson_date DATE NOT NULL,
  topic VARCHAR(160) NOT NULL,
  description TEXT NULL,
  homework VARCHAR(1000) NULL,
  coverage_percent TINYINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_course_subject_lesson (course_id,subject,lesson_date,topic),
  INDEX idx_lesson_course_subject_date (course_id,subject,lesson_date),
  CONSTRAINT chk_lesson_coverage CHECK (coverage_percent BETWEEN 0 AND 100),
  CONSTRAINT fk_lesson_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_lesson_teacher FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS course_contents (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id BIGINT UNSIGNED NOT NULL,
  teacher_id BIGINT UNSIGNED NOT NULL,
  subject VARCHAR(120) NOT NULL,
  title VARCHAR(160) NOT NULL,
  description VARCHAR(2000) NULL,
  file_stored_name VARCHAR(255) NOT NULL,
  file_original_name VARCHAR(255) NOT NULL,
  file_mime_type VARCHAR(120) NOT NULL,
  file_size INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_content_course_subject_created (course_id,subject,created_at),
  CONSTRAINT fk_content_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_content_teacher FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS hostel_rooms (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room_no VARCHAR(20) NOT NULL UNIQUE,
  floor VARCHAR(40) NOT NULL,
  capacity SMALLINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_room_capacity CHECK (capacity > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS hostel_allocations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room_id BIGINT UNSIGNED NOT NULL,
  student_id BIGINT UNSIGNED NOT NULL UNIQUE,
  allocated_at DATE NOT NULL,
  released_at DATE NULL,
  CONSTRAINT fk_allocation_room FOREIGN KEY (room_id) REFERENCES hostel_rooms(id) ON DELETE CASCADE,
  CONSTRAINT fk_allocation_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  INDEX idx_allocation_active (room_id, released_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS attendance_sessions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id BIGINT UNSIGNED NULL,
  class_name VARCHAR(120) NOT NULL,
  subject VARCHAR(120) NOT NULL,
  attendance_date DATE NOT NULL,
  marked_by BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_attendance_class_subject_date (course_id, subject, attendance_date),
  CONSTRAINT fk_attendance_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL,
  CONSTRAINT fk_attendance_marker FOREIGN KEY (marked_by) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS attendance_records (
  session_id BIGINT UNSIGNED NOT NULL,
  student_id BIGINT UNSIGNED NOT NULL,
  status ENUM('present','absent') NOT NULL,
  PRIMARY KEY (session_id, student_id),
  CONSTRAINT fk_attendance_record_session FOREIGN KEY (session_id) REFERENCES attendance_sessions(id) ON DELETE CASCADE,
  CONSTRAINT fk_attendance_record_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS results (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  course_id BIGINT UNSIGNED NULL,
  subject VARCHAR(120) NOT NULL,
  marks DECIMAL(5,2) NOT NULL,
  obtained_marks DECIMAL(7,2) NOT NULL DEFAULT 0,
  total_marks DECIMAL(7,2) NOT NULL DEFAULT 100,
  assessment_type ENUM('Assignment','Quiz','Midterm Exam','Final Exam') NOT NULL DEFAULT 'Assignment',
  assessment_title VARCHAR(160) NULL,
  grade VARCHAR(4) NOT NULL,
  status ENUM('Draft','Published') NOT NULL DEFAULT 'Published',
  recorded_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_result_marks CHECK (marks BETWEEN 0 AND 100),
  CONSTRAINT fk_result_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_result_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL,
  CONSTRAINT fk_result_teacher FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS fee_payments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  billing_month TINYINT UNSIGNED NOT NULL,
  billing_year SMALLINT UNSIGNED NOT NULL,
  payment_date DATETIME NOT NULL,
  recorded_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_fee_amount CHECK (amount > 0),
  CONSTRAINT chk_fee_month CHECK (billing_month BETWEEN 1 AND 12),
  CONSTRAINT fk_fee_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_fee_recorder FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_fee_student_period (student_id, billing_year, billing_month)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS fee_vouchers (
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
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS fee_payment_requests (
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
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS announcements (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(160) NOT NULL DEFAULT 'Notification',
  text TEXT NOT NULL,
  author_id BIGINT UNSIGNED NULL,
  target_role ENUM('admin','teacher','student','parent','donor') NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_announcement_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS assignments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  subject VARCHAR(120) NOT NULL,
  description TEXT NULL,
  due_date DATE NOT NULL,
  teacher_id BIGINT UNSIGNED NOT NULL,
  course_id BIGINT UNSIGNED NOT NULL,
  attachment_stored_name VARCHAR(255) NULL,
  attachment_original_name VARCHAR(255) NULL,
  attachment_mime_type VARCHAR(120) NULL,
  attachment_size INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_assignment_teacher FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_assignment_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS assignment_submissions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  assignment_id BIGINT UNSIGNED NOT NULL,
  student_id BIGINT UNSIGNED NOT NULL,
  file_stored_name VARCHAR(255) NOT NULL,
  file_original_name VARCHAR(255) NOT NULL,
  file_mime_type VARCHAR(120) NOT NULL,
  file_size INT UNSIGNED NOT NULL,
  submitted_at DATETIME NOT NULL,
  UNIQUE KEY uq_assignment_student (assignment_id, student_id),
  CONSTRAINT fk_submission_assignment FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
  CONSTRAINT fk_submission_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS student_notes (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  teacher_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(160) NOT NULL,
  note_text TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_note_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_note_teacher FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_note_student_created (student_id, created_at),
  INDEX idx_note_teacher (teacher_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS timetable_entries (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id BIGINT UNSIGNED NULL,
  subject VARCHAR(120) NOT NULL,
  teacher_id BIGINT UNSIGNED NULL,
  teacher_name VARCHAR(120) NULL,
  day_of_week ENUM('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday') NOT NULL,
  start_time TIME NOT NULL,
  room VARCHAR(50) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_timetable_class_slot (course_id,day_of_week,start_time),
  UNIQUE KEY uq_timetable_teacher_slot (teacher_id,day_of_week,start_time),
  CONSTRAINT fk_timetable_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL,
  CONSTRAINT fk_timetable_teacher FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS exam_schedules (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id BIGINT UNSIGNED NOT NULL,
  exam_name VARCHAR(120) NOT NULL,
  subject VARCHAR(120) NOT NULL,
  exam_date DATE NOT NULL,
  start_time TIME NOT NULL,
  room VARCHAR(50) NULL,
  instructions VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_exam_course_subject_date (course_id,subject,exam_date),
  INDEX idx_exam_course_date (course_id,exam_date),
  CONSTRAINT fk_exam_schedule_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS student_scholarships (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(160) NOT NULL,
  provider VARCHAR(160) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  academic_year VARCHAR(20) NOT NULL,
  status ENUM('Applied','Under Review','Approved','Awarded','Rejected','Expired') NOT NULL DEFAULT 'Applied',
  awarded_date DATE NULL,
  notes VARCHAR(500) NULL,
  program_code VARCHAR(40) NULL,
  support_type ENUM('Scholarship','Zakat Support') NOT NULL DEFAULT 'Scholarship',
  requested_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  guardian_monthly_income DECIMAL(12,2) NULL,
  household_size SMALLINT UNSIGNED NULL,
  application_statement TEXT NULL,
  zakat_eligible BOOLEAN NOT NULL DEFAULT FALSE,
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_student_scholarship_year (student_id,title,academic_year),
  CONSTRAINT chk_scholarship_amount CHECK (amount >= 0),
  CONSTRAINT fk_scholarship_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  INDEX idx_scholarship_student_status (student_id,status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS donation_needs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  type VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  target_amount DECIMAL(12,2) NOT NULL,
  zakat_eligible BOOLEAN NOT NULL DEFAULT FALSE,
  status ENUM('Pending','In Progress','Completed','Closed') NOT NULL DEFAULT 'Pending',
  created_by BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_need_amount CHECK (target_amount > 0),
  CONSTRAINT fk_need_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS donations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference_no VARCHAR(40) NOT NULL UNIQUE,
  need_id BIGINT UNSIGNED NOT NULL,
  donor_user_id BIGINT UNSIGNED NOT NULL,
  donation_kind ENUM('Zakat','Sadaqah','Fitrana','Education Support','General Donation') NOT NULL DEFAULT 'General Donation',
  amount DECIMAL(12,2) NOT NULL,
  status ENUM('Pledged','Received','Delivered','Cancelled') NOT NULL DEFAULT 'Pledged',
  donated_at DATETIME NOT NULL,
  confirmed_at DATETIME NULL,
  CONSTRAINT chk_donation_amount CHECK (amount > 0),
  CONSTRAINT fk_donation_need FOREIGN KEY (need_id) REFERENCES donation_needs(id) ON DELETE RESTRICT,
  CONSTRAINT fk_donation_donor FOREIGN KEY (donor_user_id) REFERENCES users(id) ON DELETE RESTRICT,
  INDEX idx_donation_need (need_id),
  INDEX idx_donation_donor (donor_user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS zakat_profiles (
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
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS in_kind_donations (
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
  INDEX idx_in_kind_donor (donor_user_id),
  INDEX idx_in_kind_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS in_kind_donation_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  donation_id BIGINT UNSIGNED NOT NULL,
  item_name VARCHAR(120) NOT NULL,
  quantity DECIMAL(10,2) NOT NULL,
  unit ENUM('Packet','Kg','Litre','Piece','Pair','Box','Bag','Carton') NOT NULL,
  item_condition ENUM('New','Sealed','Good') NOT NULL,
  CONSTRAINT chk_in_kind_quantity CHECK (quantity > 0),
  CONSTRAINT fk_in_kind_item_donation FOREIGN KEY (donation_id) REFERENCES in_kind_donations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS app_settings (
  setting_key VARCHAR(80) PRIMARY KEY,
  setting_value VARCHAR(500) NOT NULL,
  updated_by BIGINT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_setting_user FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;
