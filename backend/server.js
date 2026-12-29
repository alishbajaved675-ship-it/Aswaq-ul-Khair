import { app } from "./src/app.js";
import { pool } from "./src/config/db.js";
import { env } from "./src/config/env.js";

async function ensureRuntimeSchema() {
  const [[column]] = await pool.execute(
    "SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='donations' AND column_name='confirmed_at'",
  );
  if (!Number(column.count)) await pool.execute("ALTER TABLE donations ADD COLUMN confirmed_at DATETIME NULL AFTER donated_at");
  await pool.execute("UPDATE donations SET confirmed_at=donated_at WHERE status IN ('Received','Delivered') AND confirmed_at IS NULL");
  const resultColumns = [
    ['obtained_marks', 'DECIMAL(7,2) NOT NULL DEFAULT 0 AFTER marks'],
    ['total_marks', 'DECIMAL(7,2) NOT NULL DEFAULT 100 AFTER obtained_marks'],
    ['assessment_type', "ENUM('Assignment','Quiz','Midterm Exam','Final Exam') NOT NULL DEFAULT 'Assignment' AFTER total_marks"],
    ['assessment_title', 'VARCHAR(160) NULL AFTER assessment_type'],
  ];
  for (const [name, definition] of resultColumns) {
    const [[resultColumn]] = await pool.execute(
      "SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='results' AND column_name=?",
      [name],
    );
    if (!Number(resultColumn.count)) await pool.query(`ALTER TABLE results ADD COLUMN ${name} ${definition}`);
  }
  await pool.execute("UPDATE results SET obtained_marks=marks,total_marks=100 WHERE obtained_marks=0 AND marks>0 AND total_marks=100");
  const [[resultCourseColumn]] = await pool.execute(
    "SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='results' AND column_name='course_id'",
  );
  if (!Number(resultCourseColumn.count)) {
    await pool.query("ALTER TABLE results ADD COLUMN course_id BIGINT UNSIGNED NULL AFTER student_id, ADD INDEX idx_results_course (course_id), ADD CONSTRAINT fk_result_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL");
  }
  await pool.execute("UPDATE results r JOIN students s ON s.id=r.student_id SET r.course_id=s.course_id WHERE r.course_id IS NULL");
  const [[studentStatus]] = await pool.execute(
    "SELECT COLUMN_TYPE AS columnType FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='students' AND column_name='status'",
  );
  if (!String(studentStatus?.columnType || "").includes("Graduated"))
    await pool.query("ALTER TABLE students MODIFY status ENUM('Active','On Leave','Inactive','Graduated','Transferred','Withdrawn') NOT NULL DEFAULT 'Active'");
  await pool.query(`CREATE TABLE IF NOT EXISTS academic_sessions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,name VARCHAR(80) NOT NULL UNIQUE,start_date DATE NOT NULL,end_date DATE NOT NULL,
    status ENUM('Planned','Active','Closed') NOT NULL DEFAULT 'Planned',created_by BIGINT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_academic_session_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL) ENGINE=InnoDB`);
  await pool.query(`CREATE TABLE IF NOT EXISTS course_progressions (
    from_course_id BIGINT UNSIGNED PRIMARY KEY,to_course_id BIGINT UNSIGNED NULL,is_terminal BOOLEAN NOT NULL DEFAULT FALSE,
    updated_by BIGINT UNSIGNED NULL,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_progression_source FOREIGN KEY (from_course_id) REFERENCES courses(id) ON DELETE CASCADE,
    CONSTRAINT fk_progression_destination FOREIGN KEY (to_course_id) REFERENCES courses(id) ON DELETE SET NULL,
    CONSTRAINT fk_progression_editor FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL) ENGINE=InnoDB`);
  await pool.query(`CREATE TABLE IF NOT EXISTS student_promotions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,session_id BIGINT UNSIGNED NOT NULL,student_id BIGINT UNSIGNED NOT NULL,
    from_course_id BIGINT UNSIGNED NOT NULL,to_course_id BIGINT UNSIGNED NULL,
    decision ENUM('Promoted','Repeat Class','Graduated','Transferred','Withdrawn','Result Pending') NOT NULL,
    effective_date DATE NOT NULL,notes VARCHAR(500) NULL,processed_by BIGINT UNSIGNED NOT NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_student_session_decision (session_id,student_id),
    CONSTRAINT fk_promotion_session FOREIGN KEY (session_id) REFERENCES academic_sessions(id) ON DELETE RESTRICT,
    CONSTRAINT fk_promotion_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    CONSTRAINT fk_promotion_source FOREIGN KEY (from_course_id) REFERENCES courses(id) ON DELETE RESTRICT,
    CONSTRAINT fk_promotion_destination FOREIGN KEY (to_course_id) REFERENCES courses(id) ON DELETE RESTRICT,
    CONSTRAINT fk_promotion_processor FOREIGN KEY (processed_by) REFERENCES users(id) ON DELETE RESTRICT) ENGINE=InnoDB`);
}

async function start() {
  try {
    await pool.query("SELECT 1");
    await ensureRuntimeSchema();
    app.listen(env.port, () =>
      console.log(
        `Aswaq-ul-Khair API listening on http://localhost:${env.port}`,
      ),
    );
  } catch (error) {
    console.error(
      "Could not connect to MySQL. Check backend/.env and run database/schema.sql.",
    );
    console.error(error.message);
    process.exit(1);
  }
}
start();
