USE aswaq_ul_khair;

UPDATE attendance_records SET status = 'absent' WHERE status = 'late';
ALTER TABLE attendance_records
  MODIFY COLUMN status ENUM('present','absent') NOT NULL;

SET @add_announcement_title = IF(
  (SELECT COUNT(*) FROM information_schema.columns
   WHERE table_schema = DATABASE() AND table_name = 'announcements' AND column_name = 'title') = 0,
  "ALTER TABLE announcements ADD COLUMN title VARCHAR(160) NOT NULL DEFAULT 'Notification' AFTER id",
  "SELECT 1"
);
PREPARE statement FROM @add_announcement_title;
EXECUTE statement;
DEALLOCATE PREPARE statement;

SET @add_donation_kind = IF(
  (SELECT COUNT(*) FROM information_schema.columns
   WHERE table_schema = DATABASE() AND table_name = 'donations' AND column_name = 'donation_kind') = 0,
  "ALTER TABLE donations ADD COLUMN donation_kind ENUM('Zakat','Sadaqah','Fitrana','Education Support','General Donation') NOT NULL DEFAULT 'General Donation' AFTER donor_user_id",
  "SELECT 1"
);
PREPARE statement FROM @add_donation_kind;
EXECUTE statement;
DEALLOCATE PREPARE statement;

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
