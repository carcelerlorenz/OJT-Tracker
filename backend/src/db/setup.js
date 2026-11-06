// Creates the database (if missing) and its tables. Safe to run more than once.
import mysql from "mysql2/promise";
import { readFile } from "node:fs/promises";
import "dotenv/config";

const dbName = process.env.DB_NAME || "ojt_tracker";
if (!/^[A-Za-z0-9_]+$/.test(dbName)) throw new Error("DB_NAME may only contain letters, numbers and _");

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  multipleStatements: true,
});

await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
await conn.query(`USE \`${dbName}\``);
const schema = await readFile(new URL("./schema.sql", import.meta.url), "utf8");
await conn.query(schema);
await conn.end();

console.log(`Database "${dbName}" is ready.`);
