# Xtreme Forge Coach Platform

Standalone coach platform. Separate from the app API, but uses the **same MySQL database**
Coaches are NOT app users: they have their own login in the `Coach` table and sign in with a separate secret (`COACH_JWT_SECRET`)..

- `server/` Node + Express + mysql2 (port 4001)
- `web/` React + Vite coach dashboard (port 5173), using the app's theme colours

Coaches are created by the super admin in the admin panel (Coaches page): it generates
the coach's login and invite code. An athlete enters that code in the app to join the
coach's team; the coach then sees all their athletes and each athlete's progress.

## Run

```bash
npm run install:all
cd server && npm run setup-db        # creates Coach, CoachAthlete (idempotent)
cd .. && npm run dev                 # server :4000 + dashboard :5173
```

Open **http://localhost:5173** (4001 is only the API).

Coaches can also be made from the command line:
`cd server && npm run create-coach -- coach@example.com "Password" "Coach Name"`

`server/.env`: `DATABASE_URL`, `COACH_JWT_SECRET` (own secret), `PORT`, `CORS_ORIGIN`, `SMTP_*` (welcome emails), `AWS_*` (profile photos). `MAIL_DISABLED=1` builds emails without sending.
`web/.env`: `VITE_API_URL` (server URL).

## Athlete (mobile app) endpoints — in the MAIN app API (extreme-backend-v2), same base URL as the app

Normal app login token. Code: `src/my-coach` in the app API; it reads the same `Coach` / `CoachAthlete` tables.

| Method | Path | Purpose |
|---|---|---|
| POST | `/my-coach/join` `{ inviteCode }` | attach to a coach (one coach per athlete) |
| GET | `/my-coach` | coach info (`coach: null` when none) |
| DELETE | `/my-coach` | leave the coach |

## Coach endpoints (`POST /auth/login` first; role must be `coach`)

`GET|PUT /coach/profile` (name, bio, address), `POST /coach/profile/password`, `PUT /coach/profile/photo`,
`POST /coach/invite-code/regenerate`, `GET /coach/athletes?search=`, `POST /coach/athletes` (creates the athlete's app
account on the team and emails their login + the coach code), `GET|DELETE /coach/athletes/:id`.
A coach can only see their own athletes.
