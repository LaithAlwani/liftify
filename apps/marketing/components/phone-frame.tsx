import Image from "next/image";
import type { AppScreen } from "@/lib/screens";

// Screenshots are 390×844 (iPhone 14/15 logical size).
const SCREEN_ASPECT = "390 / 844";

const frameStyles =
  "relative rounded-[2.75rem] border border-border-strong bg-[#05080f] p-[9px] shadow-[0_40px_80px_-30px_rgb(2_6_23/0.9)]";
const screenStyles = "relative overflow-hidden rounded-[2.2rem] bg-background";
const islandStyles =
  "absolute left-1/2 top-[18px] z-10 h-[22px] w-[30%] -translate-x-1/2 rounded-full bg-[#05080f]";

// A CSS phone around a real app screenshot.
export function PhoneFrame({
  screen,
  priority = false,
  className = "",
  sizes = "(min-width: 1024px) 300px, 70vw",
}: {
  screen: AppScreen;
  priority?: boolean;
  className?: string;
  sizes?: string;
}) {
  return (
    <div className={`${frameStyles} ${className}`}>
      <div className={screenStyles} style={{ aspectRatio: SCREEN_ASPECT }}>
        <span aria-hidden className={islandStyles} />
        <Image
          src={screen.src}
          alt={screen.alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover object-top"
        />
      </div>
    </div>
  );
}
