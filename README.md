# Banana Ball Fleet Dashboard

Mobile-first logistics dashboard for Jesse Morgan (Banana Ball). Foundations: session PIN unlock (+ WebAuthn / Touch ID re-unlock), Postgres fleet data, section stubs, dispatcher todos, and ink notebooks for iPhone Duo.

## Run locally

```bash
npm install
env -u DATABASE_URL npm run dev
```

Open [http://localhost:3000](http://localhost:3000). With `DATABASE_URL` unset, the app uses in-memory **PGlite** and applies `migrations/` automatically.

**Session secrets (required):** set `SESSION_UNLOCK_PIN` and `SESSION_SECRET` in a gitignored `.env.local` for local PGlite/dev, and bind the same names as Cursor app secrets for publish. There are no in-code fallbacks.

## Sections

- **Dispatcher** — manual todos + auto items from vehicle compliance deadlines
- **Routes & weeks** — current / upcoming weeks, distances, schedule upload stub
- **Vehicles** — compliance deadlines + upload slots
- **Drivers** — profiles, DOT/license expiry + uploads
- **Invoicing** — expenses, configurable pay calendar (semi bi-monthly; box every other Wednesday)
- **Notes** — notebooks → pages → strokes; infinite scroll; finger ink on iPhone Duo

## Database

Declared via `cursor-app.json` `{ "database": "postgres" }` and `migrations/`. Production `DATABASE_URL` is set on publish. Local: PGlite.

```bash
# production-style migrate (no-op without DATABASE_URL)
npm run migrate
```

## Google Drive seam

File metadata lives in `file_assets`. Blobs stay local stubs until Drive OAuth secrets are bound (`GOOGLE_DRIVE_CLIENT_ID`, `GOOGLE_DRIVE_REFRESH_TOKEN`, etc.). Do not paste keys in chat.

## Publish

Private Cursor app later. Cursor gate = who can open it; in-app PIN = compliance session unlock. Identity helper: `cursor/identity.ts` (via `add-app-identity`).
