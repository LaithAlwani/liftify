// Central place for the cross-link to the app and headline pricing. The marketing
// site has no backend — every CTA hands the user to the app's sign-up page.
// Defaults to production; override with NEXT_PUBLIC_APP_URL in dev to point the
// CTAs at your local app (e.g. http://app.localhost:3001).
export const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL ?? "https://app.liftify.ca";

// The marketing site's own canonical origin (used for SEO/sitemap/OG).
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.liftify.ca";

// Public contact address shown in the legal pages.
export const CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "support@liftify.ca";
export const SIGN_UP_URL = `${APP_URL}/sign-up`;
export const SIGN_IN_URL = `${APP_URL}/sign-in`;

// Liftify is 100% free.

// Root-relative so they work from any page (e.g. /privacy): navigate home, then
// scroll to the section.
export const NAV_LINKS = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "Features", href: "/#features" },
  { label: "Questions", href: "/#faq" },
] as const;
