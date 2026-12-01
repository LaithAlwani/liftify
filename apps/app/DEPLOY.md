# Deploying Liftify

One monorepo (GitHub `fitness-tracker`), two Vercel projects, one Supabase project.
The two Vercel projects import the **same repo** and differ only by **Root Directory**.

```
liftify.com       -> marketing Vercel project  (Root Directory = apps/marketing)
app.liftify.com   -> app Vercel project        (Root Directory = apps/app)
Supabase          -> Postgres + Auth for the app
```

## 1. Supabase project

1. Create a project at supabase.com.
2. **SQL Editor** → paste and run each file in `apps/app/supabase/migrations/`
   **in order** (`0001_…`, then `0002_…`, …).
3. Seed the exercise library (needs `.env.local`, see `.env.example`):
   `npm run seed:exercises` (from the repo root). Safe to re-run.
4. **Authentication → URL Configuration**
   - Site URL: `https://app.liftify.com`
   - Redirect URLs: `https://app.liftify.com/auth/callback`,
     `http://localhost:3001/auth/callback`, and for previews
     `https://*-<your-vercel-team>.vercel.app/auth/callback`
5. **Authentication → Email Templates → Confirm signup**: the app asks for a
   6-digit code (links open in the browser, not the installed PWA). Make the
   template show the code, e.g. `<p>Your Liftify code: <strong>{{ .Token }}</strong></p>`.
6. **Authentication → Sign In / Providers → Google**: enable, paste the Google
   Client ID + Secret (see "Google sign-in" below).
7. **Authentication → Attack Protection → Captcha**: enable, provider
   **Turnstile**, paste the Turnstile **secret key**.
8. Recommended: **Authentication → Emails → SMTP** with your own sender (the
   built-in one is heavily rate-limited), and enable leaked-password protection.

## 2. Google sign-in

Google Cloud Console → APIs & Services:

1. **OAuth consent screen**: app name Liftify, support email, authorized domain
   `liftify.com` and `supabase.co`. Publish it (otherwise only test users can sign in).
2. **Credentials → Create OAuth client ID → Web application**
   - Authorized JavaScript origins: `https://app.liftify.com`, `http://localhost:3001`
   - Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
     (copy it from the Supabase Google provider page)
3. Paste the Client ID + Secret into Supabase (step 1.6).

## 3. Cloudflare Turnstile

Cloudflare dashboard → Turnstile → Add widget, hostnames `app.liftify.com` and
`localhost`. Site key → Vercel `NEXT_PUBLIC_TURNSTILE_SITE_KEY`; secret key → Supabase (step 1.7).
Leave both off locally if you don't want the captcha in dev.

## 4. App on Vercel → app.liftify.com

Same project as before (Root Directory `apps/app`). **Remove** the old
`NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`
and any `CONVEX_DEPLOY_KEY`, and restore the default build command if it was
overridden to `npx convex deploy …`. Then add:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…` |
| `SUPABASE_SECRET_KEY` | `sb_secret_…` (server only, mark Sensitive) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Turnstile site key |
| `NEXT_PUBLIC_APP_URL` | `https://app.liftify.com` |

Redeploy after changing env vars (the `NEXT_PUBLIC_*` ones are baked in at build time).

## 5. Marketing on Vercel → liftify.com

No change. `NEXT_PUBLIC_APP_URL = https://app.liftify.com`; its CTAs link to the
app's `/sign-up` and `/sign-in`.

## Notes

- Security lives in Postgres: RLS policies + CHECK constraints in the migration.
  `npm test -w apps/app` runs the migration in PGlite and checks them.
- Schema changes: add a new `supabase/migrations/000N_*.sql` and run it in the
  SQL Editor (or adopt the Supabase CLI's `supabase db push`).
