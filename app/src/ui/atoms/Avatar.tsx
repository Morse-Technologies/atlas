"use client";
import { Avatar as RnAvatar } from "ravennight/src/components/atoms/Avatar";
import { Skeleton as RnSkeleton } from "ravennight/src/components/atoms/Skeleton";
import { Spinner as RnSpinner } from "ravennight/src/components/atoms/Spinner";
import { cn } from "@/lib/cn";

/** A person's initials: identity, never a colour that could read as data. `hue` is accepted and ignored. */
export function Avatar({ name, size = 24, className }: { name: string; hue?: number; size?: 20 | 24 | 32; className?: string }) {
  return (
    <span aria-hidden className="contents">
      <RnAvatar name={name} size={size === 32 ? "sm" : "xs"} className={cn("flex-none", size === 20 && "size-5", className)} />
    </span>
  );
}

/** The Atlas mark, using the exact geometry of design/public/atlas-icon.svg. Outer A in ink (follows the theme), inner A in the brand teal. */
export const MARK_PATHS = ["M1047 2341.261 L1934.555 2341.261 M1761.975 1818.337 L2088.043 2808.033 L2808.023 2808.033 L1872.84 288.168 L1152.661 288.168 L215.797 2808.033 L936.02 2808.033 L1226.624 1818.337 M1761.975 1818.337 L1226.624 1818.337 M1226.624 1818.337 L1497.822 1018.157 L1761.975 1818.337", "M1227.97 2212.553 L1759.241 2212.553 M1655.938 1871.71 L1851.115 2451.087 L2282.079 2520.087 L1722.299 874.342 L1291.216 874.342 L730.43 2520.087 L1161.539 2451.087 L1335.489 1871.71 M1655.938 1871.71 L1335.489 1871.71 M1335.489 1871.71 L1497.821 1350.15 L1655.938 1871.71"];

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 3024 3000" aria-hidden className={cn("size-7", className)}>
      <path fill="currentColor" d={MARK_PATHS[0]} />
      <path fill="var(--atlas-accent)" d={MARK_PATHS[1]} />
    </svg>
  );
}

export function Skeleton({ className }: { className?: string }) {
  // Empty width and height: the library sizes its block inline, Atlas sizes it with classes.
  return <RnSkeleton width="" height="" className={cn("block bg-active", className)} />;
}

export function Spinner({ className }: { className?: string }) {
  // Hidden from assistive tech so a busy button keeps its own name.
  return (
    <span aria-hidden className="contents">
      <RnSpinner size="sm" className={cn("text-muted", className)} />
    </span>
  );
}
