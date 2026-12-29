SET @has_confirmed_at := (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema=DATABASE() AND table_name='donations' AND column_name='confirmed_at'
);
SET @statement := IF(@has_confirmed_at=0,
  'ALTER TABLE donations ADD COLUMN confirmed_at DATETIME NULL AFTER donated_at',
  'SELECT 1'
);
PREPARE migration_statement FROM @statement;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

UPDATE donations
SET confirmed_at=donated_at
WHERE status IN ('Received','Delivered') AND confirmed_at IS NULL;
