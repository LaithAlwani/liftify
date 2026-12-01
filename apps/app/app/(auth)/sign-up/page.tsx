"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthField } from "@/components/auth/auth-field";
import { GoogleButton, startGoogleSignIn } from "@/components/auth/google-button";
import { Turnstile, isCaptchaEnabled } from "@/components/auth/turnstile";
import { buttonClass } from "@/components/ui/button";
import { getSupabase } from "@/lib/supabase/client";

// Sign-up is two steps: collect details, then verify the emailed 6-digit code.
// A code (not a link) on purpose: links open in the browser, not the installed
// PWA, so the session would land in the wrong place.
type Step = "details" | "verify";

// proxy.ts already sends signed-in users away from this page to "/".
export default function SignUpPage() {
  const router = useRouter();

  const [step, setStep] = useState<Step>("details");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaAttempt, setCaptchaAttempt] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isWaitingForCaptcha = isCaptchaEnabled && !captchaToken;

  function openApp() {
    router.replace("/");
    router.refresh();
  }

  async function handleCreateAccount(event: FormEvent) {
    event.preventDefault();
    if (submitting || isWaitingForCaptcha) return;
    setSubmitting(true);
    setErrorMessage("");
    const { data, error } = await getSupabase().auth.signUp({
      email,
      password,
      options: {
        captchaToken: captchaToken || undefined,
        // Read back as the display name (lib/data.ts → users.me).
        data: { first_name: firstName.trim(), last_name: lastName.trim() },
      },
    });
    setSubmitting(false);
    if (error) {
      setErrorMessage(error.message);
      // Captcha tokens are single-use; get a fresh one for the next try.
      setCaptchaToken("");
      setCaptchaAttempt((attempt) => attempt + 1);
      return;
    }
    // Email confirmation turned off in Supabase → already signed in.
    if (data.session) return openApp();
    setStep("verify");
  }

  async function handleVerifyEmail(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorMessage("");
    const { error } = await getSupabase().auth.verifyOtp({
      email,
      token: code.trim(),
      type: "email",
    });
    setSubmitting(false);
    if (error) {
      setErrorMessage("That code didn't verify your email. Check it and try again.");
      return;
    }
    openApp();
  }

  async function handleGoogleSignUp() {
    setErrorMessage("");
    const error = await startGoogleSignIn();
    if (error) setErrorMessage(error);
  }

  if (step === "verify") {
    return (
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold tracking-tight">
          Check your email
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          We sent a code to {email}. Enter it below to finish.
        </p>

        <form onSubmit={handleVerifyEmail} className="mt-6 flex flex-col gap-4">
          <AuthField
            label="Verification code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />

          {errorMessage ? (
            <p className="text-sm text-red-500">{errorMessage}</p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className={buttonClass("primary", "lg", "w-full")}
          >
            {submitting ? "Verifying…" : "Verify email"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-semibold tracking-tight">
        Create your account
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Start tracking your lifts in seconds.
      </p>

      <div className="mt-6 flex flex-col gap-4">
        <GoogleButton
          label="Sign up with Google"
          onClick={handleGoogleSignUp}
          disabled={submitting}
        />

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          or
          <span className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={handleCreateAccount} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <AuthField
              label="First name"
              name="firstName"
              autoComplete="given-name"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
            <AuthField
              label="Last name"
              name="lastName"
              autoComplete="family-name"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </div>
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
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <Turnstile key={captchaAttempt} onToken={setCaptchaToken} />

          {errorMessage ? (
            <p className="text-sm text-red-500">{errorMessage}</p>
          ) : null}

          <button
            type="submit"
            disabled={submitting || isWaitingForCaptcha}
            className={buttonClass("primary", "lg", "w-full")}
          >
            {submitting ? "Creating account…" : "Create account"}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/sign-in"
          className="font-medium text-accent-strong hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
