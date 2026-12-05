"use client";
import { Tooltip as RnTooltip, type TooltipSide } from "ravennight/src/components/atoms/Tooltip";
import type { ReactElement, ReactNode } from "react";

/** Supplementary label for icon-only controls. The trigger must still carry its own accessible name. */
export function Tooltip({ label, children, side = "top" }: { label: ReactNode; children: ReactElement; side?: TooltipSide }) {
  return <RnTooltip asChild header={null} body={label} side={side}>{children}</RnTooltip>;
}
