import type { NextConfig } from "next";

// Security headers for every response.
//
// The Content-Security-Policy allow-list is the full set of outside origins the
// app talks to. Add a new third-party here or the browser will block it.
//   - Supabase: database + auth API (https) and realtime (wss)
//   - Cloudflare Turnstile: bot check on the sign-in / sign-up forms
//   - jsDelivr: exercise images (Free Exercise DB)
//   - Google user content: profile photos from Google sign-in
const supabaseOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin
  : "https://*.supabase.co";
const supabaseSocket = supabaseOrigin.replace("https://", "wss://");
const turnstile = "https://challenges.cloudflare.com";
const isDev = process.env.NODE_ENV !== "production";

// ponytail: 'unsafe-inline' scripts because Next injects inline bootstrap
// scripts and the layout has a tiny font-size script. Moving to a per-request
// nonce would force every page to render dynamically; revisit if needed.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${isDev ? "'unsafe-eval'" : ""} ${turnstile}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://cdn.jsdelivr.net https://*.googleusercontent.com",
  "font-src 'self'",
  `connect-src 'self' ${supabaseOrigin} ${supabaseSocket}`,
  `frame-src ${turnstile}`,
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
