-- OJT Hours Tracker schema (MySQL 8)

CREATE TABLE IF NOT EXISTS users (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name       VARCHAR(120) NOT NULL,
  email           VARCHAR(190) NOT NULL UNIQUE,
  password_hash   VARCHAR(100) NOT NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id         INT UNSIGNED PRIMARY KEY,
  school          VARCHAR(160) NULL,
  course          VARCHAR(160) NULL,
  company         VARCHAR(160) NULL,
  department      VARCHAR(160) NULL,
  supervisor      VARCHAR(120) NULL,
  required_hours  DECIMAL(6,2) NOT NULL DEFAULT 480.00,
  daily_hours     DECIMAL(4,2) NOT NULL DEFAULT 8.00,   -- expected net hours per work day
  break_minutes   SMALLINT UNSIGNED NOT NULL DEFAULT 60, -- default lunch break
  work_days       VARCHAR(20) NOT NULL DEFAULT '1,2,3,4,5', -- 0=Sun ... 6=Sat
  start_date      DATE NULL,
  CONSTRAINT fk_profiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS time_logs (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id         INT UNSIGNED NOT NULL,
  work_date       DATE NOT NULL,                 -- date in Asia/Manila
  time_in         DATETIME NOT NULL,             -- stored as Manila local time
  time_out        DATETIME NULL,                 -- NULL while clocked in
  break_minutes   SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  tasks           TEXT NULL,                     -- what was done that day
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_logs_user_date (user_id, work_date)
);
