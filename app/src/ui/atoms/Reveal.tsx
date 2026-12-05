"use client";
import { useRef, type ReactNode } from "react";
import { useReveal } from "@/lib/gsapIn";

/** A block that is uncovered from the top down, as one piece, whenever `of` changes: how a filtered view arrives. */
export function Reveal({ of, ready = true, className, children }: {
  /** What the block currently shows; a new value replays the motion. */
  of: string;
  /** False while the previous content is still on screen: the motion waits for the new one. */
  ready?: boolean;
  className?: string; children: ReactNode;
}) {
  const block = useRef<HTMLDivElement>(null);
  useReveal(block, of, ready);
  return <div ref={block} data-reveal className={className}>{children}</div>;
}
