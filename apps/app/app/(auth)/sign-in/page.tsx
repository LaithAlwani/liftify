"use client";

import { type FormEvent, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthField } from "@/components/auth/auth-field";
import { GoogleButton, startGoogleSignIn } from "@/components/auth/google-button";
import { Turnstile, isCaptchaEnabled } from "@/components/auth/turnstile";
import { buttonClass } from "@/components/ui/button";
import { getSupabase } from "@/lib/supabase/client";

const subscribeToNothing = () => () => {};

// proxy.ts already sends signed-in users away from this page to "/".
export default function SignInPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaAttempt, setCaptchaAttempt] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // /auth/callback sends people back here with ?error=… when Google sign-in fails.
  const didGoogleSignInFail = useSyncExternalStore(
    subscribeToNothing,
    () => new URLSearchParams(window.location.search).has("error"),
    () => false,
  );
  const visibleError =
    errorMessage || (didGoogleSignInFail ? "Google sign-in didn't finish. Please try again." : "");

  const isWaitingForCaptcha = isCaptchaEnabled && !captchaToken;

  async function handleEmailSignIn(event: FormEvent) {
    event.preventDefault();
    if (submitting || isWaitingForCaptcha) return;
    setSubmitting(true);
    setErrorMessage("");
    const { error } = await getSupabase().auth.signInWithPassword({
      email,
      password,
      options: { captchaToken: captchaToken || undefined },
    });
    if (error) {
      setErrorMessage(error.message);
      // Captcha tokens are single-use; get a fresh one for the next try.
      setCaptchaToken("");
      setCaptchaAttempt((attempt) => attempt + 1);
      setSubmitting(false);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  async function handleGoogleSignIn() {
    setErrorMessage("");
    const error = await startGoogleSignIn();
    if (error) setErrorMessage(error);
  }

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Sign in to keep logging your lifts.
      </p>

      <div className="mt-6 flex flex-col gap-4">
        <GoogleButton
          label="Continue with Google"
          onClick={handleGoogleSignIn}
          disabled={submitting}
        />

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          or
          <span className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={handleEmailSignIn} className="flex flex-col gap-4">
          <AuthField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <AuthField
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <Turnstile key={captchaAttempt} onToken={setCaptchaToken} />

          {visibleError ? (
            <p className="text-sm text-red-500">{visibleError}</p>
          ) : null}

          <button
            type="submit"
            disabled={submitting || isWaitingForCaptcha}
            className={buttonClass("primary", "lg", "w-full")}
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New here?{" "}
        <Link
          href="/sign-up"
          className="font-medium text-accent-strong hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
