import { useEffect, useRef, useState } from "react";
import { hhmm, todayManila } from "../format.js";

// Modal form for adding or editing a time log.
export default function LogForm({ log, defaultBreak = 60, onSave, onClose }) {
  const [form, setForm] = useState(() =>
    log
      ? { date: log.date, timeIn: hhmm(log.timeIn), timeOut: hhmm(log.timeOut), breakMinutes: log.breakMinutes, tasks: log.tasks }
      : { date: todayManila(), timeIn: "08:00", timeOut: "17:00", breakMinutes: defaultBreak, tasks: "" }
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const first = useRef(null);

  useEffect(() => {
    first.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onSave({ ...form, breakMinutes: Number(form.breakMinutes) });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const isOpenLog = log?.open;

  return (
    <div className="modal-back" onClick={onClose}>
      <form className="modal" role="dialog" aria-modal="true" aria-label={log ? "Edit log" : "Add log"}
        onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{log ? "Edit log" : "Add a past day"}</h2>
        <label className="field">
          <span>Date</span>
          <input ref={first} type="date" value={form.date} max={todayManila()} onChange={set("date")} required />
        </label>
        <div className="two">
          <label className="field">
            <span>Time in</span>
            <input type="time" value={form.timeIn} onChange={set("timeIn")} required />
          </label>
          <label className="field">
            <span>Time out</span>
            <input type="time" value={form.timeOut} onChange={set("timeOut")} required={!isOpenLog} />
            {isOpenLog && <small className="hint">Leave empty to stay clocked in.</small>}
          </label>
        </div>
        <label className="field">
          <span>Break (minutes)</span>
          <input type="number" min="0" max="240" value={form.breakMinutes} onChange={set("breakMinutes")} />
        </label>
        <label className="field">
          <span>Tasks / notes</span>
          <textarea rows="3" value={form.tasks} onChange={set("tasks")} placeholder="What did you work on?" />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="row-gap end">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </div>
  );
}
