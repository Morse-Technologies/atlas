"use client";
import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { Button } from "@/ui/atoms";
import { MAX_ZOOM, MIN_ZOOM, stepZoom } from "./zoom";

type PagingProps = { page: number; pages: number; onPage: (page: number) => void };
type ZoomProps = { zoom: number; onZoom: (zoom: number) => void };

export function PdfToolbar({ citedPage, zoom, onZoom, ...paging }: PagingProps & ZoomProps & { citedPage?: number }) {
  return (
    <div className="flex h-12 flex-none items-center justify-between gap-3 border-b border-rule px-4">
      <Paging {...paging} />
      <div className="flex items-center gap-2">
        {citedPage !== undefined && citedPage !== paging.page && (
          <Button size="sm" variant="outline" onClick={() => paging.onPage(citedPage)}>Back to the cited page</Button>
        )}
        <Zoom zoom={zoom} onZoom={onZoom} />
      </div>
    </div>
  );
}

function Paging({ page, pages, onPage }: PagingProps) {
  return (
    <div className="flex items-center gap-1">
      <Button size="icon" variant="ghost" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft /></Button>
      <span className="min-w-24 text-center text-body num" aria-live="polite">Page {page} of {pages || "…"}</span>
      <Button size="icon" variant="ghost" aria-label="Next page" disabled={!pages || page >= pages} onClick={() => onPage(page + 1)}><ChevronRight /></Button>
    </div>
  );
}

function Zoom({ zoom, onZoom }: ZoomProps) {
  return (
    <>
      <Button size="icon" variant="ghost" aria-label="Zoom out" disabled={zoom <= MIN_ZOOM} onClick={() => onZoom(stepZoom(zoom, -1))}><Minus /></Button>
      <span className="w-12 text-center text-small text-muted num">{Math.round(zoom * 100)} %</span>
      <Button size="icon" variant="ghost" aria-label="Zoom in" disabled={zoom >= MAX_ZOOM} onClick={() => onZoom(stepZoom(zoom, 1))}><Plus /></Button>
    </>
  );
}
