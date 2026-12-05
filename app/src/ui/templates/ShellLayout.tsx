"use client";
import { AppFrame, TopStrip } from "ravennight/src/components/templates/AppFrame";
import type { ReactNode } from "react";
import { Motion } from "@/ui/atoms/Motion";

/** The Ravens Night app frame: rail and working area; on a phone the dock takes over from the rail. */
export function ShellLayout({ rail, topbar, children, bottomBar }: {
  rail: ReactNode; topbar: ReactNode; children: ReactNode; bottomBar?: ReactNode;
}) {
  return (
    <>
      <AppFrame rail={rail} topbar={topbar} dock={bottomBar}>{children}</AppFrame>
      <Motion />
    </>
  );
}

/** The top bar: scope on the left, the page's own tools on the right. */
export function TopBar({ scope, children }: { scope: ReactNode; children?: ReactNode }) {
  // level with the top of the rail, which starts at the frame's edge
  return <TopStrip className="md:mt-0" start={scope} end={children} />;
}

/** Standard page canvas inside the sheet: one gutter, one left edge. */
export function Canvas({ children, className = "" }: { children: ReactNode; className?: string }) {
  // filled only before it starts: a finished animation must not leave a stacking context over the screen
  return <div className={`animate-enter [animation-fill-mode:backwards] mx-auto w-full max-w-[1280px] px-4 pt-6 pb-[16dvh] md:px-8 md:pt-7 ${className}`}>{children}</div>;
}

/** List and detail side by side; on narrow screens the detail stacks under (or the screen pushes it in a sheet). */
export function SplitLayout({ list, detail, listWidth = "md:w-[300px] lg:w-[384px]" }: { list: ReactNode; detail: ReactNode; listWidth?: string }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <div className={`flex min-h-0 flex-col border-border bg-ground md:flex-none md:border-r ${listWidth}`}>{list}</div>
      <div className="min-h-0 min-w-0 flex-1">{detail}</div>
    </div>
  );
}
