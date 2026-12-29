import { pool } from '../config/db.js';

try {
  const [[column]] = await pool.execute(
    "SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='donations' AND column_name='confirmed_at'",
  );
  if (!Number(column.count)) await pool.execute('ALTER TABLE donations ADD COLUMN confirmed_at DATETIME NULL AFTER donated_at');
  await pool.execute("UPDATE donations SET confirmed_at=donated_at WHERE status IN ('Received','Delivered') AND confirmed_at IS NULL");
  console.log('Donation confirmation-date migration completed.');
} finally {
  await pool.end();
}
