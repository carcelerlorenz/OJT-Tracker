import jwt from "jsonwebtoken";

const COOKIE = "ojt_session";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s || s === "change-me" || s.length < 32) {
    throw new Error("Set JWT_SECRET in backend/.env to a long random string (32+ characters).");
  }
  return s;
}

export function setSession(res, userId) {
  const token = jwt.sign({ sub: String(userId) }, secret(), { expiresIn: "7d" });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    maxAge: MAX_AGE_MS,
    path: "/",
  });
}

export function clearSession(res) {
  res.clearCookie(COOKIE, { path: "/" });
}

/** Express middleware: requires a valid session and sets req.userId. */
export function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE];
  if (!token) return res.status(401).json({ error: "Please log in." });
  try {
    const payload = jwt.verify(token, secret());
    req.userId = Number(payload.sub);
    next();
  } catch {
    clearSession(res);
    res.status(401).json({ error: "Your session expired. Please log in again." });
  }
}

/** Very small in-memory rate limiter (per IP + key) for login/register. */
export function rateLimit({ windowMs, max }) {
  const hits = new Map();
  return (req, res, next) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const entry = hits.get(key);
    if (!entry || now > entry.reset) {
      hits.set(key, { count: 1, reset: now + windowMs });
      return next();
    }
    entry.count++;
    if (entry.count > max) {
      const wait = Math.ceil((entry.reset - now) / 60000);
      return res.status(429).json({ error: `Too many attempts. Try again in ${wait} minute(s).` });
    }
    next();
  };
}
