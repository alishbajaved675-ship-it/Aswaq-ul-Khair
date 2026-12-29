USE aswaq_ul_khair;

ALTER TABLE assignments
  ADD COLUMN attachment_stored_name VARCHAR(255) NULL AFTER teacher_id,
  ADD COLUMN attachment_original_name VARCHAR(255) NULL AFTER attachment_stored_name,
  ADD COLUMN attachment_mime_type VARCHAR(120) NULL AFTER attachment_original_name,
  ADD COLUMN attachment_size INT UNSIGNED NULL AFTER attachment_mime_type;

ALTER TABLE assignment_submissions
  MODIFY COLUMN submission_url VARCHAR(500) NULL,
  ADD COLUMN file_stored_name VARCHAR(255) NULL AFTER submission_url,
  ADD COLUMN file_original_name VARCHAR(255) NULL AFTER file_stored_name,
  ADD COLUMN file_mime_type VARCHAR(120) NULL AFTER file_original_name,
  ADD COLUMN file_size INT UNSIGNED NULL AFTER file_mime_type;

DELETE FROM assignment_submissions WHERE file_stored_name IS NULL;
