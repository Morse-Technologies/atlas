import Link from "next/link";
import { citedRevision } from "@/lib/answers";
import type { ReactNode } from "react";
import type { Alert, AlertStatus, Citation, DocStatus, Document, PersonName, ProvenanceSource, Severity, Source } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { daysUntil } from "@/lib/format";
import { Avatar, Band, BandSwatch, Dot, Pill, type Tone } from "@/ui/atoms";

/* Status pills: one mark per row, pale tint with dark ink ------------------------------------------ */
const docStatus: Record<DocStatus, [Tone, string]> = {
  current: ["positive", "Current"], draft: ["warning", "Draft"], obsolete: ["negative", "Obsolete"], unknown: ["neutral", "Unknown"],
};
/** The normal state stays grey text; only a state somebody should notice is coloured. */
export const DocStatusPill = ({ status }: { status: DocStatus }) => status === "current"
  ? <span className="flex-none text-small text-muted">{docStatus[status][1]}</span>
  : <Pill tone={docStatus[status][0]}>{docStatus[status][1]}</Pill>;

const sev: Record<Severity, { label: string; bars: number; ink: string }> = {
  high: { label: "High", bars: 3, ink: "text-[var(--pill-negative-ink)] dark:text-negative" },
  medium: { label: "Medium", bars: 2, ink: "text-[var(--pill-warning-ink)]" },
  low: { label: "Low", bars: 1, ink: "text-muted" },
};
/** Severity as a signal glyph: three rising bars, filled by how serious, then the word in the same ink. */
export const SeverityPill = ({ severity }: { severity: Severity }) => {
  const x = sev[severity];
  return (
    <span className={cn("inline-flex flex-none items-center gap-1.5 text-small font-medium whitespace-nowrap", x.ink)}>
      <svg viewBox="0 0 12 12" aria-hidden className="size-3.5">
        {[4, 7, 10].map((h, i) => <rect key={i} x={i * 4.4} y={12 - h} width="2.6" height={h} rx="0.8" fill="currentColor" opacity={i < x.bars ? 1 : 0.22} />)}
      </svg>
      {x.label}
    </span>
  );
};

const alertStatus: Record<AlertStatus, [Tone, string]> = {
  open: ["neutral", "Open"], ack: ["accent", "Acknowledged"], resolved: ["positive", "Resolved"], dismissed: ["neutral", "Dismissed"],
};
export const AlertStatusPill = ({ status }: { status: AlertStatus }) => <Pill tone={alertStatus[status][0]}>{alertStatus[status][1]}</Pill>;

const sourceStatus: Record<Source["status"], [Tone, string]> = { active: ["neutral", "Syncing"], paused: ["neutral", "Paused"], error: ["negative", "Needs attention"] };
export const SourceStatus = ({ status }: { status: Source["status"] }) => (
  <span className={cn("inline-flex items-center gap-1.5 text-body whitespace-nowrap", status !== "error" && "text-muted")}><Dot tone={sourceStatus[status][0]} />{sourceStatus[status][1]}</span>
);

export const ruleLabel: Record<Alert["rule"], string> = {
  OBSOLETE_STANDARD: "Cites a withdrawn standard",
  CONTRADICTION: "Documents contradict",
  NO_OWNER: "No owner",
  ENTITY_NO_DOCS: "Entity without documents",
  SUSPECT_CONTENT: "Text aimed at the AI",
  REVIEW_OVERDUE: "Review overdue",
  OLD_VERSION_CIRCULATING: "Old revision circulating",
  DUPLICATE: "Duplicate",
};

/* Provenance: where a metadata value came from ------------------------------------------------------- */
const prov: Record<ProvenanceSource, string> = {
  manual: "Corrected by hand", titleblock: "Title block", path: "Folder path", erp: "ERP", llm: "Inferred by the model",
};
export const provenanceText = (source: ProvenanceSource, confidence: number) =>
  source === "manual" ? prov[source] : `${prov[source]}, ${Math.round(confidence * 100)} %`;
export function ProvenanceTag({ source, confidence }: { source: ProvenanceSource; confidence: number }) {
  return (
    <span className={cn("inline-flex items-center text-small whitespace-nowrap", source === "llm" ? "text-[var(--pill-warning-ink)]" : "text-muted")}>
      <span className="num">{provenanceText(source, confidence)}</span>
    </span>
  );
}

/* Document furniture: rev, owner, department, status. Same order on every screen, one line, department truncates first. */
export function DocFurniture({ doc, owner, className }: { doc: Document; owner?: PersonName | null; className?: string }) {
  const rev = doc.versions.find((v) => v.id === doc.currentVersionId)?.revision ?? "n/a";
  return (
    <div className={cn("flex min-w-0 items-center gap-x-2 text-small whitespace-nowrap text-muted", className)}>
      <span className="flex-none num">rev. {rev}</span>
      <span aria-hidden className="h-3 w-px flex-none bg-border" />
      <span className="inline-flex flex-none items-center gap-1.5">
        {owner ? <><Avatar name={owner.name} size={20} />{owner.name}</> : <span className="text-[var(--pill-warning-ink)]">No owner</span>}
      </span>
      <span aria-hidden className="h-3 w-px flex-none bg-border" />
      <span className="min-w-0 truncate">{doc.department}</span>
      <DocStatusPill status={doc.status} />
    </div>
  );
}

