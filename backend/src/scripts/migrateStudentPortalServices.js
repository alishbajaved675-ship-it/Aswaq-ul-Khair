import { pool } from '../config/db.js';

await pool.query(`CREATE TABLE IF NOT EXISTS exam_schedules (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, course_id BIGINT UNSIGNED NOT NULL,
  exam_name VARCHAR(120) NOT NULL, subject VARCHAR(120) NOT NULL, exam_date DATE NOT NULL,
  start_time TIME NOT NULL, room VARCHAR(50) NULL, instructions VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_exam_course_subject_date (course_id,subject,exam_date),
  INDEX idx_exam_course_date (course_id,exam_date),
  CONSTRAINT fk_exam_schedule_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB`);

await pool.query(`CREATE TABLE IF NOT EXISTS student_scholarships (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, student_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(160) NOT NULL, provider VARCHAR(160) NOT NULL, amount DECIMAL(12,2) NOT NULL,
  academic_year VARCHAR(20) NOT NULL,
  status ENUM('Applied','Under Review','Approved','Awarded','Rejected','Expired') NOT NULL DEFAULT 'Applied',
  awarded_date DATE NULL, notes VARCHAR(500) NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_student_scholarship_year (student_id,title,academic_year),
  CONSTRAINT chk_scholarship_amount CHECK (amount >= 0),
  CONSTRAINT fk_scholarship_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  INDEX idx_scholarship_student_status (student_id,status)
) ENGINE=InnoDB`);

const [courses] = await pool.query('SELECT id,name FROM courses ORDER BY id');
const subjects = ['Quran Recitation', 'Islamic Studies', 'Arabic Language'];
for (const course of courses) {
  for (let index = 0; index < subjects.length; index += 1) {
    const examDate = new Date();
    examDate.setDate(examDate.getDate() + 14 + (index * 3));
    const isoDate = examDate.toISOString().slice(0, 10);
    await pool.execute(`INSERT INTO exam_schedules (course_id,exam_name,subject,exam_date,start_time,room,instructions)
      VALUES (?,'Term Assessment',?,?,?,'Main Examination Hall','Bring your student card and arrive 20 minutes before the examination.')
      ON DUPLICATE KEY UPDATE exam_name=VALUES(exam_name),start_time=VALUES(start_time),room=VALUES(room),instructions=VALUES(instructions)`,
      [course.id, subjects[index], isoDate, `${String(9 + index).padStart(2, '0')}:00:00`]);
  }
}

const academicYear = `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`;
await pool.execute(`INSERT INTO student_scholarships (student_id,title,provider,amount,academic_year,status,awarded_date,notes)
  SELECT s.id,'Student Education Support','Aswaq-ul-Khair Welfare Fund',
    CASE WHEN MOD(s.id,3)=0 THEN 18000 ELSE 12000 END,? ,
    CASE WHEN MOD(s.id,4)=0 THEN 'Under Review' ELSE 'Awarded' END,
    CASE WHEN MOD(s.id,4)=0 THEN NULL ELSE CURDATE() END,
    CASE WHEN MOD(s.id,4)=0 THEN 'Application documents are being verified.' ELSE 'Fee support approved for the current academic year.' END
  FROM students s
  ON DUPLICATE KEY UPDATE amount=VALUES(amount),status=VALUES(status),awarded_date=VALUES(awarded_date),notes=VALUES(notes)`, [academicYear]);

console.log('Student date sheet and scholarship services migration applied.');
await pool.end();
