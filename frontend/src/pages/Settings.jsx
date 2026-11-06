import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../App.jsx";
import { DAYS } from "../format.js";

export default function Settings() {
  const { setUser, user } = useAuth();
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/profile").then((d) => setForm(d.profile)).catch((e) => setError(e.message));
  }, []);

  if (!form) return <div className="page">{error ? <p className="form-error">{error}</p> : <p className="muted">Loading…</p>}</div>;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const toggleDay = (d) =>
    setForm({ ...form, workDays: form.workDays.includes(d) ? form.workDays.filter((x) => x !== d) : [...form.workDays, d].sort() });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(""); setError("");
    try {
      const d = await api("/profile", {
        method: "PUT",
        body: { ...form, requiredHours: Number(form.requiredHours), dailyHours: Number(form.dailyHours), breakMinutes: Number(form.breakMinutes) },
      });
      setForm(d.profile);
      setUser({ ...user, fullName: d.profile.fullName });
      setMsg("Saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const text = (k, label, props = {}) => (
    <label className="field">
      <span>{label}</span>
      <input value={form[k]} onChange={set(k)} {...props} />
    </label>
  );

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">SETTINGS</p>
          <h1 className="display">Your OJT details</h1>
        </div>
      </header>

      <form className="settings" onSubmit={save}>
        <section className="card">
          <p className="kicker">YOU</p>
          {text("fullName", "Full name", { required: true, autoComplete: "name" })}
          <div className="two">
            {text("school", "School", { placeholder: "e.g. STI College Caloocan" })}
            {text("course", "Course", { placeholder: "e.g. BS Information Technology" })}
          </div>
        </section>

        <section className="card">
          <p className="kicker">COMPANY</p>
          <div className="two">
            {text("company", "Company")}
            {text("department", "Department")}
          </div>
          {text("supervisor", "Supervisor's name", { placeholder: "Shown on the DTR signature line" })}
        </section>

        <section className="card">
          <p className="kicker">HOURS & SCHEDULE</p>
          <div className="three">
            {text("requiredHours", "Required hours", { type: "number", min: 1, max: 2000, step: "0.5" })}
            {text("dailyHours", "Hours per day", { type: "number", min: 1, max: 16, step: "0.5" })}
            {text("breakMinutes", "Default break (min)", { type: "number", min: 0, max: 240 })}
          </div>
          {text("startDate", "OJT start date", { type: "date" })}
          <fieldset className="days">
            <legend>Work days</legend>
            {[1, 2, 3, 4, 5, 6, 0].map((d) => (
              <label key={d} className={`day ${form.workDays.includes(d) ? "on" : ""}`}>
                <input type="checkbox" checked={form.workDays.includes(d)} onChange={() => toggleDay(d)} />
                {DAYS[d]}
              </label>
            ))}
          </fieldset>
          <small className="hint">Used to estimate your finish date. The default break is subtracted when you clock out after 5+ hours.</small>
        </section>

        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="row-gap">
          <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
          {msg && <span className="ok" role="status">{msg}</span>}
        </div>
      </form>
    </div>
  );
}
