import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../App.jsx";
import { ThemeButton } from "../components/Layout.jsx";

export default function AuthPage({ mode }) {
  const isLogin = mode === "login";
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const d = await api(isLogin ? "/auth/login" : "/auth/register", { method: "POST", body: form });
      setUser(d.user);
      navigate(isLogin ? "/" : "/settings", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth-art">
        <div className="auth-top"><ThemeButton /></div>
        <p className="kicker">OJT HOURS TRACKER</p>
        <h1 className="display">480<br />HOURS.<br /><span>ONE TAP</span><br />AT A TIME.</h1>
        <p className="muted">Clock in, clock out, and always know how many hours you have left — then print your DTR when it's time to submit.</p>
      </div>
      <form className="auth-card" onSubmit={submit} noValidate>
        <h2>{isLogin ? "Welcome back" : "Create your account"}</h2>
        <p className="muted small">{isLogin ? "Log in to keep tracking your hours." : "It takes less than a minute."}</p>

        {!isLogin && (
          <label className="field">
            <span>Full name</span>
            <input value={form.fullName} onChange={set("fullName")} autoComplete="name" required />
          </label>
        )}
        <label className="field">
          <span>Email</span>
          <input type="email" value={form.email} onChange={set("email")} autoComplete="email" required />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" value={form.password} onChange={set("password")}
            autoComplete={isLogin ? "current-password" : "new-password"} required />
          {!isLogin && <small className="hint">At least 8 characters, with a letter and a number.</small>}
        </label>

        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? "Please wait…" : isLogin ? "Log in" : "Create account"}</button>

        <p className="switch">
          {isLogin ? "No account yet? " : "Already have an account? "}
          <Link to={isLogin ? "/register" : "/login"}>{isLogin ? "Create one" : "Log in"}</Link>
        </p>
      </form>
    </div>
  );
}
