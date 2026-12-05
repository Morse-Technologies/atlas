"use client";
import { uncover } from "@/lib/gsapIn";
import { gsap } from "gsap";
import { ChevronRight, FileText, Folder as FolderIcon } from "lucide-react";
import Link from "next/link";
import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import type { BandKind, Document } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { filesWithin, folderTree, type Folder } from "@/lib/folderTree";
import { reduced } from "@/lib/motion";
import { bandLabel, BandSwatch } from "@/ui/atoms";
import { DocChip, DocStatusPill, EmptyState, isOverdue, revOf } from "@/ui/cells";

const NO_MATCH = "No documents match these filters. Clear the search or pick another kind.";
const nameOf = (d: Document) => (d.code ? d.title : d.path);

/* Bento: one card per kind of document ------------------------------------------------------------ */

export type KindSummary = { kind: BandKind; total: number; docs: Document[] };

/** Card footprints by rank (most documents first), for each number of kinds present. */
const LARGE = "md:col-span-2 md:row-span-2";
const WIDE = "md:col-span-2";
const SPANS: Record<number, string[]> = {
  1: ["md:col-span-4 md:row-span-2"],
  2: [LARGE, LARGE],
  3: [LARGE, WIDE, WIDE],
  4: [LARGE, WIDE, "", ""],
};
const PREVIEW_ROWS: Record<string, number> = { [LARGE]: 8, [WIDE]: 2, "": 2 };

function KindCard({ summary, span, onOpen }: { summary: KindSummary; span: string; onOpen: (kind: BandKind, from: DOMRect) => void }) {
  const { kind, total, docs } = summary;
  const overdue = docs.filter(isOverdue).length;
  const preview = docs.slice(0, PREVIEW_ROWS[span] ?? PREVIEW_ROWS[LARGE]);
  return (
    <button type="button" onClick={(e) => onOpen(kind, e.currentTarget.getBoundingClientRect())} aria-label={`Open ${bandLabel[kind]}, ${total} documents`}
      className={cn("rn-surface-container group flex min-h-[190px] cursor-pointer flex-col overflow-hidden rounded-card border border-border p-5 text-left transition-[border-color,transform] duration-[var(--dur-2)] ease-out hover:-translate-y-0.5 hover:border-control", span)}>
      <span className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-section font-semibold"><BandSwatch kind={kind} />{bandLabel[kind]}</span>
        <ChevronRight aria-hidden className="size-4 text-muted transition-transform duration-[var(--dur-2)] group-hover:translate-x-1" />
      </span>
      <span className="mt-2 flex items-baseline gap-3">
        <span className="text-kpi font-medium num">{total}</span>
        {overdue > 0 && <span className="text-small text-[var(--pill-negative-ink)] dark:text-negative">{overdue} past review</span>}
      </span>
      <PreviewRows docs={preview} />
    </button>
  );
}

function PreviewRows({ docs }: { docs: Document[] }) {
  return (
    <span className="mt-auto flex flex-col pt-3">
      {docs.map((d) => (
        <span key={d.id} className="flex items-center gap-2 border-t border-rule py-2.5 text-small">
          <span className="flex-none font-semibold num">{d.code || "File"}</span>
          <span className="truncate text-muted">{nameOf(d)}</span>
        </span>
      ))}
    </span>
  );
}

/** The kinds as a bento: the more documents a kind holds, the larger its card. */
export function KindBento({ summaries, onOpen }: { summaries: KindSummary[]; onOpen: (kind: BandKind, from: DOMRect) => void }) {
  const ranked = summaries.filter((s) => s.total > 0).sort((a, b) => b.total - a.total);
  if (!ranked.length) return <EmptyState>Nothing indexed that you can read yet.</EmptyState>;
  return (
    <div className="grid grid-cols-1 gap-4 md:auto-rows-[190px] md:grid-flow-row-dense md:grid-cols-4">
      {ranked.map((s, i) => <KindCard key={s.kind} summary={s} span={SPANS[ranked.length][i]} onOpen={onOpen} />)}
    </div>
  );
}

