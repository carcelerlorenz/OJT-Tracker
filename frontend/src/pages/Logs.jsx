import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import LogForm from "../components/LogForm.jsx";
import { DAYS, clock, hm, niceDate, niceMonth, todayManila, weekdayOf } from "../format.js";

export default function Logs() {
  const [month, setMonth] = useState(todayManila().slice(0, 7));
  const [logs, setLogs] = useState(null);
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(null); // null | "new" | log
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const l = await api(`/logs?month=${month}`);
      setLogs(l.logs);
    } catch (e) {
      setError(e.message);
    }
  }, [month]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { api("/profile").then((p) => setProfile(p.profile)).catch(() => {}); }, []);

  const save = async (form) => {
    if (editing === "new") await api("/logs", { method: "POST", body: form });
    else await api(`/logs/${editing.id}`, { method: "PUT", body: form });
    setEditing(null);
    await load();
  };

  const remove = async (log) => {
    if (!confirm(`Delete the log for ${niceDate(log.date)} (${hm(log.hours)})?`)) return;
    try {
      await api(`/logs/${log.id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const total = (logs || []).filter((l) => !l.open).reduce((s, l) => s + l.hours, 0);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">TIME LOGS</p>
          <h1 className="display">{niceMonth(month)}</h1>
        </div>
        <div className="row-gap wrap">
          <input className="month" type="month" value={month} max={todayManila().slice(0, 7)}
            onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Month" />
          <a className="btn-ghost" href={`/api/logs/export.csv?month=${month}`}>Export CSV</a>
          <button className="btn" onClick={() => setEditing("new")}>+ Add past day</button>
        </div>
      </header>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="card table-card">
        <div className="card-head">
          <p className="kicker">{logs ? `${logs.length} ENTR${logs.length === 1 ? "Y" : "IES"}` : "LOADING"}</p>
          <span className="pill strong">Month total: {hm(total)}</span>
        </div>
        {logs && logs.length === 0 ? (
          <p className="muted empty">No logs for {niceMonth(month)}.</p>
        ) : (
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr><th>Date</th><th>In</th><th>Out</th><th>Break</th><th>Hours</th><th>Tasks</th><th aria-label="Actions" /></tr>
              </thead>
              <tbody>
                {(logs || []).map((l) => (
                  <tr key={l.id} className={l.open ? "open-row" : ""}>
                    <td><b>{niceDate(l.date, false)}</b> <span className="muted small">{DAYS[weekdayOf(l.date)]}</span></td>
                    <td>{clock(l.timeIn)}</td>
                    <td>{l.open ? <span className="pill live">In progress</span> : clock(l.timeOut)}</td>
                    <td>{l.breakMinutes ? `${l.breakMinutes}m` : "—"}</td>
                    <td><b>{hm(l.hours)}</b></td>
                    <td className="tasks">{l.tasks || <span className="muted">—</span>}</td>
                    <td className="actions">
                      <button className="link" onClick={() => setEditing(l)}>Edit</button>
                      <button className="link danger" onClick={() => remove(l)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <LogForm log={editing === "new" ? null : editing} defaultBreak={profile?.breakMinutes ?? 60}
          onSave={save} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}
