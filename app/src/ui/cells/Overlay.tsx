"use client";
import { useEffect, useRef } from "react";
import { ModalDialog, type ModalProps } from "ravennight/src/components/molecules/Modal";

export { ActionMenu as Menu } from "ravennight/src/components/molecules/ActionMenu";

const WINDOW_WIDTH = { sm: "max-w-[480px]", md: "max-w-[640px]", lg: "max-w-[1100px]" };

/** The one window of the app: centred, a header over a scrolling body. The back gesture or button closes it instead of leaving the page. */
export function Modal({ size = "sm", ...props }: Omit<ModalProps, "className"> & { size?: keyof typeof WINDOW_WIDTH }) {
  usePredictiveBack(props.open, () => props.onOpenChange(false));
  return <ModalDialog {...props} className={WINDOW_WIDTH[size]} />;
}

/** While an overlay is open, one history entry belongs to it: Back closes the overlay, not the page. */
function usePredictiveBack(open: boolean, close: () => void) {
  const closeRef = useRef(close);
  useEffect(() => { closeRef.current = close; });
  useEffect(() => {
    if (!open) return;
    // Keep the router's own state so a Back to this entry is a no-op for Next.js.
    history.pushState({ ...history.state, atlasOverlay: true }, "");
    const onPop = () => closeRef.current();
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      if (history.state?.atlasOverlay) leaveOverlayEntry();
    };
  }, [open]);
}

/** Closing our own entry is not a Back gesture: an overlay that opens in the same moment (one window handing over to the next) must not close with it. */
function leaveOverlayEntry() {
  window.addEventListener("popstate", (e) => e.stopImmediatePropagation(), { once: true, capture: true });
  history.back();
}