/** Opens its content out of the card that was pressed, growing from that rectangle. Without a card, a view switched to is
 *  uncovered from the top down; the first view is left to the screen's entrance. */
export function OpensFrom({ originRef, switched, children }: { originRef: RefObject<DOMRect | null>; switched: boolean; children: ReactNode }) {
  const section = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = section.current;
    const from = originRef.current;
    originRef.current = null;
    if (!element || reduced()) return;
    if (!from) {
      if (!switched) return;
      const reveal = uncover(element);
      return () => { reveal.progress(1).kill(); };
    }
    const to = element.getBoundingClientRect();
    const inset = [from.top - to.top, to.right - from.right, to.bottom - from.bottom, from.left - to.left].map((n) => `${Math.max(0, n)}px`).join(" ");
    const tween = gsap.fromTo(element, { clipPath: `inset(${inset} round 16px)`, opacity: 0.35 },
      { clipPath: "inset(0px 0px 0px 0px round 16px)", opacity: 1, duration: 0.75, ease: "power3.out", clearProps: "clipPath,opacity" });
    return () => { tween.progress(1).kill(); };
  }, [originRef, switched]);
  return <div ref={section}>{children}</div>;
}

/* Files: a tile per document ----------------------------------------------------------------------- */

export function DocumentFiles({ rows }: { rows: Document[] }) {
  if (!rows.length) return <EmptyState>{NO_MATCH}</EmptyState>;
  return (
    <ul aria-label="Documents" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {rows.map((d) => (
        <li key={d.id}>
          <Link href={`/documents/${d.id}`} className="rn-surface-container flex h-full flex-col gap-3 rounded-card border border-border p-4 transition-[border-color,transform] duration-[var(--dur-2)] ease-out hover:-translate-y-0.5 hover:border-control">
            <FileText aria-hidden className="size-7 text-muted" strokeWidth={1.4} />
            <DocChip doc={d} className="self-start" />
            <span className="line-clamp-2 text-body">{nameOf(d)}</span>
            <span className="mt-auto flex items-center justify-between gap-2">
              <span className="text-small text-muted num">rev.{revOf(d)}</span>
              <DocStatusPill status={d.status} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/* Tree: the folders the documents were read from --------------------------------------------------- */

function FolderBranch({ folder }: { folder: Folder<Document> }) {
  return (
    <ul className="flex flex-col">
      {folder.folders.map((f) => <li key={f.path}><FolderNode folder={f} /></li>)}
      {folder.files.map((d) => <li key={d.id}><FileLink doc={d} /></li>)}
    </ul>
  );
}

function FolderNode({ folder }: { folder: Folder<Document> }) {
  return (
    <details open>
      <summary className="flex cursor-pointer items-center gap-2 rounded-control py-1.5 pr-2 text-body font-medium hover:bg-raised [&::-webkit-details-marker]:hidden">
        <ChevronRight aria-hidden className="size-4 flex-none text-muted transition-transform [details[open]>summary>&]:rotate-90" />
        <FolderIcon aria-hidden className="size-4 flex-none text-muted" />
        <span className="truncate">{folder.name}</span>
        <span className="text-small font-normal text-muted num">{filesWithin(folder)}</span>
      </summary>
      <div className="ml-2 border-l border-rule pl-4"><FolderBranch folder={folder} /></div>
    </details>
  );
}

function FileLink({ doc }: { doc: Document }) {
  return (
    <Link href={`/documents/${doc.id}`} className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-control px-2 py-1.5 hover:bg-raised">
      <DocChip doc={doc} />
      <span className="min-w-0 flex-1 basis-32 truncate text-body">{nameOf(doc)}</span>
      <DocStatusPill status={doc.status} />
    </Link>
  );
}

export function DocumentTree({ rows }: { rows: Document[] }) {
  if (!rows.length) return <EmptyState>{NO_MATCH}</EmptyState>;
  return <nav aria-label="Documents by folder"><FolderBranch folder={folderTree(rows)} /></nav>;
}
