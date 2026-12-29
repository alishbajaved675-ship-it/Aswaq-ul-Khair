import { pool } from '../config/db.js';

const columns = [
  ['program_code', "VARCHAR(40) NULL AFTER notes"],
  ['support_type', "ENUM('Scholarship','Zakat Support') NOT NULL DEFAULT 'Scholarship' AFTER program_code"],
  ['requested_amount', 'DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER support_type'],
  ['guardian_monthly_income', 'DECIMAL(12,2) NULL AFTER requested_amount'],
  ['household_size', 'SMALLINT UNSIGNED NULL AFTER guardian_monthly_income'],
  ['application_statement', 'TEXT NULL AFTER household_size'],
  ['zakat_eligible', 'BOOLEAN NOT NULL DEFAULT FALSE AFTER application_statement'],
  ['submitted_at', 'DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER zakat_eligible'],
];

for (const [name, definition] of columns) {
  const [[row]] = await pool.execute(
    'SELECT COUNT(*) AS total FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?',
    ['student_scholarships', name],
  );
  if (!Number(row.total)) await pool.query(`ALTER TABLE student_scholarships ADD COLUMN ${name} ${definition}`);
}

await pool.query(`UPDATE student_scholarships SET
  program_code=COALESCE(program_code,'LEGACY-SUPPORT'),
  requested_amount=IF(requested_amount=0,amount,requested_amount),
  support_type=IF(LOWER(title) LIKE '%zakat%','Zakat Support',support_type)`);

console.log('Scholarship application fields are ready.');
await pool.end();
