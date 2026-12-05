"use client";
import { TableFrame, TableLine } from "ravennight/src/components/organisms/TableFrame";
import {
  createColumnHelper, createSortedRowModel, rowSortingFeature, sortFn_alphanumeric, tableFeatures, useTable, type SortingState,
} from "@tanstack/react-table";
import { Copy, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { ViewTransition, useMemo, useState, type MouseEvent, type ReactNode } from "react";
import { toast } from "ravennight/src/components/molecules/shared/toast";
import type { Document, DocumentVersion, FieldProvenance, GraphEdge, PersonName } from "@/lib/api/types";
import { daysUntil, fmtDate } from "@/lib/format";
import { labelOfField, metadataValue } from "@/lib/labels";
import { Ago, Avatar, Band, Pill, type Tone } from "@/ui/atoms";
import { Disclosure, DocChip, DocFurniture, DocRowLink, DocStatusPill, EmptyState, ProvenanceTag, docLabel, provenanceText, revOf } from "@/ui/cells";

/* Table ------------------------------------------------------------------------------------- */
const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric },
});
const col = createColumnHelper<typeof features, Document>();
/* Short columns have a fixed width that fits their widest value; the document takes the rest. */
const COLUMN_CLASS: Record<string, string> = { document: "", owner: "w-[22%]", review: "w-[156px]", status: "w-[128px]" };

const nameOf = (d: Document) => (d.code ? d.title : d.path);

function ReviewDue({ iso }: { iso: string | null }) {
  if (!iso) return <span className="text-faint">n/a</span>;
  const d = daysUntil(iso);
  return d < 0
    ? <span className="text-[var(--pill-negative-ink)] dark:text-negative" title={`Overdue by ${-d} days`}>{fmtDate(iso)}<span className="block text-small">overdue</span></span>
    : <span>{fmtDate(iso)}</span>;
}

/** The title on top, and under it what tells two documents apart: code, revision and department. */
function DocumentCell({ doc }: { doc: Document }) {
  return (
    <Link href={`/documents/${doc.id}`} className="group flex min-w-0 flex-col items-start gap-1 outline-offset-2">
      <span className="block max-w-full truncate text-body font-medium group-hover:underline">{nameOf(doc)}</span>
      <span className="flex max-w-full min-w-0 items-center gap-2 text-small text-muted">
        {doc.code && <ViewTransition name={`doc-${doc.id}`} share="morph" default="none"><DocChip doc={doc} /></ViewTransition>}
        <span className="truncate num">rev.{revOf(doc)} · {doc.department}</span>
      </span>
    </Link>
  );
}

function OwnerCell({ owner }: { owner: PersonName | null | undefined }) {
  if (!owner) return <span className="text-[var(--pill-warning-ink)]">No owner</span>;
  return <span className="flex min-w-0 items-center gap-2"><Avatar name={owner.name} size={20} /><span className="truncate">{owner.name}</span></span>;
}

const columnsFor = (people: Map<string, PersonName>) => col.columns([
  col.accessor((d) => nameOf(d), { id: "document", header: "Document", cell: ({ row }) => <DocumentCell doc={row.original} /> }),
  col.accessor((d) => (d.ownerId ? people.get(d.ownerId)?.name ?? "" : ""), {
    id: "owner", header: "Owner", cell: ({ row: { original: d } }) => <OwnerCell owner={d.ownerId ? people.get(d.ownerId) : null} />,
  }),
  col.accessor((d) => d.reviewDueAt ?? "9999", { id: "review", header: "Review due", cell: ({ row }) => <ReviewDue iso={row.original.reviewDueAt} /> }),
  col.accessor("status", { header: "Status", cell: (c) => <DocStatusPill status={c.getValue()} /> }),
]);

/** A press anywhere on a row follows the link in it; presses on a control, or that select text, are left alone. */
function followRowLink(e: MouseEvent<HTMLElement>) {
  const target = e.target as Element;
  if (target.closest("a, button") || window.getSelection()?.toString()) return;
  target.closest("tr")?.querySelector("a")?.click();
}

