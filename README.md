# Geometry Tower — Endless Defense

A complete browser tower-survival game built with React, TypeScript, Vite, Canvas 2D and optional Supabase authentication/cloud saves.

## Features implemented

- Playable endless defense loop with an auto-targeting tower, moving geometric enemies, projectiles, collision/damage, health, particles, screen shake and boss waves every 10 waves.
- Seven enemy classes: triangle, square, circle, pentagon, hexagon, diamond and boss.
- Coins from kills and wave-clear bonuses.
- 12 temporary in-run upgrades that change actual tower stats.
- 13 permanent upgrades purchased with diamonds.
- Seven cosmetic tower skins; equipped skins change the live tower renderer.
- Game-over summary, best wave, kills, earned coins, run duration and retry.
- Achievements, player statistics, settings and generated sound effects.
- Responsive desktop/mobile UI.
- Local demo save mode for immediate play without backend credentials.
- Supabase email/password auth, password reset, profile reads, server-side reward/upgrade/skin RPCs and RLS migration.
- Vercel SPA routing configuration.

## Run locally

Requirements: Node.js 20+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Choose **Play offline demo** to play immediately. Offline demo progress is saved in this browser's local storage and does not sync to another device.

## Enable real email/password accounts and cloud saves

1. Create a Supabase project.
2. In Supabase SQL Editor, run `supabase/migrations/202612040001_initial.sql`.
3. In Supabase Authentication settings, configure the site URL and redirect URLs for localhost and your production domain.
4. Copy `.env.example` to `.env.local` and fill in the project's URL and public anon/publishable key:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
```

5. Restart the Vite dev server. The sign-up, login and password-reset form will now be enabled.

The app only uses the public anon key in the browser. Never put a Supabase service-role key in `VITE_` variables or client code.

### Database security

The SQL migration enables Row Level Security and grants users read access only to their own profile, run history and claimed milestones. The browser has no direct profile update permission. Currency awards, permanent purchases and skin purchases go through `SECURITY DEFINER` Postgres functions that check `auth.uid()` and update the caller's row under a transaction/row lock.

**Anti-cheat limitation:** the current gameplay simulation runs in the browser, so a determined user can tamper with client-reported run stats. The database prevents unauthenticated access, cross-account updates, duplicate run IDs and repeated lifetime milestone claims, but it is not a fully server-authoritative game simulation. A strict competitive leaderboard would require server-side simulation or signed server-verified events.

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. Import that repository in Vercel (Framework Preset: Vite).
3. Set the same `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` environment variables in Vercel.
4. Deploy. `vercel.json` sends browser routes to `index.html`.

Build command: `npm run build`  
Output directory: `dist`

## Economy notes

A wave milestone can be claimed once per run after that wave is cleared: wave 10 awards 1 diamond, wave 20 awards 2, wave 30 awards 3, and wave 100 awards 15. The database records each (player, run, milestone) combination to prevent duplicate claims from the same run. Temporary coin upgrades reset on death; diamonds and permanent upgrades do not.
