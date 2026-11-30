import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { Providers } from "./providers";
import { RegisterSW } from "@/components/register-sw";
import { AppleSplash } from "@/components/apple-splash";
import "./globals.css";

// Barlow is the friendly body face; Barlow Condensed is the display face for
// big numbers and titles. Geist Mono is kept only for timers / tabular numbers.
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

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001"),
  title: "Liftify — Simple home workouts",
  description: "A calm, beginner-friendly workout tracker for home: dumbbells, bands and bodyweight.",
  manifest: "/manifest.webmanifest",
  // Favicon + iOS icon come from the file conventions app/icon.png and
  // app/apple-icon.png (the emerald logo mark), so no manual icons map is needed.
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Liftify",
  },
};

export const viewport: Viewport = {
  // Match the app's nav bars (surface-2) so the mobile status/navigation bars
  // blend with the top header and bottom tab bar instead of showing white.
  themeColor: "#111a2e",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <ClerkProvider
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/"
      appearance={{
        variables: {
          colorPrimary: "#10b981",
          colorBackground: "#1e293b",
          colorText: "#f8fafc",
          colorInputBackground: "#0f172a",
          colorInputText: "#f8fafc",
          colorNeutral: "#f8fafc",
        },
      }}
    >
      <html
        lang="en"
        suppressHydrationWarning
        className={`${barlow.variable} ${barlowCondensed.variable} ${geistMono.variable} h-full antialiased`}
      >
        <body className="min-h-full flex flex-col">
          <AppleSplash />
          {/* Apply the saved text size before paint to avoid a flash. */}
          <script
            dangerouslySetInnerHTML={{
              __html:
                "(function(){try{var s=localStorage.getItem('liftify:font-size');var m={sm:'14px',base:'16px',lg:'18px'};if(s&&m[s]){document.documentElement.style.fontSize=m[s];}}catch(e){}})();",
            }}
          />
          <Providers>{children}</Providers>
          <RegisterSW />
        </body>
      </html>
    </ClerkProvider>
  );
}
