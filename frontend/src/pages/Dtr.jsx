import { useEffect, useState } from "react";
import { api } from "../api.js";
import { DAYS, clock, daysInMonth, hm, niceMonth, num, todayManila, weekdayOf } from "../format.js";

// Printable Daily Time Record for one month.
export default function Dtr() {
  const [month, setMonth] = useState(todayManila().slice(0, 7));
  const [logs, setLogs] = useState([]);
  const [profile, setProfile] = useState(null);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api(`/logs?month=${month}`), api("/profile"), api("/summary")])
      .then(([l, p, s]) => { setLogs(l.logs.filter((x) => !x.open)); setProfile(p.profile); setSummary(s); })
      .catch((e) => setError(e.message));
  }, [month]);

  if (!profile) return <div className="page">{error ? <p className="form-error">{error}</p> : <p className="muted">Loading…</p>}</div>;

  // Group logs by date (a day can have more than one shift)
  const byDate = new Map();
  [...logs].sort((a, b) => a.timeIn.localeCompare(b.timeIn)).forEach((l) => {
    if (!byDate.has(l.date)) byDate.set(l.date, []);
    byDate.get(l.date).push(l);
  });
  const days = Array.from({ length: daysInMonth(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
  const monthTotal = logs.reduce((s, l) => s + l.hours, 0);

  return (
    <div className="page">
      <header className="page-head no-print">
        <div>
          <p className="kicker">DAILY TIME RECORD</p>
          <h1 className="display">Print your DTR</h1>
        </div>
        <div className="row-gap wrap">
          <input className="month" type="month" value={month} max={todayManila().slice(0, 7)}
            onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Month" />
          <button className="btn" onClick={() => window.print()}>Print / Save as PDF</button>
        </div>
      </header>
      {error && <p className="form-error no-print">{error}</p>}

      <article className="dtr">
        <div className="dtr-title">
          <h2>DAILY TIME RECORD</h2>
          <p>On-the-Job Training · {niceMonth(month)}</p>
        </div>

        <dl className="dtr-info">
          <div><dt>Name</dt><dd>{profile.fullName}</dd></div>
          <div><dt>School</dt><dd>{profile.school || "—"}</dd></div>
          <div><dt>Course</dt><dd>{profile.course || "—"}</dd></div>
          <div><dt>Company</dt><dd>{profile.company || "—"}</dd></div>
          <div><dt>Department</dt><dd>{profile.department || "—"}</dd></div>
          <div><dt>Supervisor</dt><dd>{profile.supervisor || "—"}</dd></div>
        </dl>

        <table className="dtr-table">
          <thead>
            <tr><th>Day</th><th>Date</th><th>Time In</th><th>Time Out</th><th>Break</th><th>Hours</th><th>Tasks / Remarks</th></tr>
          </thead>
          <tbody>
            {days.map((date) => {
              const items = byDate.get(date) || [];
              const wd = weekdayOf(date);
              const off = !profile.workDays.includes(wd);
              if (items.length === 0) {
                return (
                  <tr key={date} className={off ? "off" : ""}>
                    <td>{DAYS[wd]}</td><td>{Number(date.slice(8))}</td>
                    <td colSpan="5" className="dtr-blank">{off ? "" : ""}</td>
                  </tr>
                );
              }
              return items.map((l, i) => (
                <tr key={l.id}>
                  {i === 0 && <td rowSpan={items.length}>{DAYS[wd]}</td>}
                  {i === 0 && <td rowSpan={items.length}>{Number(date.slice(8))}</td>}
                  <td>{clock(l.timeIn)}</td>
                  <td>{clock(l.timeOut)}</td>
                  <td>{l.breakMinutes ? `${l.breakMinutes}m` : "—"}</td>
                  <td>{num(l.hours)}</td>
                  <td className="dtr-tasks">{l.tasks}</td>
                </tr>
              ));
            })}
          </tbody>
          <tfoot>
            <tr><td colSpan="5">Total hours this month</td><td>{num(monthTotal)}</td><td>{hm(monthTotal)}</td></tr>
            {summary && (
              <tr><td colSpan="5">Total hours rendered to date</td><td>{num(summary.totalHours)}</td>
                <td>of {num(summary.requiredHours, 0)} required · {num(summary.remainingHours)} left</td></tr>
            )}
          </tfoot>
        </table>

        <p className="dtr-cert">I certify on my honor that the above is a true and correct report of the hours of work performed.</p>
        <div className="dtr-sign">
          <div><span>{profile.fullName}</span><small>Student Trainee</small></div>
          <div><span>{profile.supervisor || " "}</span><small>Supervisor / In-charge</small></div>
        </div>
      </article>
    </div>
  );
}
