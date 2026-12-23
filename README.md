# Meditation (Ya Ecosystem)

A private SvelteKit meditation app tailored for Ya, self-hosted on OVHcloud VPS alongside Ya's Health Dashboard (`ya.johnsornjeeb.com`) and Hermes Ya (Telegram).

## Tech Stack

- **Framework:** SvelteKit (`@sveltejs/adapter-node`)
- **Styling:** TailwindCSS (`Mitr` + `Anuphan` Thai typography)
- **Database:** PostgreSQL + Drizzle ORM
- **Auth:** Simple single-password login shared with Ya Dashboard (`YA_PASSWORD_HASH`, 1-year HttpOnly JWT cookie) + 1-tap HMAC SSO (`/api/auth/sso`)
- **Storage:** Local disk uploads (`UPLOAD_DIR`, served via `/uploads/[bucket]/[file]`)
- **Integrations:** Internal localhost-only API (`/api/hermes/meditation`, blocked externally in Nginx) for Hermes Ya Telegram logging/reminders and Ya Health Dashboard live sync.

## Local Development

```bash
cp .env.example .env
npm install
npm run dev
```

## Production Build

```bash
npm run build
NODE_ENV=production node build
```

See `.env.example` for required environment variables (`DATABASE_URL`, `JWT_SECRET`, `YA_PASSWORD_HASH`, `UPLOAD_DIR`, `HERMES_API_KEY`, `MEDITATION_SSO_SECRET`, `TZ=Asia/Bangkok`).
