import type { Metadata } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { SITE_URL } from "@/lib/site";
import { MotionProvider } from "@/components/motion-provider";
import "./globals.css";

// Same type as the app: Barlow for friendly body text, Barlow Condensed for
// big titles and numbers.
const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const DESCRIPTION =
  "Liftify is a free, beginner-friendly workout app for home. Step-by-step form " +
  "guides, gentle swaps when a move doesn't feel right, and simple progress " +
  "tracking for dumbbells, bands and bodyweight.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Liftify — Simple home workouts for beginners",
    template: "%s · Liftify",
  },
  description: DESCRIPTION,
  applicationName: "Liftify",
  keywords: [
    "beginner workout app",
    "home workout app",
    "free workout tracker",
    "workouts for beginners",
    "dumbbell workouts at home",
    "resistance band workouts",
    "bodyweight exercises",
    "exercise form guide",
    "simple fitness tracker",
    "PWA fitness app",
  ],
  authors: [{ name: "Liftify" }],
  creator: "Liftify",
  publisher: "Liftify",
  category: "fitness",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "32x32" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-icon.png",
  },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Liftify",
    title: "Liftify — Simple home workouts for beginners",
    description: DESCRIPTION,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Liftify — Simple home workouts for beginners",
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${barlow.variable} ${barlowCondensed.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
