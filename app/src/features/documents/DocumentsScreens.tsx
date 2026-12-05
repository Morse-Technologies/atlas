"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, FileX } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useConversation, useDocument, useDocuments, useDocumentsPages, useIsAdmin, useOverview, usePeopleNames, useRelated, useSources, useSettled } from "@/features/hooks";
import type { BandKind, DocStatus, Document, DocumentFilter, PersonName } from "@/lib/api/types";
import { demo } from "@/lib/demo";
import { CiteMark, Input, Reveal, Select, Skeleton, bandLabel, buttonStyles } from "@/ui/atoms";
import { Disclosure, ErrorState, LoadMore, LoadingRows, PageHeader, Segmented, docLabel, isOverdue, revOf } from "@/ui/cells";
import { DocumentFiles, DocumentTree, KindBento, OpensFrom } from "@/ui/organisms/DocumentBrowser";
import {
  DetailSection, DocumentHeader, DocumentTable, Location, MetadataList, RelatedDocs, Revisions,
} from "@/ui/organisms/Documents";
import { Canvas } from "@/ui/templates/ShellLayout";
import { DocumentActions } from "./DeleteDocument";

const PdfViewer = dynamic(() => import("@/ui/organisms/PdfViewer"), {
  ssr: false,
  loading: () => <div className="flex-1 bg-raised p-6"><Skeleton className="mx-auto aspect-[1/1.414] w-full max-w-[900px]" /></div>,
});

const usePeopleMap = () => {
  const { data } = usePeopleNames();
  return useMemo(() => new Map<string, PersonName>((data ?? []).map((p) => [p.id, p])), [data]);
};

/** Owners show as names; when the names fail to load, say so instead of leaving the owners blank. */
function PeopleNamesError() {
  const { isError, refetch } = usePeopleNames();
  return isError ? <ErrorState what="people's names" onRetry={() => refetch()} className="mb-4" /> : null;
}

/** For a format the viewer cannot show (spreadsheets): say so and offer the original. */
function NoPreview({ doc }: { doc: Document }) {
  return (
    <div className="grid flex-1 place-items-center bg-raised p-8">
      <div className="flex max-w-sm flex-col items-center text-center">
        <FileX aria-hidden className="size-6 text-muted" />
        <p className="mt-3 text-body font-medium">No preview for this format</p>
        {demo && <p className="mt-1 text-body text-muted">{demo.previewNote}</p>}
        {doc.originalUrl && <a href={doc.originalUrl} download className={`${buttonStyles({ variant: "outline" })} mt-4`}>Download the original</a>}
      </div>
    </div>
  );
}

/* Documents list -------------------------------------------------------------------------------- */
/** Languages the server reports; anything else (or "" before detection) is not shown. */
const LANGUAGE_NAMES: Record<string, string> = { es: "Spanish", en: "English" };

const KINDS: readonly BandKind[] = ["procedure", "manual", "norm", "erp"];
const LAYOUTS = [{ value: "overview", label: "Overview" }, { value: "rows", label: "Rows" }, { value: "files", label: "Files" }, { value: "tree", label: "Tree" }] as const;
type Layout = (typeof LAYOUTS)[number]["value"];
type Browse = { kind: BandKind | "all"; layout: Layout };

/** Kind and layout live in the address, so Back returns to the overview. Unknown values fall back. */
function useBrowse(filtering: boolean) {
  const router = useRouter();
  const params = useSearchParams();
  const kind: Browse["kind"] = KINDS.find((k) => k === params.get("kind")) ?? "all";
  const asked = LAYOUTS.find((l) => l.value === params.get("view"))?.value ?? (kind === "all" ? "overview" : "rows");
  const layout: Layout = asked === "overview" && (filtering || kind !== "all") ? "rows" : asked;
  const go = (next: Partial<Browse>) => {
    const to = { kind, layout, ...next };
    const query = new URLSearchParams();
    if (to.kind !== "all") query.set("kind", to.kind);
    if (to.layout !== "overview") query.set("view", to.layout);
    router.push(query.size ? `/documents?${query}` : "/documents", { scroll: false });
  };
  return { kind, layout, go };
}

function Overview({ onOpen }: { onOpen: (kind: BandKind, from: DOMRect) => void }) {
  const { data: docs, isPending, isError, refetch } = useDocuments({});
  const counts = useOverview().data?.documents.byBand;
  if (isPending) return <LoadingRows rows={4} pitch="h-24" />;
  if (isError) return <ErrorState what="documents" onRetry={() => refetch()} />;
  const summaries = KINDS.map((kind) => {
    const own = docs.filter((d) => d.band === kind);
    return { kind, docs: own, total: own.length ? Math.max(own.length, counts?.[kind] ?? 0) : 0 };
  });
  return <KindBento summaries={summaries} onOpen={onOpen} />;
}

type ListingProps = { filter: DocumentFilter; layout: Layout; total: number };

