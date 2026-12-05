"use client";
import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { useLayoutEffect, useRef, type RefObject } from "react";

import { reduced } from "@/lib/motion";

gsap.registerPlugin(Flip);
export { Flip };


const REVEAL_SECONDS = 0.7;
const GROW_SECONDS = 0.9;

/** Uncovers a block from the top down, as one piece. The motion is spent on the part inside the window. */
export function uncover(block: Element) {
  const { top, height } = block.getBoundingClientRect();
  const below = Math.max(0, height - Math.max(0, window.innerHeight - top));
  return gsap.fromTo(block, { clipPath: `inset(0px 0px ${height}px 0px)` },
    { clipPath: `inset(0px 0px ${below}px 0px)`, duration: REVEAL_SECONDS, ease: "power2.inOut", clearProps: "clipPath", overwrite: "auto" });
}

/** Replays `uncover` when `of` changes, once `ready` says the new content is there. The first content is left to the screen's entrance. */
export function useReveal(ref: RefObject<HTMLElement | null>, of: string, ready: boolean) {
  const shown = useRef(of);
  useLayoutEffect(() => {
    if (!ready || shown.current === of) return;
    shown.current = of;
    if (!ref.current || reduced()) return;
    const tween = uncover(ref.current);
    return () => { tween.progress(1).kill(); };
  }, [ref, of, ready]);
}

/** Bars grow from their baseline, all together. `axis` y grows upward, x grows rightward. */
export function useGrow(ref: RefObject<HTMLElement | null>, bars: { selector: string; axis: "x" | "y" }) {
  const { selector, axis } = bars;
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || reduced()) return;
    const ctx = gsap.context(() => {
      gsap.from(root.querySelectorAll(selector), {
        [axis === "y" ? "scaleY" : "scaleX"]: 0, transformOrigin: axis === "y" ? "50% 100%" : "0% 50%",
        duration: GROW_SECONDS, ease: "power3.out", clearProps: "transform",
      });
    }, root);
    return () => ctx.revert();
  }, [ref, selector, axis]);
}

/** Scale pop when a number goes up (a new alert on the badge). */
export function usePopOnIncrease(el: RefObject<HTMLElement | null>, value: number | undefined) {
  const prev = useRef(value);
  useLayoutEffect(() => {
    const node = el.current;
    if (node && value !== undefined && prev.current !== undefined && value > prev.current && !reduced()) {
      gsap.fromTo(node, { scale: 0.6 }, { scale: 1, duration: 0.5, ease: "back.out(3)" });
    }
    prev.current = value;
  }, [el, value]);
}
