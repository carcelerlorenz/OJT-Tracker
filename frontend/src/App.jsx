import { createContext, useContext, useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { api } from "./api.js";
import Layout from "./components/Layout.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Logs from "./pages/Logs.jsx";
import Dtr from "./pages/Dtr.jsx";
import Settings from "./pages/Settings.jsx";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export default function App() {
  const [user, setUser] = useState(undefined); // undefined = still checking
  const [serverDown, setServerDown] = useState(false);

  useEffect(() => {
    api("/auth/me")
      .then((d) => setUser(d.user))
      .catch((e) => {
        if (e.status >= 500 || !e.status) setServerDown(true);
        setUser(null);
      });
  }, []);

  const logout = async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null);
  };

  if (user === undefined) return <div className="boot">Loading…</div>;

  return (
    <AuthContext.Provider value={{ user, setUser, logout }}>
      {serverDown && !user && (
        <div className="banner-error">Can't reach the server. Start the backend with <code>npm run dev</code> in the backend folder.</div>
      )}
      <Routes>
        {!user ? (
          <>
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
        ) : (
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/logs" element={<Logs />} />
            <Route path="/dtr" element={<Dtr />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        )}
      </Routes>
    </AuthContext.Provider>
  );
}
