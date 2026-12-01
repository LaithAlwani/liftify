import { GoogleLogo } from "@phosphor-icons/react";
import { getSupabase } from "@/lib/supabase/client";

/**
 * Sends the browser to Google. Google returns to /auth/callback, which finishes
 * the sign-in (new Google users get an account automatically) and opens the app.
 * Returns an error message if the redirect couldn't start.
 */
export async function startGoogleSignIn(): Promise<string | null> {
  const { error } = await getSupabase().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/auth/callback` },
  });
  return error ? error.message : null;
}

export function GoogleButton({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-border bg-card text-sm font-medium transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-50"
    >
      <GoogleLogo weight="bold" className="size-5" />
      {label}
    </button>
  );
}
