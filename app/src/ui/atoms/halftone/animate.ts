// Draws the mark and keeps it moving only while somebody can see it.
import { reduced } from "@/lib/motion";
import type { prepareScene } from "./scene";

const MAX_PIXEL_RATIO = 1.5;
const CELL_PX = 13;
const FRAME_MS = 33; // capped at 30 fps
const START_SECONDS = 20; // where in its cycle the mark starts

type Scene = NonNullable<ReturnType<typeof prepareScene>>;

function painter(canvas: HTMLCanvasElement, { gl, uniform }: Scene) {
  const draw = (now: number) => {
    gl.uniform1f(uniform("t"), now / 1000 + START_SECONDS);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const resize = () => {
    const ratio = Math.min(devicePixelRatio || 1, MAX_PIXEL_RATIO);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniform("res"), canvas.width, canvas.height);
    gl.uniform1f(uniform("cell"), CELL_PX * ratio);
    draw(performance.now());
  };
  return { draw, resize };
}

/** A frame loop that runs only while allowed: not under reduced motion, hidden or off-screen. */
function frameLoop(draw: (now: number) => void) {
  const still = reduced();
  let frame = 0;
  let last = 0;
  let onScreen = true;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (now - last < FRAME_MS) return;
    last = now;
    draw(now);
  };
  const start = () => { if (!still && onScreen && !document.hidden && !frame) frame = requestAnimationFrame(tick); };
  const stop = () => { cancelAnimationFrame(frame); frame = 0; };
  const see = (visible: boolean) => { onScreen = visible; if (visible) start(); else stop(); };
  return { start, stop, see };
}

function watch(canvas: HTMLCanvasElement, loop: ReturnType<typeof frameLoop>, resize: () => void) {
  const size = new ResizeObserver(resize);
  const sight = new IntersectionObserver(([entry]) => loop.see(entry.isIntersecting));
  const onVisibility = () => (document.hidden ? loop.stop() : loop.start());
  // Lost context (GPU reset, too many contexts): hide the canvas so the static dots show, never the browser's sad face.
  const onLost = (e: Event) => { e.preventDefault(); loop.stop(); canvas.dataset.live = "false"; };
  size.observe(canvas);
  sight.observe(canvas);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("webglcontextlost", onLost);
  return () => { size.disconnect(); sight.disconnect(); document.removeEventListener("visibilitychange", onVisibility); canvas.removeEventListener("webglcontextlost", onLost); };
}

/** Starts the animation and answers how to end it. */
export function animate(canvas: HTMLCanvasElement, scene: Scene) {
  const { draw, resize } = painter(canvas, scene);
  const loop = frameLoop(draw);
  resize();
  const unwatch = watch(canvas, loop, resize);
  canvas.dataset.live = "true";
  loop.start();
  return () => { loop.stop(); unwatch(); };
}
