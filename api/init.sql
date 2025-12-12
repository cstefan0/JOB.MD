-- init.sql: Create database and users table
CREATE DATABASE IF NOT EXISTS jobjob CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE jobjob;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(120),
  last_name VARCHAR(120),
  phone VARCHAR(50),
  is_confirmed TINYINT(1) DEFAULT 0,
  confirm_token VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Jobs and professions tables for search/filter
CREATE TABLE IF NOT EXISTS professions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS jobs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  city VARCHAR(120),
  profession_id INT UNSIGNED,
  category VARCHAR(120),
  job_type VARCHAR(80),
  salary_min INT DEFAULT NULL,
  salary_max INT DEFAULT NULL,
  remote TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (profession_id) REFERENCES professions(id) ON DELETE SET NULL
);

-- sample professions
INSERT IGNORE INTO professions (name) VALUES
('IT, Programare'),
('Marketing, Publicitate'),
('Contabilitate, economiști'),
('Construcții, Reparații'),
('Resurse Umane, HR');

-- sample jobs
INSERT IGNORE INTO jobs (title, description, city, profession_id, category, job_type, salary_min, salary_max, remote)
VALUES
('Programator Frontend', 'Lucrezi cu React si CSS. Proiecte interesante.', 'Chisinau', (SELECT id FROM professions WHERE name='IT, Programare'), 'IT', 'Full-time', 8000, 15000, 0),
('Analist Date', 'Analiza date si rapoarte.', 'Bălți', (SELECT id FROM professions WHERE name='IT, Programare'), 'Finante', 'Full-time', 7000, 12000, 0),
('Vânzător Magazin', 'Lucru in magazin, relationare cu clientii.', 'Cahul', (SELECT id FROM professions WHERE name='Resurse Umane, HR'), 'Retail', 'Part-time', 3000, 5000, 0),
('Inginer Mecanica', 'Mentenanta echipamente.', 'Chisinau', (SELECT id FROM professions WHERE name='Construcții, Reparații'), 'Constructii', 'Full-time', 6000, 11000, 0),
('Specialist HR', 'Recruitment si training.', 'Chisinau', (SELECT id FROM professions WHERE name='Resurse Umane, HR'), 'HR', 'Full-time', 5000, 9000, 0);

-- messages table for contact form
CREATE TABLE IF NOT EXISTS messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  email VARCHAR(200) NOT NULL,
  subject VARCHAR(255) DEFAULT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
