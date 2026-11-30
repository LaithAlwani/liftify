import Link from "next/link";

const footerLinkStyles = "transition-colors hover:text-foreground";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface-2">
      <div className="container-page flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.png" alt="" className="size-7 object-contain" />
          <span className="font-display text-xl font-bold">Liftify</span>
          <span className="ml-2 text-sm text-muted-foreground">
            Simple home workouts for beginners
          </span>
        </div>

        <nav className="flex items-center gap-6 text-sm text-muted-foreground">
          <Link href="/privacy" className={footerLinkStyles}>
            Privacy
          </Link>
          <Link href="/terms" className={footerLinkStyles}>
            Terms
          </Link>
          <span>© 2026 Liftify</span>
        </nav>
      </div>
    </footer>
  );
}
