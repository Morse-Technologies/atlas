"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type RefObject } from "react";
import { useDocuments, useDocumentsPages, useIsAdmin, useOverview, usePeopleMap, useSettled, useSources } from "@/features/hooks";
import type { BandKind, DocStatus, DocumentFilter } from "@/lib/api/types";
import { Input, Reveal, Select, bandLabel } from "@/ui/atoms";
import { ErrorState, LoadMore, LoadingRows, PageHeader, Segmented, isOverdue } from "@/ui/cells";
import { DocumentFiles, DocumentTree, KindBento, OpensFrom } from "@/ui/organisms/DocumentBrowser";
import { DocumentTable } from "@/ui/organisms/Documents";
import { Canvas } from "@/ui/templates/ShellLayout";
import { PeopleNamesError } from "./PeopleNamesError";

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

const STATUSES: readonly DocStatus[] = ["current", "obsolete", "unknown"];
const statusOf = (value: string) => STATUSES.find((s) => s === value) ?? "all";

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
        <Select id="doc-status" value={status} onChange={(e) => onStatus(statusOf(e.target.value))}>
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

/** Which kind and layout are shown, and moving between them. */
function useViewSwitch(filtering: boolean) {
  const browse = useBrowse(filtering);
  const openedFrom = useRef<DOMRect | null>(null);
  const focusTabsRef = useRef(false);
  const [switched, setSwitched] = useState(false);
  const openKind = (kind: BandKind, from: DOMRect) => { openedFrom.current = from; focusTabsRef.current = true; setSwitched(true); browse.go({ kind, layout: "rows" }); };
  const changeView = (layout: Layout) => { setSwitched(true); browse.go(layout === "overview" ? { kind: "all", layout } : { layout }); };
  return { ...browse, openedFrom, focusTabsRef, switched, openKind, changeView };
}

function useSearch() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<DocStatus | "all">("all");
  const query = useSettled(q.trim());
  return { fields: { q, status, onQuery: setQ, onStatus: setStatus }, query, status, filtering: !!query || status !== "all" };
}

export function DocumentsScreen() {
  const search = useSearch();
  const view = useViewSwitch(search.filtering);
  const { total, subline } = useDocumentsSummary();
  return (
    <Canvas>
      <PageHeader title="Documents" subline={subline} />
      <div className="mt-6 flex flex-col gap-3">
        <Filters search={search} view={view} total={total} />
      </div>
      <div className="mt-6">
        <PeopleNamesError />
        <OpensFrom key={view.layout === "overview" ? "overview" : "listing"} originRef={view.openedFrom} switched={view.switched}>
          {view.layout === "overview" ? <Overview onOpen={view.openKind} />
            : <Listing filter={{ q: search.query, band: view.kind, status: search.status }} layout={view.layout} total={total} />}
        </OpensFrom>
      </div>
    </Canvas>
  );
}

type FiltersProps = { search: ReturnType<typeof useSearch>; view: ReturnType<typeof useViewSwitch>; total: ReturnType<typeof useDocumentsSummary>["total"] };

function Filters({ search, view, total }: FiltersProps) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <SearchFields {...search.fields} />
        <Segmented label="View" value={view.layout} onChange={view.changeView} className="max-w-full overflow-x-auto sm:ml-auto" options={[...LAYOUTS]} />
      </div>
      {view.layout !== "overview" && <KindTabs value={view.kind} onChange={(kind) => view.go({ kind })} total={total} focusWantedRef={view.focusTabsRef} />}
    </>
  );
}
