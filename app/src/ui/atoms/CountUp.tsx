"use client";
import { CountUp as RnCountUp } from "ravennight/src/components/atoms/CountUp";
import type { ReactNode } from "react";

const LOCALE = "en-GB";

/** The Ravens Night counter in the surrounding type; anything that is not a figure is shown as it comes. */
export function CountUp({ value, className }: { value: ReactNode; className?: string }) {
  if (typeof value !== "number" && typeof value !== "string") return <>{value}</>;
  return <RnCountUp value={value} locale={LOCALE} look="inherit" className={className} />;
}
