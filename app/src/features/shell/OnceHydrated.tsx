"use client";
import type { ReactNode } from "react";
import { useHydrated } from "@/lib/platform";
import { LoadingRows } from "@/ui/cells";
import { Canvas } from "@/ui/templates/ShellLayout";

/** For a screen that reads what the shell already holds (role, license, alerts, saved layout). The shell may have read it
 *  before the screen hydrates, so neither the server nor the first client pass draws the screen. Wrap it inside its page:
 *  a gate in the layout would drop the page segment from Next's instant-navigation check. */
export function OnceHydrated({ children }: { children: ReactNode }) {
  return useHydrated() ? children : <Canvas><LoadingRows rows={4} pitch="h-24" /></Canvas>;
}
