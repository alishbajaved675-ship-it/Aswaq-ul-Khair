import { pool } from '../config/db.js';

const columns = [
  ['obtained_marks', "DECIMAL(7,2) NOT NULL DEFAULT 0 AFTER marks"],
  ['total_marks', "DECIMAL(7,2) NOT NULL DEFAULT 100 AFTER obtained_marks"],
  ['assessment_type', "ENUM('Assignment','Quiz','Midterm Exam','Final Exam') NOT NULL DEFAULT 'Assignment' AFTER total_marks"],
  ['assessment_title', "VARCHAR(160) NULL AFTER assessment_type"],
];

for (const [name, definition] of columns) {
  const [[existing]] = await pool.execute(
    `SELECT COUNT(*) AS count FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='results' AND COLUMN_NAME=?`,
    [name],
  );
  if (!existing.count) await pool.query(`ALTER TABLE results ADD COLUMN ${name} ${definition}`);
}

await pool.execute(`UPDATE results SET obtained_marks=marks,total_marks=100
  WHERE obtained_marks=0 AND marks>0 AND total_marks=100`);
console.log('Result assessment fields are ready.');
await pool.end();
