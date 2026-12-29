USE aswaq_ul_khair;

CREATE TABLE IF NOT EXISTS course_subjects (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  display_order TINYINT UNSIGNED NOT NULL DEFAULT 1,
  UNIQUE KEY uq_course_subject (course_id,name),
  CONSTRAINT fk_course_subject_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Existing installations should use the matching Node migration because it
-- safely detects columns/indexes before changing them and reconciles records.
