import { pool } from "../config/db.js";

async function hasColumn(table, column) {
  const [[row]] = await pool.execute(
    `SELECT COUNT(*) AS count FROM information_schema.columns
     WHERE table_schema=DATABASE() AND table_name=? AND column_name=?`,
    [table, column],
  );
  return row.count > 0;
}

const assignmentColumns = [
  ["attachment_stored_name", "VARCHAR(255) NULL AFTER teacher_id"],
  ["attachment_original_name", "VARCHAR(255) NULL AFTER attachment_stored_name"],
  ["attachment_mime_type", "VARCHAR(120) NULL AFTER attachment_original_name"],
  ["attachment_size", "INT UNSIGNED NULL AFTER attachment_mime_type"],
];

const submissionColumns = [
  ["file_stored_name", "VARCHAR(255) NULL AFTER submission_url"],
  ["file_original_name", "VARCHAR(255) NULL AFTER file_stored_name"],
  ["file_mime_type", "VARCHAR(120) NULL AFTER file_original_name"],
  ["file_size", "INT UNSIGNED NULL AFTER file_mime_type"],
];

for (const [column, definition] of assignmentColumns) {
  if (!(await hasColumn("assignments", column)))
    await pool.query(`ALTER TABLE assignments ADD COLUMN ${column} ${definition}`);
}

if (await hasColumn("assignment_submissions", "submission_url"))
  await pool.query(
    "ALTER TABLE assignment_submissions MODIFY COLUMN submission_url VARCHAR(500) NULL",
  );

for (const [column, definition] of submissionColumns) {
  if (!(await hasColumn("assignment_submissions", column)))
    await pool.query(
      `ALTER TABLE assignment_submissions ADD COLUMN ${column} ${definition}`,
    );
}

await pool.query(
  "DELETE FROM assignment_submissions WHERE file_stored_name IS NULL",
);

console.log("Assignment file-upload migration applied.");
await pool.end();
