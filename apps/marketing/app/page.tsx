import { SiteHeader } from "@/components/site-header";
import { Hero } from "@/components/hero";
import { HowItWorks } from "@/components/how-it-works";
import { Features } from "@/components/features";
import { Faq } from "@/components/faq";
import { CTA } from "@/components/cta";
import { SiteFooter } from "@/components/site-footer";
import { SITE_URL, APP_URL } from "@/lib/site";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Liftify",
  applicationCategory: "HealthApplication",
  operatingSystem: "Web, iOS, Android",
  url: SITE_URL,
  installUrl: APP_URL,
  description:
    "A free, beginner-friendly home workout app with form guides, gentle exercise swaps and simple progress tracking.",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <HowItWorks />
        <Features />
        <Faq />
        <CTA />
      </main>
      <SiteFooter />
    </>
  );
}
