ALTER TABLE accounts ADD COLUMN mode_models TEXT;

UPDATE accounts SET mode_models = '{}' WHERE mode_models IS NULL;
