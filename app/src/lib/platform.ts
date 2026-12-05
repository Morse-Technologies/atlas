"use client";
import { useSyncExternalStore } from "react";

const never = () => () => {};
/** False on the server and during the first client pass, which must draw the same thing; true right after. */
export const useHydrated = () => useSyncExternalStore(never, () => true, () => false);

const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
/** The command key for this machine: ⌘ on a Mac, Ctrl everywhere else (most office desktops are Windows). */
export const useMod = () => useSyncExternalStore(() => () => {}, () => (isMac() ? "⌘" : "Ctrl"), () => "⌘");