/** How a document is mentioned in lists and text: neutral, with a swatch for its kind. Full bands are kept for evidence. */
export function DocChip({ doc, className }: { doc: Pick<Document, "code" | "title" | "band">; className?: string }) {
  return (
    <span data-chip className={cn("inline-flex h-6 max-w-full min-w-0 flex-none items-center gap-1.5 rounded-[6px] bg-text/[0.08] px-2 align-middle text-small font-medium text-text num", className)}>
      {doc.code && <BandSwatch kind={doc.band} />}
      <span className="truncate">{doc.code || doc.title}</span>
    </span>
  );
}

/** Text with known document codes rendered as chips (audit details, notes). */
export function WithDocChips({ text, docs }: { text: string; docs: Document[] }) {
  const codes = [...new Set(docs.filter((d) => d.code).map((d) => d.code))].sort((a, b) => b.length - a.length);
  if (!codes.length) return <>{text}</>;
  const re = new RegExp(`(${codes.map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?: rev\\.\\w+)?`, "g");
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    parts.push(text.slice(last, m.index));
    const d = docs.find((x) => x.code === m[1])!;
    parts.push(<DocChip key={m.index} doc={{ ...d, code: m[0] }} />);
    last = m.index! + m[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts}</>;
}

export const docLabel = (d: Pick<Document, "code" | "title">) => (!d.code ? d.title : d.code);
/** A current document whose review date has passed. */
export const isOverdue = (d: Document) => d.status === "current" && !!d.reviewDueAt && daysUntil(d.reviewDueAt) < 0;

export const revOf = (d: Document) => d.versions.find((v) => v.id === d.currentVersionId)?.revision ?? "n/a";

type CitationBandProps = { citation: Citation; doc: Document; active?: boolean; onHover?: (n: number | null) => void; href: string };

/** The band that opens the cited page; focusing it highlights the marker as hovering does. */
function CitationBand({ citation, doc, active, onHover, href }: CitationBandProps) {
  const revision = citedRevision(doc, citation.versionId);
  return (
    <Link href={href} onFocus={() => onHover?.(citation.n)} onBlur={() => onHover?.(null)} className="block rounded-[4px] outline-offset-2"
      aria-label={`Source ${citation.n}: ${docLabel(doc)} revision ${revision}, section ${citation.section}, page ${citation.page}. Open in viewer`}>
      <Band kind={doc.band} size="lg" active={active}>
        {citation.n}, {docLabel(doc)} rev.{revision}, §{citation.section.split(" ")[0]}, p.{citation.page}
      </Band>
    </Link>
  );
}

const QUOTE_RULE = { procedure: "border-band-procedure", manual: "border-band-manual", norm: "border-band-norm", erp: "border-band-erp" };

/* Citation band with its quote: the signature unit of evidence ------------------------------------------- */
export function CitationCard({
  citation, doc, owner, active, onHover, href,
}: {
  citation: Citation; doc: Document; owner?: PersonName | null; active?: boolean;
  onHover?: (n: number | null) => void; href: string;
}) {
  return (
    <article
      onMouseEnter={() => onHover?.(citation.n)}
      onMouseLeave={() => onHover?.(null)}
      className="animate-band-in"
    >
      <CitationBand citation={citation} doc={doc} active={active} onHover={onHover} href={href} />
      <div className="px-0.5 pt-2.5 pb-5">
        <p className="text-body font-medium">{doc.title}</p>
        <DocFurniture doc={doc} owner={owner} className="mt-1" />
        <blockquote className={cn("mt-3 border-l-2 pl-3 text-body", QUOTE_RULE[doc.band])}>
          “{citation.quote}”
        </blockquote>
      </div>
    </article>
  );
}

/* A document as a compact band link (alerts, nearby docs, related) ---------------------------------------- */
export function DocBandLink({ doc, href, suffix }: { doc: Document; href: string; suffix?: ReactNode }) {
  return (
    <Link href={href} className="group block rounded-[4px] outline-offset-2">
      <Band kind={doc.band} className="transition-transform duration-[var(--dur-2)] ease-out group-hover:-translate-x-0.5">
        {docLabel(doc)} rev.{revOf(doc)}{suffix ? <span className="font-normal opacity-90">, {suffix}</span> : null}
      </Band>
    </Link>
  );
}

/* A document as a whole-row link: chip, title and one note under it ----------------------------------------- */
export function DocRowLink({ doc, note }: { doc: Document; note: ReactNode }) {
  return (
    <Link href={`/documents/${doc.id}`} className="-mx-3 flex min-h-11 items-center gap-3 rounded-control px-3 py-1.5 hover:bg-raised">
      <DocChip doc={doc} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-body">{doc.title}</span>
        <span className="truncate text-small text-muted num">{note}</span>
      </span>
    </Link>
  );
}

/* Step indicator for the setup wizard -------------------------------------------------------------------- */
export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Setup progress">
      {steps.map((s, i) => (
        <li key={s} aria-current={i === current ? "step" : undefined} className={cn("flex items-center gap-2 text-body", i <= current ? "text-text" : "text-muted")}>
          <span className={cn("grid size-6 place-items-center rounded-full text-small font-medium num transition-colors duration-[var(--dur-2)]",
            i < current ? "bg-accent text-on-accent" : i === current ? "bg-primary text-on-primary" : "bg-active text-muted")}>
            {i + 1}
          </span>
          {s}
        </li>
      ))}
    </ol>
  );
}
