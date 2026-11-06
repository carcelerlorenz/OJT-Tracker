import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../App.jsx";
import { DAYS, clock, hm, manilaMs, niceDate, num, stopwatch, weekdayOf } from "../format.js";

function ProgressRing({ percent }) {
  const r = 88;
  const c = 2 * Math.PI * r;
  return (
    <svg className="ring" viewBox="0 0 200 200" role="img" aria-label={`${percent}% complete`}>
      <circle cx="100" cy="100" r={r} className="ring-track" />
      <circle cx="100" cy="100" r={r} className="ring-fill"
        strokeDasharray={c} strokeDashoffset={c - (Math.min(percent, 100) / 100) * c} />
    </svg>
  );
}

function greeting() {
  const h = new Date(Date.now() + 8 * 3600000).getUTCHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function Dashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [open, setOpen] = useState(null);
  const [offset, setOffset] = useState(0); // server clock − browser clock
  const [tick, setTick] = useState(Date.now());
  const [recent, setRecent] = useState([]);
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [outForm, setOutForm] = useState(null); // { breakMinutes, tasks } while confirming clock-out

  const load = useCallback(async () => {
    try {
      const [s, o, l, p] = await Promise.all([api("/summary"), api("/logs/open"), api("/logs"), api("/profile")]);
      setSummary(s);
      setOpen(o.log);
      setOffset(manilaMs(o.now) - Date.now());
      setRecent(l.logs.filter((x) => !x.open).slice(0, 5));
      setProfile(p.profile);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, [open]);

  const clockIn = async () => {
    setBusy(true); setError("");
    try { await api("/logs/clock-in", { method: "POST" }); await load(); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const startClockOut = () => {
    const elapsedH = (tick + offset - manilaMs(open.timeIn)) / 3600000;
    setOutForm({ breakMinutes: elapsedH >= 5 ? profile?.breakMinutes ?? 60 : 0, tasks: open.tasks || "" });
  };

  const clockOut = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await api("/logs/clock-out", { method: "POST", body: { breakMinutes: Number(outForm.breakMinutes), tasks: outForm.tasks } });
      setOutForm(null);
      await load();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  if (!summary) return <div className="page">{error ? <p className="form-error">{error}</p> : <p className="muted">Loading…</p>}</div>;

  const elapsed = open ? tick + offset - manilaMs(open.timeIn) : 0;
  const maxBar = Math.max(profile?.dailyHours || 8, ...summary.week.map((d) => d.hours));
  const needsSetup = profile && !profile.company;
  const done = summary.remainingHours <= 0;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">{niceDate(summary.today)}</p>
          <h1 className="display">{greeting()}, {user.fullName.split(" ")[0]}.</h1>
        </div>
      </header>

      {needsSetup && (
        <Link to="/settings" className="notice">
          <b>Finish your setup →</b> Add your company, supervisor and work schedule so your DTR and finish date are accurate.
        </Link>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="dash-grid">
        {/* Clock card */}
        <section className={`card clock-card ${open ? "is-in" : ""}`}>
          <p className="kicker">{open ? "CLOCKED IN" : "NOT CLOCKED IN"}</p>
          {open ? (
            <>
              <div className="timer" aria-live="polite">{stopwatch(elapsed)}</div>
              <p className="muted">Since {clock(open.timeIn)} · {niceDate(open.date, false)}</p>
              {!outForm ? (
                <button className="btn big danger" onClick={startClockOut} disabled={busy}>Clock out</button>
              ) : (
                <form className="out-form" onSubmit={clockOut}>
                  <label className="field">
                    <span>Break (minutes)</span>
                    <input type="number" min="0" max="240" value={outForm.breakMinutes}
                      onChange={(e) => setOutForm({ ...outForm, breakMinutes: e.target.value })} />
                  </label>
                  <label className="field">
                    <span>What did you work on today?</span>
                    <textarea rows="3" value={outForm.tasks} placeholder="e.g. Fixed login bug, attended standup"
                      onChange={(e) => setOutForm({ ...outForm, tasks: e.target.value })} />
                  </label>
                  <div className="row-gap">
                    <button className="btn danger" disabled={busy}>{busy ? "Saving…" : "Confirm clock out"}</button>
                    <button type="button" className="btn-ghost" onClick={() => setOutForm(null)}>Cancel</button>
                  </div>
                </form>
              )}
            </>
          ) : (
            <>
              <div className="timer dim">00:00:00</div>
              <p className="muted">{done ? "You've completed your required hours! 🎉" : "Tap when you start your shift."}</p>
              <button className="btn big" onClick={clockIn} disabled={busy}>{busy ? "…" : "Clock in"}</button>
            </>
          )}
        </section>

        {/* Progress card */}
        <section className="card progress-card">
          <div className="ring-wrap">
            <ProgressRing percent={summary.percent} />
            <div className="ring-label">
              <b>{num(summary.percent, 1)}%</b>
              <span>{num(summary.totalHours)} / {num(summary.requiredHours, 0)} hrs</span>
            </div>
          </div>
          <div className="progress-side">
            <div>
              <p className="kicker">HOURS LEFT</p>
              <p className="big-num">{num(summary.remainingHours)}</p>
            </div>
            <div>
              <p className="kicker">ESTIMATED FINISH</p>
              <p className="mid-num">{done ? "Done!" : niceDate(summary.estimatedFinish)}</p>
              {!done && <small className="muted">at {num(profile?.dailyHours ?? 8)} hrs per work day</small>}
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="stats">
          <div className="card stat"><p className="kicker">THIS WEEK</p><b>{hm(summary.weekHours)}</b></div>
          <div className="card stat"><p className="kicker">DAYS WORKED</p><b>{summary.daysWorked}</b></div>
          <div className="card stat"><p className="kicker">AVERAGE / DAY</p><b>{hm(summary.averagePerDay)}</b></div>
        </section>

        {/* Week chart */}
        <section className="card week-card">
          <div className="card-head"><p className="kicker">THIS WEEK</p><span className="muted small">{hm(summary.weekHours)} total</span></div>
          <div className="bars">
            {summary.week.map((d) => (
              <div className={`bar ${d.date === summary.today ? "today" : ""}`} key={d.date} title={`${niceDate(d.date)}: ${hm(d.hours)}`}>
                <span className="bar-val">{d.hours ? num(d.hours, 1) : ""}</span>
                <div className="bar-track"><div className="bar-fill" style={{ height: `${(d.hours / maxBar) * 100}%` }} /></div>
                <span className="bar-day">{DAYS[weekdayOf(d.date)]}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Recent */}
        <section className="card recent-card">
          <div className="card-head"><p className="kicker">RECENT LOGS</p><Link to="/logs" className="link">View all →</Link></div>
          {recent.length === 0 ? (
            <p className="muted empty">No logs yet this month. Clock in to start, or add a past day in Time Logs.</p>
          ) : (
            <ul className="recent">
              {recent.map((l) => (
                <li key={l.id}>
                  <div>
                    <b>{niceDate(l.date, false)}</b>
                    <span className="muted small">{clock(l.timeIn)} – {clock(l.timeOut)}{l.tasks ? ` · ${l.tasks}` : ""}</span>
                  </div>
                  <span className="pill">{hm(l.hours)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
