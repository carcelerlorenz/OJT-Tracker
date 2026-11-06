import { Router } from "express";
import bcrypt from "bcryptjs";
import { pool } from "../db/pool.js";
import { setSession, clearSession, requireAuth, rateLimit } from "../lib/auth.js";

const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function checkPassword(pw) {
  if (typeof pw !== "string" || pw.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Password needs at least one letter and one number.";
  return null;
}

router.post("/register", limiter, async (req, res) => {
  const fullName = String(req.body.fullName || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const { password } = req.body;

  if (fullName.length < 2) return res.status(400).json({ error: "Enter your full name." });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: "Enter a valid email address." });
  const pwError = checkPassword(password);
  if (pwError) return res.status(400).json({ error: pwError });

  const [existing] = await pool.query("SELECT id FROM users WHERE email = ?", [email]);
  if (existing.length) return res.status(409).json({ error: "An account with this email already exists." });

  const hash = await bcrypt.hash(password, 12);
  const [result] = await pool.query(
    "INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)",
    [fullName, email, hash]
  );
  await pool.query("INSERT INTO profiles (user_id) VALUES (?)", [result.insertId]);

  setSession(res, result.insertId);
  res.status(201).json({ user: { id: result.insertId, fullName, email } });
});

router.post("/login", limiter, async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const [rows] = await pool.query("SELECT id, full_name, email, password_hash FROM users WHERE email = ?", [email]);
  const user = rows[0];
  // Same message for unknown email and wrong password, so emails can't be guessed
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: "Wrong email or password." });
  }
  setSession(res, user.id);
  res.json({ user: { id: user.id, fullName: user.full_name, email: user.email } });
});

router.post("/logout", (req, res) => {
  clearSession(res);
  res.json({ ok: true });
});

router.get("/me", requireAuth, async (req, res) => {
  const [rows] = await pool.query("SELECT id, full_name, email FROM users WHERE id = ?", [req.userId]);
  if (!rows[0]) {
    clearSession(res);
    return res.status(401).json({ error: "Please log in." });
  }
  res.json({ user: { id: rows[0].id, fullName: rows[0].full_name, email: rows[0].email } });
});

export default router;
