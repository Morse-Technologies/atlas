"use client";
import { useCallback, useRef, useState, type FocusEvent, type PointerEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { useHydrated } from "@/lib/platform";

type Tip = { label: string; visible: boolean };
type Point = { x: number; y: number };

const FROM_POINTER: Point = { x: 14, y: -38 };
const FOCUS_GAP_PX = 10;
const HALF_TIP_PX = 14;

const tipTarget = (target: EventTarget) => (target instanceof Element ? target.closest<HTMLElement>("[data-tip]") : null);

/** Moves the tooltip: the first appearance jumps into place, after that it glides. */
function useTipPlacement(ref: RefObject<HTMLDivElement | null>) {
  const shown = useRef(false);
  const place = useCallback(({ x, y }: Point) => {
    const el = ref.current;
    if (!el) return;
    el.style.transitionProperty = shown.current ? "transform, opacity, scale" : "opacity, scale";
    el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
    shown.current = true;
  }, [ref]);
  const forget = useCallback(() => { shown.current = false; }, []);
  return { place, forget };
}

/** One shared tooltip that follows the cursor and glides between items (collapsed rail only). */
export function useCursorTip(enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<Tip>({ label: "", visible: false });
  const { place, forget } = useTipPlacement(ref);
  const show = useCallback((label: string, at: Point) => {
    setTip((t) => (t.label === label && t.visible ? t : { label, visible: true }));
    place(at);
  }, [place]);
  const hide = useCallback(() => { forget(); setTip((t) => ({ ...t, visible: false })); }, [forget]);
  const onPointerMove = useCallback((e: PointerEvent) => {
    if (!enabled || e.pointerType === "touch") return;
    const label = tipTarget(e.target)?.dataset.tip;
    if (label === undefined) return hide();
    show(label, { x: e.clientX + FROM_POINTER.x, y: e.clientY + FROM_POINTER.y });
  }, [enabled, hide, show]);
  const onFocus = useFocusTip(enabled, show);
  const node = <TipPortal ref={ref} visible={enabled && tip.visible} label={tip.label} />;
  return { node, handlers: { onPointerMove, onPointerLeave: hide, onFocus, onBlur: hide } };
}

/** Keyboard focus has no cursor: the tooltip sits beside the focused item. */
function useFocusTip(enabled: boolean, show: (label: string, at: Point) => void) {
  return useCallback((e: FocusEvent) => {
    const item = enabled ? tipTarget(e.target) : null;
    if (!item?.matches(":focus-visible")) return;
    const box = item.getBoundingClientRect();
    show(item.dataset.tip ?? "", { x: box.right + FOCUS_GAP_PX, y: box.top + box.height / 2 - HALF_TIP_PX });
  }, [enabled, show]);
}

function TipPortal({ ref, visible, label }: { ref: RefObject<HTMLDivElement | null>; visible: boolean; label: string }) {
  if (!useHydrated()) return null;
  return createPortal(
    <div
      ref={ref}
      aria-hidden
      data-visible={visible}
      className={cn(
        "pointer-events-none fixed top-0 left-0 z-50 rounded-[6px] bg-primary px-2.5 py-1 text-small font-medium whitespace-nowrap text-on-primary shadow-[var(--shadow-float)]",
        "origin-bottom-left scale-[0.96] opacity-0 duration-[140ms] ease-out data-[visible=true]:scale-100 data-[visible=true]:opacity-100",
      )}
    >
      <span key={label} className="block animate-token-in">{label}</span>
    </div>,
    document.body,
  );
}
