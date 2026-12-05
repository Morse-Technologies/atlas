"use client";
import { useCallback, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { reduced } from "@/lib/motion";

export type Theme = "light" | "dark";
type Point = { clientX: number; clientY: number };

const REVEAL = { duration: 560, easing: "cubic-bezier(0.77, 0, 0.175, 1)", pseudoElement: "::view-transition-new(root)" };
const readTheme = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
const serverTheme = (): Theme => "light";

const subscribeTheme = (changed: () => void) => {
  const system = matchMedia("(prefers-color-scheme: dark)");
  window.addEventListener("atlas-theme", changed);
  system.addEventListener("change", changed);
  return () => { window.removeEventListener("atlas-theme", changed); system.removeEventListener("change", changed); };
};

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("atlas-theme", theme);
  } catch {
    // storage can be blocked: the choice then lasts for this visit
  }
  window.dispatchEvent(new Event("atlas-theme"));
}

/** The new theme is revealed as a circle growing from the click (View Transitions), like Skiper 26. */
function revealFrom(point: Point | undefined, apply: () => void) {
  const x = point?.clientX ?? innerWidth / 2;
  const y = point?.clientY ?? innerHeight / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const transition = document.startViewTransition(() => flushSync(apply));
  void transition.ready.then(() => {
    document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] }, REVEAL);
  });
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, serverTheme);
  const toggle = useCallback((point?: Point) => {
    const next: Theme = readTheme() === "dark" ? "light" : "dark";
    const apply = () => applyTheme(next);
    if (!document.startViewTransition || reduced()) return apply();
    revealFrom(point, apply);
  }, []);
  return { theme, toggle };
}
