# Xtreme Forge Coach Platform

One **Next.js** project: the coach dashboard (React pages in `app/`) and the API (`app/api/**`)
run together, with a single `.env`. It uses the **same MySQL database** as the Extreme Forge app.
Coaches are not app users: they have their own login in the `Coach` table and sign in with their
own secret (`COACH_JWT_SECRET`).

```
app/            pages (login, home, athletes, message, settings) and API routes (app/api)
components/     dashboard UI pieces
lib/            server code (db, auth, mail, push, S3) and the browser api client
scripts/        setup-db, create-coach
public/         logo and login photo
schema.sql      the Coach and CoachAthlete tables
```

## Run

```bash
npm install
cp .env.example .env        # fill in the values (one file for everything)
npm run setup-db            # creates Coach, CoachAthlete (idempotent)
npm run dev                 # http://localhost:3000  (dashboard + API)
```

Production: `npm run build` then `npm start`.

Coaches are normally created by the super admin in the admin panel. From the command line:
`npm run create-coach -- coach@example.com "Password" "Coach Name"`

## .env

`DATABASE_URL`, `COACH_JWT_SECRET`, `PORT`, `SMTP_*` (welcome emails), `AWS_*` (profile photos),
`FIREBASE_SERVICE_ACCOUNT_JSON` (push notifications). The dashboard calls the API on the same
origin (`/api/...`), so there is no API URL or CORS setting.

## What a coach can do

- **Home:** total athletes, joined, pending, active today.
- **Athletes:** cards, search, add athlete (email + password required, profile optional), and a detail page
  with tabs: Overview, Workouts, Exercises, Challenges, Diet, CBT.
- **Message:** one message as a push notification to the selected athletes (or one athlete from their page).
- **Settings:** profile and photo. The invite code is in the top bar (copy only).

Athletes join a coach with the invite code in the mobile app (`/my-coach/join` in the main app API,
which reads the same `Coach` / `CoachAthlete` tables).

## API (`/api`)

`POST /auth/login`, then with `Authorization: Bearer <token>`:
`GET|PUT /coach/profile`, `PUT /coach/profile/photo`, `GET|POST /coach/athletes`,
`GET|DELETE /coach/athletes/:id`, `GET /coach/athletes/:id/activity`, `POST /coach/notify`.
A coach can only see their own athletes.
