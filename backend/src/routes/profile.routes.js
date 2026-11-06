import { Router } from "express";
import { pool } from "../db/pool.js";
import { requireAuth } from "../lib/auth.js";

const router = Router();
router.use(requireAuth);

export async function getProfile(userId) {
  const [rows] = await pool.query(
    `SELECT u.full_name, u.email, p.school, p.course, p.company, p.department, p.supervisor,
            p.required_hours, p.daily_hours, p.break_minutes, p.work_days, p.start_date
       FROM users u JOIN profiles p ON p.user_id = u.id
      WHERE u.id = ?`,
    [userId]
  );
  const r = rows[0];
  if (!r) return null;
  return {
    fullName: r.full_name,
    email: r.email,
    school: r.school || "",
    course: r.course || "",
    company: r.company || "",
    department: r.department || "",
    supervisor: r.supervisor || "",
    requiredHours: Number(r.required_hours),
    dailyHours: Number(r.daily_hours),
    breakMinutes: Number(r.break_minutes),
    workDays: r.work_days ? r.work_days.split(",").map(Number) : [],
    startDate: r.start_date || "",
  };
}

router.get("/", async (req, res) => {
  res.json({ profile: await getProfile(req.userId) });
});

router.put("/", async (req, res) => {
  const b = req.body;
  const text = (v, max) => String(v ?? "").trim().slice(0, max) || null;

  const fullName = String(b.fullName ?? "").trim();
  const requiredHours = Number(b.requiredHours);
  const dailyHours = Number(b.dailyHours);
  const breakMinutes = Number(b.breakMinutes);
  const workDays = Array.isArray(b.workDays) ? [...new Set(b.workDays.map(Number))].filter((d) => d >= 0 && d <= 6).sort() : [];
  const startDate = b.startDate ? String(b.startDate) : null;

  if (fullName.length < 2) return res.status(400).json({ error: "Enter your full name." });
  if (!(requiredHours > 0 && requiredHours <= 2000)) return res.status(400).json({ error: "Required hours must be between 1 and 2000." });
  if (!(dailyHours > 0 && dailyHours <= 16)) return res.status(400).json({ error: "Hours per day must be between 1 and 16." });
  if (!(breakMinutes >= 0 && breakMinutes <= 240)) return res.status(400).json({ error: "Break must be between 0 and 240 minutes." });
  if (workDays.length === 0) return res.status(400).json({ error: "Pick at least one work day." });
  if (startDate && !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return res.status(400).json({ error: "Invalid start date." });

  await pool.query("UPDATE users SET full_name = ? WHERE id = ?", [fullName, req.userId]);
  await pool.query(
    `UPDATE profiles SET school = ?, course = ?, company = ?, department = ?, supervisor = ?,
            required_hours = ?, daily_hours = ?, break_minutes = ?, work_days = ?, start_date = ?
      WHERE user_id = ?`,
    [
      text(b.school, 160), text(b.course, 160), text(b.company, 160), text(b.department, 160), text(b.supervisor, 120),
      requiredHours, dailyHours, Math.round(breakMinutes), workDays.join(","), startDate, req.userId,
    ]
  );
  res.json({ profile: await getProfile(req.userId) });
});

export default router;
