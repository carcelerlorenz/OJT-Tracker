import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../App.jsx";

const links = [
  ["/", "Dashboard", "M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z"],
  ["/logs", "Time Logs", "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"],
  ["/dtr", "DTR", "M7 3h7l5 5v13H7V3Zm7 0v5h5M10 13h6M10 17h6"],
  ["/settings", "Settings", "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4"],
];

export function ThemeButton() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || "light");
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("ojt-theme", next); } catch { /* ignore */ }
    setTheme(next);
  };
  return (
    <button className="icon-btn" onClick={toggle} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
      {theme === "dark" ? "☀" : "☾"}
    </button>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="shell">
      <aside className="sidebar no-print">
        <div className="brand">
          <span className="brand-mark">◷</span>
          <span>OJT<br />TRACKER</span>
        </div>
        <nav>
          {links.map(([to, label, d]) => (
            <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => (isActive ? "active" : "")}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="me">
            <span className="avatar">{user.fullName.trim()[0]?.toUpperCase()}</span>
            <span className="me-name">{user.fullName}</span>
          </div>
          <div className="row-gap">
            <ThemeButton />
            <button className="btn-ghost small" onClick={logout}>Log out</button>
          </div>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
