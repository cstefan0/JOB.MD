-- Adaugă coloanele lipsă pentru upload CV
ALTER TABLE cvs
  ADD COLUMN file_name VARCHAR(255) NULL,
  ADD COLUMN mime VARCHAR(80) NULL;
