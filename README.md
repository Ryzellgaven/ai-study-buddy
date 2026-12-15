# AI Study Buddy

A Next.js 16, TypeScript, Tailwind CSS, Supabase, Gemini, and Groq educational platform.

## Features

- PDF, DOCX, PPTX, and TXT extraction
- Server-side chunked document analysis
- Gemini primary AI provider with optional Groq fallback
- Summaries, quizzes, flashcards, AI chat, study reviewer, planner, and progress
- Supabase authentication and PostgreSQL Row Level Security
- Desktop sidebar and mobile bottom navigation
- Dark mode and responsive loading/error states

## Local setup

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env.local`.
3. Create a Supabase project.
4. Run `supabase/migration.sql` in the Supabase SQL editor.
5. Add the public Supabase URL and anon key.
6. Add `SUPABASE_SERVICE_ROLE_KEY` and at least one AI key as server-only variables.
7. Run `npm install`.
8. Run `npm run dev`.

## Administrator seed

Set `ADMIN_USERNAME=BSITADMIN`, `ADMIN_INITIAL_PASSWORD`, `AUTH_SECRET`, and the server Supabase variables. Deploy, then send a one-time request:

```bash
curl -X POST https://YOUR-DOMAIN/api/admin/seed -H "x-admin-seed-token: YOUR_AUTH_SECRET"
```

Supabase Auth handles password hashing. The password is never returned or committed. The seeded account must change it on first login. Ordinary student registration cannot create administrator roles.

## AI provider configuration

- `GEMINI_API_KEY` is primary.
- `GROQ_API_KEY` is the optional fallback.
- AI calls occur only on server routes.
- Quota, provider, timeout, and malformed-response failures are shown as errors rather than fabricated success responses.

## Vercel deployment

1. Push the project to GitHub.
2. Import it into Vercel.
3. Add all required environment variables.
4. Keep `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `ADMIN_INITIAL_PASSWORD`, and `AUTH_SECRET` server-only.
5. Deploy and test authentication and `/api/process`.

External account authorization and production deployment require access to the owner's GitHub, Supabase, Vercel, and AI accounts.

## Android APK

The Android app opens the deployed website inside a native WebView, so the hosted website must contain the production environment variables and be available over HTTPS.

Build an APK locally after the website is deployed:

```bash
set CAPACITOR_SERVER_URL=https://YOUR-DOMAIN
npm run android:add
npm run android:apk
```

The debug APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`.

Publishing a GitHub release runs `.github/workflows/android-apk.yml` and attaches the APK to that release. The workflow can also be started manually from GitHub Actions.