/** Phone: the same facts as the table, as one link per document. */
function DocumentList({ docs }: { docs: Document[] }) {
  return (
    <ul className="divide-y divide-rule md:hidden">
      {docs.map((d) => (
        <li key={d.id}>
          <Link href={`/documents/${d.id}`} className="flex flex-col gap-1 row-pad">
            <span className="line-clamp-2 text-body font-medium">{nameOf(d)}</span>
            <span className="flex min-w-0 items-center gap-2 text-small text-muted">
              {d.code && <DocChip doc={d} />}
              <span className="min-w-0 flex-1 truncate num">rev.{revOf(d)} · {d.department}</span>
              {d.status !== "current" && <DocStatusPill status={d.status} />}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function useSortedTable(rows: Document[], people: Map<string, PersonName>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const columns = useMemo(() => columnsFor(people), [people]);
  return useTable({ features, columns, data: rows, state: { sorting }, onSortingChange: setSorting });
}

const headerColumns = (table: ReturnType<typeof useSortedTable>) => table.getHeaderGroups()[0].headers.map((h) => ({
  key: h.id, header: <table.FlexRender header={h} />, sort: h.column.getIsSorted() || null,
  onSort: () => h.column.toggleSorting(), className: COLUMN_CLASS[h.id],
}));

export function DocumentTable({ rows, people, total }: { rows: Document[]; people: Map<string, PersonName>; total: number }) {
  const table = useSortedTable(rows, people);

  if (rows.length === 0) return <EmptyState>No documents match these filters. Clear the search or pick another kind.</EmptyState>;

  return (
    <>
      <TableFrame label="Documents" caption={`Documents, ${rows.length} of ${total}`} className="hidden md:block" tableClassName="table-fixed"
        columns={headerColumns(table)}>
        <tbody onClick={followRowLink}>
          {table.getRowModel().rows.map((r) => (
            <TableLine key={r.id} className="cursor-pointer">
              {r.getAllCells().map((c) => <td key={c.id} className="truncate"><table.FlexRender cell={c} /></td>)}
            </TableLine>
          ))}
        </tbody>
      </TableFrame>
      <DocumentList docs={table.getRowModel().rows.map((r) => r.original)} />
    </>
  );
}

/* Detail panel ----------------------------------------------------------------------------------- */
function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="border-t border-rule px-5 py-5 first:border-t-0">
      <div className="mb-3 flex items-baseline justify-between"><h2 className="text-body font-medium">{title}</h2>{aside}</div>
      {children}
    </section>
  );
}

type HeaderProps = { doc: Document; owner: PersonName | null; backHref?: string; actions?: ReactNode };

export function DocumentHeader({ doc, owner, backHref, actions }: HeaderProps) {
  const band = (
    <ViewTransition name={`doc-${doc.id}`} share="morph" default="none">
      <Band kind={doc.band} arrow={!!backHref} size="lg">{docLabel(doc)} rev.{revOf(doc)}</Band>
    </ViewTransition>
  );
  return (
    <div className="px-5 pt-5 pb-4">
      {backHref ? <Link href={backHref} aria-label="Back to the answer that cites this document" className="block rounded-[4px] outline-offset-2">{band}</Link> : band}
      <h1 className="mt-4 text-[20px] leading-7 font-medium">{doc.title}</h1>
      <p className="mt-1 text-body text-muted">{doc.summary}</p>
      <DocFurniture doc={doc} owner={owner} className="mt-3" />
      {doc.status === "obsolete" && (
        <p role="alert" className="mt-4 flex gap-2 rounded-card bg-[var(--pill-negative-bg)] px-3 py-2.5 text-body text-[var(--pill-negative-ink)]">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 flex-none" />
          This is not the current revision. Don&apos;t work from it.
        </p>
      )}
      {actions}
    </div>
  );
}

/** Where a value came from shows by itself only when the model guessed it; the rest is on hover and in the list below. */
export function MetadataList({ rows, people }: { rows: FieldProvenance[]; people: Map<string, PersonName> }) {
  return (
    <div className="flex flex-col gap-1">
      <dl className="flex flex-col">
        {rows.map((r) => (
          <div key={r.field} className="grid grid-cols-[96px_1fr] gap-3 py-2 text-body">
            <dt className="text-muted">{labelOfField(r.field)}</dt>
            <dd className="min-w-0" title={provenanceText(r.source, r.confidence)}>
              <span className="block">{metadataValue(r, people)}</span>
              {r.source === "llm" && <ProvenanceTag source={r.source} confidence={r.confidence} />}
            </dd>
          </div>
        ))}
      </dl>
      <Disclosure title="Where each value came from">
        <ul className="flex flex-col gap-1">
          {rows.map((r) => <li key={r.field} className="flex justify-between gap-3 text-small"><span className="text-muted">{labelOfField(r.field)}</span><ProvenanceTag source={r.source} confidence={r.confidence} /></li>)}
        </ul>
      </Disclosure>
    </div>
  );
}

const unfinished: Partial<Record<DocumentVersion["state"], [Tone, string]>> = {
  processing: ["neutral", "Processing"], retrying: ["warning", "Retrying"], quarantined: ["negative", "Quarantined"],
};

function RevisionPill({ version, current }: { version: DocumentVersion; current: string }) {
  const stuck = unfinished[version.state];
  if (stuck) return <Pill tone={stuck[0]}>{stuck[1]}</Pill>;
  return version.id === current ? <Pill>Current</Pill> : <span className="text-small text-muted">Superseded</span>;
}

export function Revisions({ versions, current }: { versions: DocumentVersion[]; current: string }) {
  return (
    <ol className="flex flex-col">
      {[...versions].reverse().map((v) => (
        <li key={v.id} className="flex items-center justify-between gap-3 py-2 text-body">
          <span className="font-medium num">rev. {v.revision}</span>
          <span className="flex-1 text-small text-muted">indexed <Ago iso={v.indexedAt} /></span>
          <RevisionPill version={v} current={current} />
        </li>
      ))}
    </ol>
  );
}

const via: Record<GraphEdge["kind"], string> = {
  references: "Referenced", contradicts: "Contradicts", duplicates: "Same code or copy", cites_norm: "Cites", mentions: "Mentions", owned_by: "Owner", belongs_to: "Department",
};
export function RelatedDocs({ items }: { items: { document: Document; via: GraphEdge["kind"] }[] }) {
  if (!items.length) return <p className="text-body text-muted">No links to other documents yet.</p>;
  return (
    <ul className="flex flex-col">
      {items.map(({ document: d, via: v }) => <li key={`${d.id}-${v}`}><DocRowLink doc={d} note={`${via[v]} · rev.${revOf(d)}`} /></li>)}
    </ul>
  );
}

export function Location({ path, source }: { path: string; source: string }) {
  return (
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1">
        <p className="text-small text-muted">{source}</p>
        <p className="mt-0.5 text-body break-all">{path}</p>
      </div>
      <button type="button" aria-label="Copy path" className="grid size-8 flex-none place-items-center rounded-control text-muted hover:bg-raised hover:text-text"
        onClick={() => { navigator.clipboard?.writeText(path); toast("Path copied"); }}>
        <Copy className="size-4" />
      </button>
    </div>
  );
}

export { Section as DetailSection };
