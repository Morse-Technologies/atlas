"use client";
import { useRef, useState, type RefObject } from "react";
import { Page } from "react-pdf";
import { Skeleton } from "@/ui/atoms";
import { CitedMark, type Highlight } from "./CitedMark";

const A4_WIDTH_PTS = 595;
const PLACEHOLDER_PX = 48;

type Props = { page: number; width: number; textLayer: boolean; highlight?: Highlight; pane: RefObject<HTMLDivElement | null> };

/** Scrolls only the page pane so the cited passage sits a third of the way down. */
function bringIntoView(pane: HTMLElement | null, mark: HTMLElement | null) {
  if (!pane || !mark) return;
  const top = mark.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop - pane.clientHeight / 3;
  pane.scrollTo({ top: Math.max(top, 0), behavior: "smooth" });
}

/** One page of the document, with the cited passage when it is on it. */
export function MarkedPage({ page, width, textLayer, highlight, pane }: Props) {
  const [pageWidthPts, setPageWidthPts] = useState(A4_WIDTH_PTS); // until the page says its own
  const [sharp, setSharp] = useState("");
  const mark = useRef<HTMLDivElement>(null);
  const render = `${page}-${width}`;
  const cited = highlight?.page === page ? highlight : undefined;
  return (
    <div className="relative mx-auto w-fit shadow-[0_1px_3px_rgb(0_0_0/0.08)]">
      <BlurPlaceholder page={page} width={width} hidden={sharp === render} />
      <Page
        key={render} pageNumber={page} width={width} renderAnnotationLayer={false} renderTextLayer={textLayer}
        onLoadSuccess={({ originalWidth }) => setPageWidthPts(originalWidth)}
        onRenderSuccess={() => { setSharp(render); bringIntoView(pane.current, mark.current); }}
        loading={<Skeleton className="aspect-[1/1.414]" />}
      />
      {cited && <CitedMark ref={mark} highlight={cited} scale={width / pageWidthPts} />}
    </div>
  );
}

/** Blur-up placeholder: a tiny render of the same page, scaled and blurred until the sharp one lands. */
function BlurPlaceholder({ page, width, hidden }: { page: number; width: number; hidden: boolean }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 z-10 overflow-hidden bg-surface transition-opacity duration-[var(--dur-3)] ease-out ${hidden ? "opacity-0" : "opacity-100"}`}>
      <div className="origin-top-left blur-md" style={{ transform: `scale(${width / PLACEHOLDER_PX})` }}>
        <Page pageNumber={page} width={PLACEHOLDER_PX} renderTextLayer={false} renderAnnotationLayer={false} loading={null} />
      </div>
    </div>
  );
}
