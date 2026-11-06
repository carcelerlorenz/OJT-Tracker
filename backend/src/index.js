import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes.js";
import profileRoutes from "./routes/profile.routes.js";
import logsRoutes, { buildSummary } from "./routes/logs.routes.js";
import { requireAuth } from "./lib/auth.js";

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// Basic security headers
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "same-origin");
  next();
});

// Writes must come from our own frontend (simple CSRF guard on top of SameSite cookies)
app.use("/api", (req, res, next) => {
  if (["POST", "PUT", "DELETE"].includes(req.method) && req.get("X-Requested-With") !== "ojt-tracker") {
    return res.status(403).json({ error: "Request blocked." });
  }
  next();
});

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/logs", logsRoutes);
app.get("/api/summary", requireAuth, async (req, res) => res.json(await buildSummary(req.userId)));

app.use("/api", (req, res) => res.status(404).json({ error: "Not found." }));

// Last-resort error handler: log the details, send a plain message
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong. Please try again." });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, () => console.log(`OJT Tracker API on http://localhost:${port}`));
