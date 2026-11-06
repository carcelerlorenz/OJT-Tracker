// Display helpers. Dates/times from the API are Manila local strings:
// "YYYY-MM-DD" and "YYYY-MM-DD HH:MM:SS".

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** 8.5 -> "8h 30m" */
export function hm(hours) {
  const total = Math.round((hours || 0) * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h}h ${String(m).padStart(2, "0")}m` : `${h}h`;
}

/** 123.456 -> "123.46" (trailing zeros trimmed) */
export function num(n, digits = 2) {
  return Number((n || 0).toFixed(digits)).toLocaleString("en-PH");
}

/** "2026-11-06" -> "Nov 6, 2026" */
export function niceDate(date, withYear = true) {
  if (!date) return "—";
  const [y, m, d] = date.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}${withYear ? `, ${y}` : ""}`;
}

export function weekdayOf(date) {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/** "2026-11" -> "November 2026" */
export function niceMonth(month) {
  const [y, m] = month.split("-").map(Number);
  return `${MONTHS_LONG[m - 1]} ${y}`;
}

/** "2026-11-06 13:05:00" -> "1:05 PM" */
export function clock(dt) {
  if (!dt) return "—";
  let [h, m] = dt.slice(11, 16).split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, "0")} ${ampm}`;
}

/** "2026-11-06 13:05:00" -> "13:05" (for <input type=time>) */
export const hhmm = (dt) => (dt ? dt.slice(11, 16) : "");

/** Manila local string -> epoch ms */
export const manilaMs = (dt) => Date.parse(`${dt.replace(" ", "T")}+08:00`);

/** Today in Manila as "YYYY-MM-DD" */
export const todayManila = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);

/** Number of days in a "YYYY-MM" month */
export function daysInMonth(month) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Elapsed ms -> "02:15:09" */
export function stopwatch(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");
}
