"use client";
import Link from "next/link";
import { gsap } from "gsap";
import { Fragment, useLayoutEffect, useRef } from "react";
import { viewerHref } from "@/lib/answers";
import type { Citation, Document } from "@/lib/api/types";
import { reduced } from "@/lib/motion";
import { CiteMark } from "@/ui/atoms";
import { docLabel } from "@/ui/cells";

export type Cited = {
  citations: Citation[]; docs: Map<string, Document>; active: number | null;
  onHover: (n: number | null) => void; conversationId?: string;
};

const PARAGRAPH_BREAK = /\n\n+/;
const CITE_MARKS = /(\[\d+\])/g;
const CITE_MARK = /^\[(\d+)\]$/;

/** While streaming, each new word fades up as it lands; words already shown are left alone. */
function useWordsFadeIn(text: string, streaming?: boolean) {
  const box = useRef<HTMLDivElement>(null);
  const shown = useRef(0);
  useLayoutEffect(() => {
    const words = box.current?.querySelectorAll<HTMLElement>("[data-w]");
    if (!words) return;
    const fresh = Array.from(words).slice(shown.current);
    shown.current = words.length;
    if (!streaming || !fresh.length || reduced()) return;
    gsap.fromTo(fresh, { opacity: 0, y: 4 }, { opacity: 1, y: 0, duration: 0.46, ease: "power2.out", clearProps: "transform" });
  }, [text, streaming]);
  return box;
}

/** Answer text with band-coloured [n] marks. */
export function AnswerText({ text, streaming, ...cited }: Cited & { text: string; streaming?: boolean }) {
  const box = useWordsFadeIn(text, streaming);
  const paragraphs = text.split(PARAGRAPH_BREAK);
  return (
    <div ref={box} className="space-y-3 text-[16px] leading-[1.7]" aria-live="polite" aria-busy={streaming}>
      {paragraphs.map((paragraph, index) => (
        <p key={index}>
          <Paragraph text={paragraph} cited={cited} />
          {streaming && index === paragraphs.length - 1 && (
            <span aria-hidden className="ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[3px] animate-pulse bg-accent" />
          )}
        </p>
      ))}
    </div>
  );
}

function Paragraph({ text, cited }: { text: string; cited: Cited }) {
  return text.split(CITE_MARKS).map((part, i) => {
    const mark = part.match(CITE_MARK);
    return mark ? <CiteLink key={i} n={Number(mark[1])} cited={cited} /> : <Words key={i} text={part} />;
  });
}

function Words({ text }: { text: string }) {
  return <Fragment>{text.split(/(\s+)/).map((word, i) => (/^\s*$/.test(word) ? word : <span key={i} data-w className="inline-block">{word}</span>))}</Fragment>;
}

function CiteLink({ n, cited: { citations, docs, active, onHover, conversationId } }: { n: number; cited: Cited }) {
  const citation = citations.find((c) => c.n === n);
  if (!citation) return <CiteMark n={n} kind="procedure" />;
  const doc = docs.get(citation.documentId);
  return (
    <Link
      href={viewerHref(citation, conversationId)}
      onMouseEnter={() => onHover(n)} onMouseLeave={() => onHover(null)} onFocus={() => onHover(n)} onBlur={() => onHover(null)}
      aria-label={`Source ${n}: ${doc ? docLabel(doc) : ""}, page ${citation.page}`}
      className="hit-slop relative rounded-[3px] outline-offset-1"
    >
      <CiteMark n={n} kind={doc?.band ?? "procedure"} active={active === n} />
    </Link>
  );
}
