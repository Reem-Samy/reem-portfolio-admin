# REEM Portfolio Admin

Content management dashboard for [reem-samy.com](https://reem-samy.com). It is a standalone React and TypeScript app that reads and writes the portfolio's existing Supabase database.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Fill `.env.local` with the Supabase project URL and publishable key. Sign in with an administrator account that exists in `admin_profiles`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 5180 |
| `npm run check` | Lint, type check and production build |
| `npm run build` | Production build in `dist/` |

## Security

Only the publishable key is used in the browser. Every read and write is authorised by Row Level Security in the database. Never add a service role key to this project.
