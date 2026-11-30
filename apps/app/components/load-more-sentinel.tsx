"use client";

import { useEffect, useRef, type RefObject } from "react";

// Start loading the next page a little before the user hits the bottom.
const PRELOAD_DISTANCE = "400px";

// An invisible marker placed after a list. When it scrolls into view it asks
// for more items, so long lists load page by page as you scroll.
export function LoadMoreSentinel({
  onLoadMore,
  loadedCount,
  scrollContainerRef,
}: {
  onLoadMore: () => void;
  // Changes after each page loads. Re-observing then re-checks the marker, so a
  // short page that still leaves it on screen keeps loading.
  loadedCount: number;
  // The element that scrolls (e.g. a drawer). Leave out to use the page itself.
  scrollContainerRef?: RefObject<HTMLElement | null>;
}) {
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const isNearBottom = entries.some((entry) => entry.isIntersecting);
        if (isNearBottom) onLoadMore();
      },
      { root: scrollContainerRef?.current ?? null, rootMargin: PRELOAD_DISTANCE },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [onLoadMore, loadedCount, scrollContainerRef]);

  return <div ref={sentinelRef} aria-hidden="true" className="h-px" />;
}
