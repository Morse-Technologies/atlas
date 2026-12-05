import type { ReactNode } from "react";
import { Dot as RnDot } from "ravennight/src/components/atoms/Dot";
import { Kbd as RnKbd } from "ravennight/src/components/atoms/Kbd";
import { Pill as RnPill } from "ravennight/src/components/atoms/Pill";
import { cn } from "@/lib/cn";

export type Tone = "neutral" | "positive" | "negative" | "warning" | "accent";

/* The library has a brand and a neutral pill; status colours carry meaning in Atlas and are layered on top. */
const statusTones: Record<Tone, string> = {
  neutral: "",
  accent: "",
  positive: "border-transparent bg-[var(--pill-positive-bg)] text-[var(--pill-positive-ink)]",
  negative: "border-transparent bg-[var(--pill-negative-bg)] text-[var(--pill-negative-ink)]",
  warning: "border-[var(--pill-warning-line)] bg-[var(--pill-warning-bg)] text-[var(--pill-warning-ink)]",
};

/** A status chip. Never squeezed. */
export function Pill({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <RnPill tone={tone === "accent" ? "brand" : "neutral"} className={cn("flex-none gap-1 whitespace-nowrap", statusTones[tone], className)}>
      {children}
    </RnPill>
  );
}

const dotTones = { neutral: "neutral", positive: "success", negative: "danger", warning: "warning", accent: "brand" } as const;

/* Graphite paints the library's success tone grey: a status dot must keep its colour. */
const dotColours: Record<Tone, string> = {
  neutral: "!bg-faint", accent: "!bg-accent", positive: "!bg-positive", negative: "!bg-negative", warning: "!bg-[var(--pill-warning-ink)]",
};

export function Dot({ tone = "neutral", className }: { tone?: Tone; className?: string }) {
  return <RnDot tone={dotTones[tone]} size="sm" className={cn("flex-none !border-transparent", dotColours[tone], className)} />;
}

export function Kbd({ children }: { children: ReactNode }) {
  return <RnKbd size="sm">{children}</RnKbd>;
}
