"use client";
import Link from "next/link";
import { BookOpen, Check, Copy, RotateCcw, ThumbsDown, ThumbsUp } from "lucide-react";
import { useState, type ReactNode } from "react";
import { viewerHref } from "@/lib/answers";
import type { Answer, Citation, Document } from "@/lib/api/types";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/cn";
import { Tooltip, buttonStyles } from "@/ui/atoms";
import { docLabel } from "@/ui/cells";

const COPY_FEEDBACK_MS = 1400;

export type Reactions = { onFeedback?: (value: "up" | "down") => void; onRetry?: () => void };
type Props = Reactions & { answer: Answer; citations: Citation[]; docs: Map<string, Document>; conversationId?: string };

/** The row under a finished answer: open the first source, copy, rate, ask again. */
export function AnswerActions({ answer, citations, docs, conversationId, onFeedback, onRetry }: Props) {
  const answered = answer.outcome === "answered";
  return (
    <div className="mt-4 flex flex-wrap items-center gap-1">
      {answered && <OpenFirstSource citation={citations[0]} docs={docs} conversationId={conversationId} />}
      <CopyAnswer text={answer.text} />
      {answered && <Rating given={answer.feedback} onFeedback={onFeedback} />}
      {onRetry && <IconAction label="Ask again" onClick={onRetry}><RotateCcw /></IconAction>}
    </div>
  );
}

function OpenFirstSource({ citation, docs, conversationId }: { citation?: Citation; docs: Map<string, Document>; conversationId?: string }) {
  const doc = citation && docs.get(citation.documentId);
  if (!doc) return null;
  return (
    <Link href={viewerHref(citation, conversationId)} className={cn(buttonStyles({ variant: "outline" }), "mr-2 rounded-full px-4")}>
      <BookOpen />Open {docLabel(doc)} p.{citation.page}
    </Link>
  );
}

function CopyAnswer({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    setCopied(await copyText(text.replace(/\s?\[\d+\]/g, "")));
    setTimeout(() => setCopied(false), COPY_FEEDBACK_MS);
  };
  return <IconAction label={copied ? "Copied" : "Copy answer"} onClick={() => void copy()}>{copied ? <Check /> : <Copy />}</IconAction>;
}

function Rating({ given, onFeedback }: { given: Answer["feedback"]; onFeedback: Reactions["onFeedback"] }) {
  return (
    <>
      <IconAction label="Helpful" pressed={given === "up"} onClick={() => onFeedback?.("up")}><ThumbsUp /></IconAction>
      <IconAction label="Not right" pressed={given === "down"} onClick={() => onFeedback?.("down")}><ThumbsDown /></IconAction>
    </>
  );
}

function IconAction({ label, onClick, children, pressed }: { label: string; onClick: () => void; children: ReactNode; pressed?: boolean }) {
  return (
    <Tooltip label={label}>
      <button type="button" onClick={onClick} aria-label={label} aria-pressed={pressed}
        className={cn("hit-slop grid size-10 place-items-center rounded-full text-muted transition-[background-color,color,transform] duration-[var(--dur-1)] ease-out hover:bg-raised hover:text-text active:scale-90 [&_svg]:size-4",
          pressed && "bg-raised text-text")}>
        {children}
      </button>
    </Tooltip>
  );
}
