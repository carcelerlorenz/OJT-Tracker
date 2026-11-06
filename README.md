# OJT Hours Tracker

Track your On-the-Job Training hours, see how close you are to your required hours (e.g. 480), and print a monthly **Daily Time Record (DTR)** for your supervisor to sign.

**Stack:** Node.js · Express · MySQL · React · Vite

## Features

- **Clock in / clock out** with a live timer; the lunch break is subtracted automatically for shifts of 5+ hours
- **Dashboard:** progress ring, hours left, estimated finish date (counts only your work days), this week's hours, days worked and average per day
- **Time logs:** add a past day you forgot, edit or delete entries; overlapping entries and future times are rejected
- **DTR:** printable monthly record (Print / Save as PDF) with student and supervisor signature lines
- **CSV export** of your logs per month
- **Settings:** school, course, company, supervisor, required hours, hours per day, default break and work days
- Light and dark mode, works on phones

## Security

- Passwords hashed with bcrypt; login is rate limited
- Session token (JWT) in an `httpOnly`, `SameSite=Lax` cookie
- Every write must carry the app's own request header (CSRF guard)
- All queries are parameterized and scoped to the logged-in user
- CSV export escapes spreadsheet formulas

## Run locally

Requirements: Node.js 18+ and MySQL 8.

```bash
# 1. Backend
cd backend
cp .env.example .env        # then set DB_PASSWORD and JWT_SECRET
npm install
npm run db:setup            # creates the ojt_tracker database and tables
npm run dev                 # API on http://localhost:4000

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                 # app on http://localhost:5180
```

Run the unit tests with `npm test` in `backend/`.

## How hours are counted

`hours = (time out − time in) − break`, never below zero. All times are Philippine time (UTC+8).
The finish date assumes you work your set **hours per day** on each of your **work days**, starting today (or tomorrow if you already logged hours today).

## API

| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` · `/logout` | Start / end a session |
| GET | `/api/auth/me` | Current user |
| GET · PUT | `/api/profile` | OJT details and schedule |
| GET | `/api/summary` | Totals, progress, week chart, estimated finish |
| GET | `/api/logs?month=YYYY-MM` | Logs for a month |
| GET | `/api/logs/open` | The current clock-in, if any |
| POST | `/api/logs/clock-in` · `/clock-out` | Clock in / out |
| POST · PUT · DELETE | `/api/logs` · `/api/logs/:id` | Add / edit / delete a log |
| GET | `/api/logs/export.csv?month=YYYY-MM` | CSV export |
