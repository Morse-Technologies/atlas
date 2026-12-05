"use client";
import { useRef, useState, type ReactNode } from "react";
import { Document as PdfDocument, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/TextLayer.css";
import { Skeleton } from "@/ui/atoms";
import type { Highlight } from "./pdf/CitedMark";
import { MarkedPage } from "./pdf/MarkedPage";
import { PdfToolbar } from "./pdf/PdfToolbar";
import { usePageRoom } from "./pdf/usePageRoom";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

export type { Highlight };

const MIN_RENDER_PX = 240;

/** A PDF page fitted to the column, with the cited passage marked. */
export default function PdfViewer({ src, initialPage = 1, highlight }: { src: string; initialPage?: number; highlight?: Highlight }) {
  const [pages, setPages] = useState(0);
  const [page, setPage] = useState(initialPage);
  const [zoom, setZoom] = useState(1);
  const pane = useRef<HTMLDivElement>(null);
  const { width, narrow } = usePageRoom(pane);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PdfToolbar page={page} pages={pages} onPage={setPage} zoom={zoom} onZoom={setZoom} citedPage={highlight?.page} />
      <div ref={pane} tabIndex={0} role="region" aria-label="Document pages" className="min-h-0 flex-1 overflow-auto bg-raised px-6 py-6">
        {width > 0 && (
          <PdfFile src={src} onPages={setPages}>
            {/* narrow: the page is panned, so no text layer (it would sit under the screen edge) */}
            <MarkedPage page={page} width={Math.max(width * zoom, MIN_RENDER_PX)} textLayer={!narrow} highlight={highlight} pane={pane} />
          </PdfFile>
        )}
      </div>
    </div>
  );
}

function PdfFile({ src, onPages, children }: { src: string; onPages: (pages: number) => void; children: ReactNode }) {
  return (
    <PdfDocument
      file={src}
      onLoadSuccess={({ numPages }) => onPages(numPages)}
      loading={<Skeleton className="mx-auto aspect-[1/1.414] w-full max-w-[900px]" />}
      error={<p className="text-body text-negative">This file couldn&apos;t be opened. The original is still in its source folder.</p>}
    >
      {children}
    </PdfDocument>
  );
}
