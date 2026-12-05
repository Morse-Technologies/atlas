"use client";
import Link from "next/link";
import { gsap } from "gsap";
import { ChevronDown } from "lucide-react";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { citedRevision, viewerHref } from "@/lib/answers";
import type { BandKind, Citation, Document, PersonName } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { reduced } from "@/lib/motion";
import { Band, BandSwatch, bandLabel } from "@/ui/atoms";
import { CitationCard, docLabel } from "@/ui/cells";
import type { Cited } from "./AnswerText";

const BAND_KINDS: readonly BandKind[] = ["procedure", "manual", "norm", "erp"];

/** The source bands slide in from the left, one after another. */
function useBandsIn(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    const ctx = gsap.context(() => gsap.from(el.querySelectorAll("[data-band]"), { x: -16, opacity: 0, duration: 0.65, ease: "power3.out", clearProps: "transform,opacity" }), el);
    return () => ctx.revert();
  }, [ref]);
}

/** What a finished answer rests on: one band per source, and the quoted passages on demand. */
export function AnswerSources({ people, ...cited }: Cited & { people: Map<string, PersonName> }) {
  const [open, setOpen] = useState(false);
  return (
    <section aria-label="Sources" className="mt-5">
      <SourceBands {...cited} />
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="hit-slop relative mt-2.5 inline-flex min-h-10 items-center gap-1 text-small text-muted transition-colors hover:text-text">
        <ChevronDown className={cn("size-3.5 transition-transform duration-[var(--dur-2)] ease-out", open && "rotate-180")} />
        {open ? "Hide the quoted passages" : "Show the quoted passages"}
      </button>
      {/* Height animates through grid rows, so opening can be interrupted half-way and reverses smoothly. */}
      <div className={cn("grid transition-[grid-template-rows,opacity] duration-[var(--dur-3)] ease-in-out", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
        <div className="min-h-0 overflow-hidden" inert={!open}>
          <QuotedPassages people={people} {...cited} />
        </div>
      </div>
    </section>
  );
}

/** The citations whose document the person can read. */
const readable = (citations: Citation[], docs: Map<string, Document>) =>
  citations.flatMap((citation) => {
    const doc = docs.get(citation.documentId);
    return doc ? [{ citation, doc }] : [];
  });

function SourceBands({ citations, docs, active, onHover, conversationId }: Cited) {
  const list = useRef<HTMLUListElement>(null);
  useBandsIn(list);
  return (
    <ul ref={list} className="flex flex-col gap-1.5">
      {readable(citations, docs).map(({ citation: c, doc }) => (
        <li key={c.n} data-band onMouseEnter={() => onHover(c.n)} onMouseLeave={() => onHover(null)}>
          <Link href={viewerHref(c, conversationId)} className="block max-w-[520px] rounded-[4px] outline-offset-2"
            aria-label={`Source ${c.n}: ${docLabel(doc)} revision ${citedRevision(doc, c.versionId)}, page ${c.page}. Open in viewer`}>
            <Band kind={doc.band} active={active === c.n}>{c.n}, {docLabel(doc)} rev.{citedRevision(doc, c.versionId)}, §{c.section.split(" ")[0]}, p.{c.page}</Band>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function QuotedPassages({ citations, docs, people, active, onHover, conversationId }: Cited & { people: Map<string, PersonName> }) {
  return (
    <div className="max-w-[560px] pt-4">
      {readable(citations, docs).map(({ citation: c, doc }) => (
        <CitationCard key={c.n} citation={c} doc={doc} owner={doc.ownerId ? people.get(doc.ownerId) : null} active={active === c.n} onHover={onHover} href={viewerHref(c, conversationId)} />
      ))}
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-small text-muted" aria-label="Band colours">
        {BAND_KINDS.map((k) => <li key={k} className="inline-flex items-center gap-1.5"><BandSwatch kind={k} />{bandLabel[k]}</li>)}
      </ul>
    </div>
  );
}
