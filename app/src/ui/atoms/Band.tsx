import { Band as RnBand } from "ravennight/src/components/atoms/Band";
import { CiteMark as RnCiteMark } from "ravennight/src/components/atoms/CiteMark";
import type { ReactNode } from "react";
import type { BandKind } from "@/lib/api/types";
import { cn } from "@/lib/cn";

/**
 * The signature mark: a pipe-marking band. Its colour names the kind of source (a fixed four-colour code),
 * its arrow points back to where the evidence comes from.
 */
export const bandBg: Record<BandKind, string> = {
  procedure: "bg-band-procedure",
  manual: "bg-band-manual",
  norm: "bg-band-norm",
  erp: "bg-band-erp",
};
export const bandLabel: Record<BandKind, string> = {
  procedure: "Procedures",
  manual: "Manuals and records",
  norm: "Norms",
  erp: "ERP",
};

type BandProps = {
  kind: BandKind | "muted";
  children: ReactNode;
  size?: "xs" | "md" | "lg";
  arrow?: boolean;
  /** "back" points to the evidence's origin; "forward" shows flow into the index. */
  dir?: "back" | "forward";
  active?: boolean;
  className?: string;
};

const bandVar = (kind: BandKind | "muted") => (kind === "muted" ? "var(--active)" : `var(--band-${kind})`);

export function Band({ kind, children, size = "md", arrow = true, dir = "back", active, className }: BandProps) {
  return (
    <RnBand color={bandVar(kind)} size={size} arrow={arrow ? dir : "none"} active={active}
      className={cn(kind === "muted" && "text-muted", className)}>
      {children}
    </RnBand>
  );
}

/** Inline citation marker [n] in the band colour of its source. */
export function CiteMark({ n, kind, active }: { n: number; kind: BandKind; active?: boolean }) {
  return <RnCiteMark n={n} color={bandVar(kind)} active={active} />;
}

/** A small swatch used in legends and tables. */
export function BandSwatch({ kind, className }: { kind: BandKind; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-2.5 flex-none rounded-[2px]", bandBg[kind], className)} />;
}
