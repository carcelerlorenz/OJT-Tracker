import { Router } from "express";
import { pool } from "../db/pool.js";
import { requireAuth } from "../lib/auth.js";
import { getProfile } from "./profile.routes.js";
import {
  nowManila, todayManila, netHours, manilaToMs, addDays, startOfWeek, estimateFinish,
} from "../lib/time.js";

const router = Router();
router.use(requireAuth);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const AUTO_BREAK_AFTER_HOURS = 5; // default break only applies to shifts at least this long

function toDto(row, now) {
  return {
    id: row.id,
    date: row.work_date,
    timeIn: row.time_in,
    timeOut: row.time_out,
    breakMinutes: row.break_minutes,
    tasks: row.tasks || "",
    hours: netHours(row.time_in, row.time_out, row.break_minutes, row.time_out ? null : now),
    open: !row.time_out,
  };
}

/** Is there another log of this user that overlaps [start, end)? */
async function overlaps(userId, start, end, exceptId = 0) {
  const [rows] = await pool.query(
    `SELECT id FROM time_logs
      WHERE user_id = ? AND id <> ?
        AND time_in < ? AND COALESCE(time_out, '9999-12-31 00:00:00') > ?
      LIMIT 1`,
    [userId, exceptId, end, start]
  );
  return rows.length > 0;
}

async function openLog(userId) {
  const [rows] = await pool.query(
    "SELECT * FROM time_logs WHERE user_id = ? AND time_out IS NULL ORDER BY time_in DESC LIMIT 1",
    [userId]
  );
  return rows[0] || null;
}

/** Validates the fields of a manual entry / edit. Returns { error } or { start, end, ... }. */
function parseEntry(body, { allowOpen = false } = {}) {
  const date = String(body.date || "");
  const timeIn = String(body.timeIn || "");
  const timeOut = body.timeOut ? String(body.timeOut) : "";
  const breakMinutes = Math.round(Number(body.breakMinutes ?? 0));
  const tasks = String(body.tasks ?? "").trim().slice(0, 2000);

  if (!DATE_RE.test(date)) return { error: "Pick a valid date." };
  if (!TIME_RE.test(timeIn)) return { error: "Enter a valid time in (HH:MM)." };
  if (!timeOut && !allowOpen) return { error: "Enter a time out." };
  if (timeOut && !TIME_RE.test(timeOut)) return { error: "Enter a valid time out (HH:MM)." };
  if (!(breakMinutes >= 0 && breakMinutes <= 240)) return { error: "Break must be between 0 and 240 minutes." };

  const start = `${date} ${timeIn}:00`;
  const end = timeOut ? `${date} ${timeOut}:00` : null;
  if (end && manilaToMs(end) <= manilaToMs(start)) return { error: "Time out must be later than time in (same day)." };
  if (end && (manilaToMs(end) - manilaToMs(start)) / 60000 <= breakMinutes) return { error: "Break is longer than the time worked." };
  if (manilaToMs(start) > manilaToMs(nowManila())) return { error: "You can't log time in the future." };
  if (end && manilaToMs(end) > manilaToMs(nowManila())) return { error: "Time out can't be in the future." };

  return { date, start, end, breakMinutes, tasks };
}

// ---------- List ----------
router.get("/", async (req, res) => {
  const month = String(req.query.month || todayManila().slice(0, 7));
  if (!MONTH_RE.test(month)) return res.status(400).json({ error: "Invalid month." });
  const [rows] = await pool.query(
    `SELECT * FROM time_logs WHERE user_id = ? AND work_date >= ? AND work_date < ?
      ORDER BY work_date DESC, time_in DESC`,
    [req.userId, `${month}-01`, addDays(`${month}-28`, 4).slice(0, 7) + "-01"]
  );
  const now = nowManila();
  res.json({ month, logs: rows.map((r) => toDto(r, now)) });
});

// ---------- Clock in / out ----------
router.get("/open", async (req, res) => {
  const log = await openLog(req.userId);
  res.json({ log: log ? toDto(log, nowManila()) : null, now: nowManila() });
});

router.post("/clock-in", async (req, res) => {
  if (await openLog(req.userId)) return res.status(409).json({ error: "You're already clocked in." });
  const now = nowManila();
  if (await overlaps(req.userId, now, "9999-12-31 00:00:00")) {
    return res.status(409).json({ error: "You already have a log covering this time." });
  }
  const [r] = await pool.query(
    "INSERT INTO time_logs (user_id, work_date, time_in) VALUES (?, ?, ?)",
    [req.userId, now.slice(0, 10), now]
  );
  const [rows] = await pool.query("SELECT * FROM time_logs WHERE id = ?", [r.insertId]);
  res.status(201).json({ log: toDto(rows[0], now) });
});

router.post("/clock-out", async (req, res) => {
  const log = await openLog(req.userId);
  if (!log) return res.status(409).json({ error: "You're not clocked in." });

  const profile = await getProfile(req.userId);
  const now = nowManila();
  const grossHours = (manilaToMs(now) - manilaToMs(log.time_in)) / 3600000;
  const defaultBreak = grossHours >= AUTO_BREAK_AFTER_HOURS ? profile.breakMinutes : 0;
  let breakMinutes = req.body.breakMinutes === undefined || req.body.breakMinutes === ""
    ? defaultBreak
    : Math.round(Number(req.body.breakMinutes));
  if (!(breakMinutes >= 0 && breakMinutes <= 240)) return res.status(400).json({ error: "Break must be between 0 and 240 minutes." });
  breakMinutes = Math.min(breakMinutes, Math.floor(grossHours * 60)); // never more than the time worked
  const tasks = req.body.tasks !== undefined ? String(req.body.tasks).trim().slice(0, 2000) : log.tasks;

  await pool.query(
    "UPDATE time_logs SET time_out = ?, break_minutes = ?, tasks = ? WHERE id = ? AND user_id = ?",
    [now, breakMinutes, tasks || null, log.id, req.userId]
  );
  const [rows] = await pool.query("SELECT * FROM time_logs WHERE id = ?", [log.id]);
  res.json({ log: toDto(rows[0], now) });
});

