"use client";
import { ConfirmHoldButton, type ConfirmHoldButtonProps } from "ravennight/src/components/atoms/ConfirmHoldButton";
import { cn } from "@/lib/cn";
import { buttonClasses, RN_STYLES, rnSize, type Look } from "./Button";

type HoldButtonProps = Omit<ConfirmHoldButtonProps, "style" | "size" | "iconOnly" | "rounded"> & Look;

/* Graphite paints the library's success tone grey: "done" stays green. */
const DONE_GREEN = "data-[phase=done]:!bg-[var(--pill-positive-bg)] data-[phase=done]:!text-[var(--pill-positive-ink)]";

/** The red hold, for what cannot be undone. */
export const dangerHold = "bg-negative text-white hover:bg-negative/90 [--hold-fill:rgb(255_255_255/0.24)]";

/** For actions that change documents: the Ravens Night press-and-hold button in Atlas variants. */
export function HoldButton({ className, variant = "secondary", size, "aria-label": ariaLabel, ...props }: HoldButtonProps) {
  return (
    // a text button is named by what it shows, so the hint and the result are read too
    <ConfirmHoldButton {...props} aria-label={size === "icon" ? ariaLabel : undefined} style={RN_STYLES[variant]} size={rnSize(size)} iconOnly={size === "icon"}
      className={buttonClasses(cn(DONE_GREEN, className))} />
  );
}