function Listing({ filter, layout, total }: ListingProps) {
  const { data, isPending, isError, isPlaceholderData, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } = useDocumentsPages(filter);
  const people = usePeopleMap();
  if (isPending) return <LoadingRows rows={8} pitch="h-14" />;
  if (isError) return <ErrorState what="documents" onRetry={() => refetch()} />;
  return (
    <Reveal of={JSON.stringify([filter, layout])} ready={!isPlaceholderData}>
      {layout === "files" ? <DocumentFiles rows={data} /> : layout === "tree" ? <DocumentTree rows={data} /> : <DocumentTable rows={data} people={people} total={total} />}
      <LoadMore loaded={data.length} hasMore={!!hasNextPage} loading={isFetchingNextPage} onLoadMore={() => void fetchNextPage()} />
    </Reveal>
  );
}

const kindOptions = (total: number, byKind: Partial<Record<BandKind, number>> | undefined) => [
  { value: "all" as const, label: "All", count: total || undefined },
  ...KINDS.map((b) => ({ value: b, label: bandLabel[b], count: byKind?.[b] })),
];

type KindTabsProps = { value: Browse["kind"]; onChange: (kind: Browse["kind"]) => void; total: number; focusWantedRef: RefObject<boolean> };

/** The kinds as tabs over a listing. After a card was opened they take the focus, so a keyboard user lands on the chosen kind. */
function KindTabs({ value, onChange, total, focusWantedRef }: KindTabsProps) {
  const byKind = useOverview().data?.documents.byBand;
  const tabs = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!focusWantedRef.current) return;
    focusWantedRef.current = false;
    tabs.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
  }, [focusWantedRef]);
  return (
    <div ref={tabs} className="max-w-full overflow-x-auto">
      <Segmented label="Kind" value={value} onChange={onChange} options={kindOptions(total, byKind)} />
    </div>
  );
}

type Search = { q: string; status: DocStatus | "all"; onQuery: (q: string) => void; onStatus: (status: DocStatus | "all") => void };

function SearchFields({ q, status, onQuery, onStatus }: Search) {
  return (
    <>
      <div className="w-full sm:w-72">
        <label htmlFor="doc-q" className="sr-only">Search documents</label>
        <Input id="doc-q" value={q} onChange={(e) => onQuery(e.target.value)} placeholder="Code, title, name or folder" className="h-10" />
      </div>
      <div className="w-40">
        <label htmlFor="doc-status" className="sr-only">Status</label>
        <Select id="doc-status" value={status} onChange={(e) => onStatus(e.target.value as DocStatus | "all")}>
          <option value="all">Any status</option>
          <option value="current">Current</option>
          <option value="obsolete">Obsolete</option>
          <option value="unknown">Unknown</option>
        </Select>
      </div>
    </>
  );
}

function useDocumentsSummary() {
  const counts = useOverview().data?.documents;
  const { data: all } = useDocuments({});
  const sources = useSources(useIsAdmin());
  const total = counts?.indexed ?? 0;
  const overdue = all?.filter(isOverdue).length ?? 0;
  const from = sources.data ? ` from ${sources.data.length} sources` : "";
  const subline = counts ? `${total} indexed${from}. ${overdue} ${overdue === 1 ? "is" : "are"} past their review date.` : "Everything Atlas has indexed, with where each value came from.";
  return { total, subline };
}

export function DocumentsScreen() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<DocStatus | "all">("all");
  const query = useSettled(q.trim());
  const { kind, layout, go } = useBrowse(!!query || status !== "all");
  const openedFrom = useRef<DOMRect | null>(null);
  const { total, subline } = useDocumentsSummary();
  const focusTabsRef = useRef(false);
  const [switched, setSwitched] = useState(false);
  const openKind = (k: BandKind, from: DOMRect) => { openedFrom.current = from; focusTabsRef.current = true; setSwitched(true); go({ kind: k, layout: "rows" }); };
  const changeView = (v: Layout) => { setSwitched(true); go(v === "overview" ? { kind: "all", layout: v } : { layout: v }); };

  return (
    <Canvas>
      <PageHeader title="Documents" subline={subline} />
      <div className="mt-6 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <SearchFields q={q} status={status} onQuery={setQ} onStatus={setStatus} />
          <Segmented label="View" value={layout} onChange={changeView} className="max-w-full overflow-x-auto sm:ml-auto" options={[...LAYOUTS]} />
        </div>
        {layout !== "overview" && <KindTabs value={kind} onChange={(k) => go({ kind: k })} total={total} focusWantedRef={focusTabsRef} />}
      </div>
      <div className="mt-6">
        <PeopleNamesError />
        {layout === "overview" ? <OpensFrom key="overview" originRef={openedFrom} switched={switched}><Overview onOpen={openKind} /></OpensFrom>
          : <OpensFrom key="listing" originRef={openedFrom} switched={switched}><Listing filter={{ q: query, band: kind, status }} layout={layout} total={total} /></OpensFrom>}
      </div>
    </Canvas>
  );
}

