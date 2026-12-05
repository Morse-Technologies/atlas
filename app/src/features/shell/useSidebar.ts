"use client";
import { useCallback, useSyncExternalStore } from "react";

const readNav = () => { try { return localStorage.getItem("atlas-nav") === "expanded"; } catch { return false; } };
const subscribeNav = (changed: () => void) => { window.addEventListener("atlas-nav", changed); return () => window.removeEventListener("atlas-nav", changed); };

function saveNav(expanded: boolean) {
  try {
    localStorage.setItem("atlas-nav", expanded ? "expanded" : "collapsed");
  } catch {
    // storage can be blocked: the sidebar then stays collapsed
  }
  window.dispatchEvent(new Event("atlas-nav"));
}

/** Sidebar state, remembered per browser. */
export function useSidebar() {
  const expanded = useSyncExternalStore(subscribeNav, readNav, () => false);
  const toggle = useCallback(() => saveNav(!readNav()), []);
  return { expanded, toggle };
}
