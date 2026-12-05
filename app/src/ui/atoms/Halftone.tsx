"use client";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { animate } from "./halftone/animate";
import { prepareScene } from "./halftone/scene";

/* The Atlas mark as a halftone: dots on a printed-drawing grid are sized by the logo, which ripples and drifts, with a light pass sweeping across it.
   One canvas, one fragment shader, palette read from the tokens. Still under reduced motion,
   paused when hidden or off-screen, capped at 30 fps. Without WebGL the CSS dot pattern below shows. */
export function Halftone({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const scene = canvas && prepareScene(canvas);
    return canvas && scene ? animate(canvas, scene) : undefined;
  }, []);
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden bg-ground", className)}>
      <StaticDots />
      <canvas ref={ref} className="absolute inset-0 size-full opacity-0 data-[live=false]:hidden data-[live=true]:animate-[halftone-in_600ms_var(--ease-out)_120ms_forwards]" />
    </div>
  );
}

/** Fallback and first paint: a static dot grid, hidden once the shader is drawing. */
function StaticDots() {
  return (
    <svg className="absolute inset-0 size-full opacity-50" aria-hidden>
      <defs><pattern id="ht-dots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="6.5" cy="6.5" r="1.5" fill="var(--atlas-accent)" /></pattern></defs>
      <rect width="100%" height="100%" fill="url(#ht-dots)" />
    </svg>
  );
}