/* Viewer (Screen 4) ------------------------------------------------------------------------------- */
export function DocumentScreen({ id }: { id: string }) {
  const params = useSearchParams();
  const page = Number(params.get("page") ?? 1);
  const cite = params.get("cite");
  const from = params.get("from");
  const hl = params.get("hl")?.split(",").map(Number);
  const { data: doc, isPending, isError, refetch } = useDocument(id);

  if (isError) return <Canvas><ErrorState what="this document" onRetry={() => refetch()} /></Canvas>;
  const earlier = doc?.versions.find((v) => v.id === params.get("v") && v.id !== doc.currentVersionId);
  const preview = earlier ? earlier.sample : doc?.sample;

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <section aria-label="Document" className="flex min-h-[70vh] min-w-0 flex-1 flex-col lg:min-h-0">
        <div className="flex h-11 flex-none items-center gap-2 border-b border-rule px-4 text-body">
          {from ? <BackToAnswer conversationId={from} /> : (
            <Link href="/documents" className="inline-flex items-center gap-1.5 text-muted hover:text-text"><ArrowLeft className="size-4" />Documents</Link>
          )}
          {cite && doc && <span className="ml-auto inline-flex flex-none items-center gap-1.5 text-small whitespace-nowrap text-muted"><span className="hidden sm:inline">Showing source</span><CiteMark n={Number(cite)} kind={doc.band} /><span className="hidden sm:inline">{docLabel(doc)} page {page}</span><span className="sm:hidden">p.{page}</span></span>}
        </div>
        {earlier && <p role="status" className="border-b border-rule px-4 py-2 text-small text-muted">This answer cites revision {earlier.revision}, which is no longer the current one.</p>}
        {isPending ? <div className="flex-1 bg-raised p-6"><Skeleton className="mx-auto aspect-[1/1.414] w-full max-w-[900px]" /></div>
          : preview ? (
            <PdfViewer
              src={preview}
              initialPage={page}
              highlight={hl && hl.length === 4 ? { page, x: hl[0], y: hl[1], w: hl[2], h: hl[3], label: `Source [${cite}]`, band: doc.band } : undefined}
            />
          ) : <NoPreview doc={doc} />}
      </section>
      <aside aria-label="Document details" className="animate-[drawer-in_620ms_var(--ease-drawer)_both] border-border bg-ground lg:h-[calc((100dvh-66px)/var(--content-zoom))] lg:w-[360px] lg:flex-none lg:overflow-y-auto lg:border-l">
        {isPending ? <div className="p-5"><LoadingRows rows={6} pitch="h-9" /></div> : <DocumentColumn doc={doc} backHref={from ? `/ask/${from}` : undefined} />}
      </aside>
    </div>
  );
}

/** Used rarely, so folded: older revisions, linked documents and where the file lives. */
function FoldedFacts({ doc }: { doc: Document }) {
  const related = useRelated(doc.id);
  const { data: sources } = useSources(useIsAdmin());
  return (
    <div className="flex flex-col border-t border-rule px-5 py-3">
      <Disclosure title="Revisions" aside={String(doc.versions.length)}><Revisions versions={doc.versions} current={doc.currentVersionId} /></Disclosure>
      <Disclosure title="Related" aside={related.data ? String(related.data.length) : undefined}>
        {related.isPending ? <LoadingRows rows={2} pitch="h-8" /> : related.isError ? <ErrorState what="related documents" onRetry={() => related.refetch()} />
          : <RelatedDocs items={related.data} />}
      </Disclosure>
      <Disclosure title="Location"><Location path={doc.path} source={sources?.find((s) => s.id === doc.sourceId)?.name ?? ""} /></Disclosure>
    </div>
  );
}

function DocumentColumn({ doc, backHref }: { doc: Document; backHref?: string }) {
  const people = usePeopleMap();
  const owner = doc.ownerId ? people.get(doc.ownerId) ?? null : null;
  const language = LANGUAGE_NAMES[doc.language];
  return (
    <>
      <DocumentHeader doc={doc} owner={owner} backHref={backHref} actions={<DocumentActions doc={doc} />} />
      <DetailSection title="Metadata">
        <PeopleNamesError />
        <MetadataList rows={doc.provenance} people={people} />
      </DetailSection>
      <FoldedFacts doc={doc} />
      <p className="px-5 pt-4 pb-6 text-small text-muted num">rev.{revOf(doc)}, {doc.versions.find((v) => v.id === doc.currentVersionId)?.pages} pages{language ? `, ${language}` : ""}</p>
    </>
  );
}

function BackToAnswer({ conversationId }: { conversationId: string }) {
  const conv = useConversation(conversationId);
  return (
    <Link href={`/ask/${conversationId}`} className="inline-flex min-w-0 items-center gap-1.5 text-muted hover:text-text">
      <ArrowLeft className="size-4 flex-none" />
      <span className="truncate">Back to the answer{conv.data ? `: ${conv.data.conversation.title}` : ""}</span>
    </Link>
  );
}
