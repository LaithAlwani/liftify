import { createBrowserClient } from "@supabase/ssr";

// Browser Supabase client. Created lazily (not at import) so `next build` and
// server rendering of client components never need the env vars.
// createBrowserClient returns the same singleton on every call in the browser.
export function getSupabase() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
