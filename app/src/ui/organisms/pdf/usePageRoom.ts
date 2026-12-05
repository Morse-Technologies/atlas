"use client";
import { useEffect, useState, type RefObject } from "react";

const NARROW_BELOW_PX = 480;
const MAX_PAGE_PX = 900;
const PHONE_PAGE_PX = 760;

/** The width a page gets in the pane. Narrow means a phone: the page keeps a readable width and is panned. */
export function usePageRoom(pane: RefObject<HTMLDivElement | null>) {
  const [room, setRoom] = useState({ width: 0, narrow: false });
  useEffect(() => {
    const el = pane.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const free = entry.contentRect.width; // already without the pane's own padding
      const narrow = free < NARROW_BELOW_PX;
      // shortcut: on phones the page stays 760px wide (readable text, pan sideways); add pinch-to-zoom if people ask for fit-to-width.
      setRoom({ narrow, width: narrow ? PHONE_PAGE_PX : Math.min(free, MAX_PAGE_PX) });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [pane]);
  return room;
}
