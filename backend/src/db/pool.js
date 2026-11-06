import mysql from "mysql2/promise";
import "dotenv/config";

// All DATETIME values are Manila local time. `dateStrings` keeps them as plain
// strings ("2026-11-06 08:00:00") so the server's own timezone never shifts them.
export const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "ojt_tracker",
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
});
