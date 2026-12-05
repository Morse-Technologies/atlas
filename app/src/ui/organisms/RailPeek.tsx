"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { useHydrated } from "@/lib/platform";
import { inRect, onTheWay, type Pt } from "@/lib/safeTriangle";

const PEEK_OPEN_DELAY_MS = 220; // long enough to ignore a pointer passing by
const TRAVEL_PATIENCE_MS = 350; // how long a pointer heading for the panel may take
const EDGE_SLACK_PX = 2;
const PANEL_LEFT_PX = 64;
const SCREEN_MARGIN_PX = 8;
const PANEL_RAISE_PX = 10;

type PeekRefs = { trigger: RefObject<HTMLAnchorElement | null>; panel: RefObject<HTMLDivElement | null>; leftAt: RefObject<Pt | null> };

/** A hover preview beside a rail item, held open along the safe triangle while the pointer travels to it. */
export function usePeek(enabled: boolean) {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const trigger = useRef<HTMLAnchorElement | null>(null);
  const panel = useRef<HTMLDivElement | null>(null);
  const leftAt = useRef<Pt | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const close = useCallback(() => { clearTimeout(timer.current); setOpen(false); leftAt.current = null; }, []);
  const bind = useCallback((el: HTMLAnchorElement | null) => {
    trigger.current = el;
    if (!el) return;
    el.onpointerenter = (e) => {
      if (!enabled || e.pointerType === "touch") return;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => { setAnchor(el.getBoundingClientRect()); setOpen(true); }, PEEK_OPEN_DELAY_MS);
    };
    el.onpointerleave = (e) => { clearTimeout(timer.current); leftAt.current = { x: e.clientX, y: e.clientY }; };
  }, [enabled]);
  useCloseWhenPointerLeaves({ open, close }, { trigger, panel, leftAt });
  return { open: open && enabled, anchor, bind, panel, close };
}

/** Where a pointer is, relative to the item and its panel; null while they are not drawn. */
function whereIs(point: Pt, { trigger, panel, leftAt }: PeekRefs) {
  const item = trigger.current?.getBoundingClientRect();
  const box = panel.current?.getBoundingClientRect();
  if (!item || !box) return null;
  if (inRect(point, box, EDGE_SLACK_PX) || inRect(point, item, EDGE_SLACK_PX)) return "over";
  return leftAt.current && onTheWay(point, leftAt.current, box) ? "approaching" : "away";
}

function useCloseWhenPointerLeaves({ open, close }: { open: boolean; close: () => void }, { trigger, panel, leftAt }: PeekRefs) {
  useEffect(() => {
    if (!open) return;
    let stall: ReturnType<typeof setTimeout> | undefined;
    const onMove = (e: PointerEvent) => {
      const place = whereIs({ x: e.clientX, y: e.clientY }, { trigger, panel, leftAt });
      if (!place) return;
      clearTimeout(stall);
      if (place === "over") leftAt.current = null;
      else if (place === "approaching") stall = setTimeout(close, TRAVEL_PATIENCE_MS);
      else close();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("pointermove", onMove);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointermove", onMove); document.removeEventListener("keydown", onKey); clearTimeout(stall); };
  }, [open, close, trigger, panel, leftAt]);
}

type PanelProps = Pick<ReturnType<typeof usePeek>, "open" | "anchor" | "panel" | "close"> & { children: ReactNode };

export function PeekPanel({ open, anchor, panel, close, children }: PanelProps) {
  const hydrated = useHydrated();
  if (!anchor || !hydrated) return null;
  return createPortal(
    <div
      ref={panel}
      data-open={open}
      inert={!open}
      onClick={close}
      className={cn(
        "rn-surface-menu fixed z-50 w-[300px] origin-left rounded-card p-3 shadow-[var(--shadow-float)]",
        "pointer-events-none -translate-x-1 scale-[0.97] opacity-0 transition-[opacity,transform,scale] duration-[var(--dur-2)] ease-out",
        "data-[open=true]:pointer-events-auto data-[open=true]:translate-x-0 data-[open=true]:scale-100 data-[open=true]:opacity-100",
      )}
      style={{ left: PANEL_LEFT_PX, top: Math.max(SCREEN_MARGIN_PX, anchor.top - PANEL_RAISE_PX) }}
    >
      {children}
    </div>,
    document.body,
  );
}
