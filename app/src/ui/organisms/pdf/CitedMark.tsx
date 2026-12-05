"use client";
import type { RefObject } from "react";
import type { BandKind } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { bandBg } from "@/ui/atoms";

export type Highlight = { page: number; x: number; y: number; w: number; h: number; label: string; band?: BandKind };

/** The cited passage, marked in the accent. Points are PDF units, top-left origin. */
export function CitedMark({ ref, highlight, scale }: { ref: RefObject<HTMLDivElement | null>; highlight: Highlight; scale: number }) {
  return (
    <div
      ref={ref}
      role="note"
      aria-label={highlight.label}
      className="pointer-events-none absolute rounded-[3px] bg-accent/12 ring-2 ring-accent animate-band-in"
      style={{ left: highlight.x * scale, top: highlight.y * scale, width: highlight.w * scale, height: highlight.h * scale }}
    >
      <span className={cn("absolute right-0 bottom-full mb-1 hidden rounded-[3px] sm:block px-1.5 py-0.5 text-small font-bold whitespace-nowrap text-white", bandBg[highlight.band ?? "procedure"])}>
        {highlight.label}
      </span>
    </div>
  );
}
