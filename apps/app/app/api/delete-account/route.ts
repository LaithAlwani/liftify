import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";

// Permanently deletes the signed-in user. Every table references auth.users with
// `on delete cascade`, so their workouts, templates, body entries and profile go
// with it. Deleting an auth user needs the secret key, so it happens here on the
// server, never in the browser.
export async function POST() {
  const supabase = await getServerSupabase();
  // getUser() asks Supabase to verify the session, not just trust the cookie.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    return NextResponse.json({ error: "Could not delete account" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
