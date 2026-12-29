USE aswaq_ul_khair;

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
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_student_scholarship_year (student_id,title,academic_year),
  CONSTRAINT chk_scholarship_amount CHECK (amount >= 0),
  CONSTRAINT fk_scholarship_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  INDEX idx_scholarship_student_status (student_id,status)
) ENGINE=InnoDB;
