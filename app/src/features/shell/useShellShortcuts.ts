"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { JUMPS } from "./navigation";

const G_CHORD_MS = 900; // time to press the second key of a "G then letter" jump
const TYPING_TARGETS = "input, textarea, select, [contenteditable=true]";

type Shortcuts = { onPalette: () => void; onToggleNav: () => void; canOpen: (href: string) => boolean };

const hasCommandKey = (e: KeyboardEvent) => e.metaKey || e.ctrlKey;
const isTyping = (target: EventTarget | null) => target instanceof Element && !!target.closest(TYPING_TARGETS);

/** "G" then a letter jumps to a screen. */
function useJumpChord(canOpen: (href: string) => boolean) {
  const router = useRouter();
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  return useCallback((e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    if (!pending.current) {
      if (key === "g") pending.current = setTimeout(() => { pending.current = null; }, G_CHORD_MS);
      return;
    }
    clearTimeout(pending.current);
    pending.current = null;
    const to = JUMPS[key];
    if (to && canOpen(to)) { e.preventDefault(); router.push(to); }
  }, [canOpen, router]);
}

/** ⌘K palette, ⌘\ sidebar, and "G then a letter" jumps (ignored while typing). */
export function useShellShortcuts({ onPalette, onToggleNav, canOpen }: Shortcuts) {
  const jump = useJumpChord(canOpen);
  useEffect(() => {
    const commands: Record<string, () => void> = { k: onPalette, "\\": onToggleNav };
    const onKey = (e: KeyboardEvent) => {
      const command = hasCommandKey(e) ? commands[e.key.toLowerCase()] : undefined;
      if (command) { e.preventDefault(); command(); return; }
      if (hasCommandKey(e) || e.altKey || isTyping(e.target)) return;
      jump(e);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onPalette, onToggleNav, jump]);
}