// ---------- Manual entries ----------
router.post("/", async (req, res) => {
  const e = parseEntry(req.body);
  if (e.error) return res.status(400).json({ error: e.error });
  if (await overlaps(req.userId, e.start, e.end)) {
    return res.status(409).json({ error: "This overlaps another log. Check your times." });
  }
  const [r] = await pool.query(
    "INSERT INTO time_logs (user_id, work_date, time_in, time_out, break_minutes, tasks) VALUES (?, ?, ?, ?, ?, ?)",
    [req.userId, e.date, e.start, e.end, e.breakMinutes, e.tasks || null]
  );
  const [rows] = await pool.query("SELECT * FROM time_logs WHERE id = ?", [r.insertId]);
  res.status(201).json({ log: toDto(rows[0], nowManila()) });
});

router.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [found] = await pool.query("SELECT * FROM time_logs WHERE id = ? AND user_id = ?", [id, req.userId]);
  if (!found[0]) return res.status(404).json({ error: "Log not found." });

  const e = parseEntry(req.body, { allowOpen: !found[0].time_out });
  if (e.error) return res.status(400).json({ error: e.error });
  if (await overlaps(req.userId, e.start, e.end ?? "9999-12-31 00:00:00", id)) {
    return res.status(409).json({ error: "This overlaps another log. Check your times." });
  }
  await pool.query(
    "UPDATE time_logs SET work_date = ?, time_in = ?, time_out = ?, break_minutes = ?, tasks = ? WHERE id = ? AND user_id = ?",
    [e.date, e.start, e.end, e.breakMinutes, e.tasks || null, id, req.userId]
  );
  const [rows] = await pool.query("SELECT * FROM time_logs WHERE id = ?", [id]);
  res.json({ log: toDto(rows[0], nowManila()) });
});

router.delete("/:id", async (req, res) => {
  const [r] = await pool.query("DELETE FROM time_logs WHERE id = ? AND user_id = ?", [Number(req.params.id), req.userId]);
  if (!r.affectedRows) return res.status(404).json({ error: "Log not found." });
  res.json({ ok: true });
});

// ---------- CSV export ----------
router.get("/export.csv", async (req, res) => {
  const month = req.query.month ? String(req.query.month) : null;
  if (month && !MONTH_RE.test(month)) return res.status(400).json({ error: "Invalid month." });
  const params = [req.userId];
  let where = "user_id = ? AND time_out IS NOT NULL";
  if (month) {
    where += " AND work_date >= ? AND work_date < ?";
    params.push(`${month}-01`, addDays(`${month}-28`, 4).slice(0, 7) + "-01");
  }
  const [rows] = await pool.query(`SELECT * FROM time_logs WHERE ${where} ORDER BY time_in`, params);
  const cell = (v) => {
    let s = String(v ?? "");
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [["Date", "Time In", "Time Out", "Break (min)", "Hours", "Tasks"].join(",")];
  for (const r of rows) {
    lines.push([r.work_date, r.time_in.slice(11, 16), r.time_out.slice(11, 16), r.break_minutes,
      netHours(r.time_in, r.time_out, r.break_minutes).toFixed(2), r.tasks].map(cell).join(","));
  }
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="ojt-logs${month ? "-" + month : ""}.csv"`);
  res.send("﻿" + lines.join("\r\n"));
});

// ---------- Summary for the dashboard ----------
export async function buildSummary(userId) {
  const profile = await getProfile(userId);
  const [rows] = await pool.query("SELECT * FROM time_logs WHERE user_id = ? AND time_out IS NOT NULL", [userId]);
  const now = nowManila();
  const today = now.slice(0, 10);

  let total = 0;
  const perDay = new Map();
  for (const r of rows) {
    const h = netHours(r.time_in, r.time_out, r.break_minutes);
    total += h;
    perDay.set(r.work_date, (perDay.get(r.work_date) || 0) + h);
  }
  total = Math.round(total * 100) / 100;
  const remaining = Math.max(0, Math.round((profile.requiredHours - total) * 100) / 100);

  const monday = startOfWeek(today);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    return { date, hours: Math.round((perDay.get(date) || 0) * 100) / 100 };
  });

  // If today already has hours, estimate from tomorrow
  const fromDate = (perDay.get(today) || 0) > 0 ? addDays(today, 1) : today;
  // Only days with actual hours count (an instant clock-in/out mistake doesn't)
  const daysWorked = [...perDay.values()].filter((h) => h > 0).length;

  return {
    requiredHours: profile.requiredHours,
    totalHours: total,
    remainingHours: remaining,
    percent: Math.min(100, Math.round((total / profile.requiredHours) * 1000) / 10),
    daysWorked,
    averagePerDay: daysWorked ? Math.round((total / daysWorked) * 100) / 100 : 0,
    weekHours: Math.round(week.reduce((s, d) => s + d.hours, 0) * 100) / 100,
    week,
    estimatedFinish: estimateFinish(remaining, profile.dailyHours, profile.workDays, fromDate),
    today,
  };
}

export default router;
