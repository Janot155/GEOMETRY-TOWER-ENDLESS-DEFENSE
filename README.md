# Geometry Tower — Endless Defense

A responsive endless tower-defense browser game made with React, TypeScript, Vite and Canvas 2D.

## Run locally

Requires Node.js 20+.

```bash
npm install
npm run dev
```

Choose **PLAY OFFLINE DEMO** to start immediately. Guest progress is saved in this browser's local storage.

## Deploy to Vercel

Framework: Vite  
Build command: `npm run build`  
Output directory: `dist`  
Install command: `npm install`

## Cloud accounts and saving

1. Create a Supabase project.
2. Run `supabase/migrations/202612040002_profiles.sql` in the Supabase SQL Editor.
3. Add these environment variables to Vercel for Production, Preview and Development:
   - `VITE_SUPABASE_URL`: Supabase project URL
   - `VITE_SUPABASE_ANON_KEY`: public anon/publishable key
4. Redeploy after adding the variables.
5. In Supabase Authentication URL Configuration, set the production site URL and redirect URL to your Vercel domain.

Never put the Supabase service-role key into frontend variables. This app's offline mode works without Supabase; email registration and cloud profiles require these credentials.

## Gameplay

Enemies attack the central tower in endless waves. The tower automatically targets hostiles. Spend coins on temporary upgrades during a run. Every cleared tenth wave awards permanent diamonds for six research upgrades. Boss shapes appear every tenth wave.
