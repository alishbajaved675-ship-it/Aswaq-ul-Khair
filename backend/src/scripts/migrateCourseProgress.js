import { pool } from "../config/db.js";

await pool.query(`CREATE TABLE IF NOT EXISTS student_course_enrollments (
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
) ENGINE=InnoDB`);

await pool.query(`CREATE TABLE IF NOT EXISTS course_lessons (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id BIGINT UNSIGNED NOT NULL,
  teacher_id BIGINT UNSIGNED NOT NULL,
  lesson_date DATE NOT NULL,
  topic VARCHAR(160) NOT NULL,
  description TEXT NULL,
  homework VARCHAR(1000) NULL,
  coverage_percent TINYINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_course_lesson (course_id,lesson_date,topic),
  INDEX idx_lesson_course_date (course_id,lesson_date),
  CONSTRAINT chk_lesson_coverage CHECK (coverage_percent BETWEEN 0 AND 100),
  CONSTRAINT fk_lesson_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_lesson_teacher FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB`);

await pool.query(`INSERT INTO student_course_enrollments (student_id,course_id,enrolled_at,status)
  SELECT id,course_id,DATE(created_at),'Active' FROM students WHERE course_id IS NOT NULL
  ON DUPLICATE KEY UPDATE status='Active'`);

console.log("Course enrollment and lesson-progress migration applied.");
await pool.end();
