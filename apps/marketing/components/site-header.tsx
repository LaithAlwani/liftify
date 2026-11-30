import Link from "next/link";
import { NAV_LINKS, SIGN_IN_URL, SIGN_UP_URL } from "@/lib/site";
import { buttonClass } from "@/components/ui/button";

const headerStyles =
  "sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-md";
const navLinkStyles =
  "text-[15px] font-medium text-muted-foreground transition-colors hover:text-foreground";

export function SiteHeader() {
  return (
    <header className={headerStyles}>
      <div className="container-page flex h-16 items-center justify-between gap-6">
        <Link href="/" className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.png" alt="" className="size-9 object-contain" />
          <span className="font-display text-2xl font-bold">Liftify</span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className={navLinkStyles}>
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-5">
          <a href={SIGN_IN_URL} className={`hidden sm:block ${navLinkStyles}`}>
            Sign in
          </a>
          <a href={SIGN_UP_URL} className={buttonClass("primary", "md")}>
            Start free
          </a>
        </div>
      </div>
    </header>
  );
}
