// Pure time helpers. Everything is in Asia/Manila (UTC+8, no daylight saving),
// so local times are handled as plain "YYYY-MM-DD HH:MM:SS" strings.

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;

/** Current Manila time as "YYYY-MM-DD HH:MM:SS". */
export function nowManila(now = new Date()) {
  return new Date(now.getTime() + MANILA_OFFSET_MS).toISOString().slice(0, 19).replace("T", " ");
}

/** Today's date in Manila as "YYYY-MM-DD". */
export function todayManila(now = new Date()) {
  return nowManila(now).slice(0, 10);
}

/** Parse a Manila "YYYY-MM-DD HH:MM[:SS]" string into epoch milliseconds. */
export function manilaToMs(local) {
  const [d, t = "00:00:00"] = local.split(" ");
  const time = t.length === 5 ? `${t}:00` : t;
  const ms = Date.parse(`${d}T${time}+08:00`);
  if (Number.isNaN(ms)) throw new Error(`Invalid date/time: ${local}`);
  return ms;
}

/**
 * Net hours worked: (time out − time in) − break, never below zero.
 * Returns a number rounded to 2 decimals. Open logs (no time out) count up to `untilLocal`.
 */
export function netHours(timeIn, timeOut, breakMinutes = 0, untilLocal = null) {
  const end = timeOut ?? untilLocal;
  if (!end) return 0;
  const minutes = (manilaToMs(end) - manilaToMs(timeIn)) / 60000 - breakMinutes;
  return Math.max(0, Math.round((minutes / 60) * 100) / 100);
}

/** Add `days` to a "YYYY-MM-DD" date. */
export function addDays(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Day of week (0 = Sunday) for a "YYYY-MM-DD" date. */
export function weekday(date) {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/**
 * Estimated date the OJT is finished, counting only work days.
 * @param remaining hours still needed
 * @param dailyHours expected net hours per work day
 * @param workDays array of weekdays worked (0 = Sunday)
 * @param fromDate first day that can still be worked ("YYYY-MM-DD")
 */
export function estimateFinish(remaining, dailyHours, workDays, fromDate) {
  if (remaining <= 0) return null;
  if (!(dailyHours > 0) || workDays.length === 0) return null;
  let daysNeeded = Math.ceil(remaining / dailyHours - 1e-9);
  let date = fromDate;
  for (let guard = 0; guard < 3660; guard++) {
    if (workDays.includes(weekday(date))) {
      daysNeeded--;
      if (daysNeeded === 0) return date;
    }
    date = addDays(date, 1);
  }
  return null;
}

/** Monday of the week containing `date`. */
export function startOfWeek(date) {
  const wd = weekday(date);
  return addDays(date, wd === 0 ? -6 : 1 - wd);
}
