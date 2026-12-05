"use client";
import { FolderPlus, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { newKey, undoable, useCanEditMetadata, useDocuments, useFeature, useIsAdmin, useMe, useQuarantine, useRuns, useSourceActions, useSources } from "@/features/hooks";
import { fmtAgo, fmtNum, plural } from "@/lib/format";
import type { BandKind, Document, IngestionRun, Source } from "@/lib/api/types";
import { Button } from "@/ui/atoms";
import { Card, Disclosure, EmptyState, ErrorState, LoadingRows, PageHeader, StatLine } from "@/ui/cells";
import { AddFolder } from "./AddFolder";
import { UploadSheet } from "./UploadSheet";
import { SourceAccess } from "./SourceAccess";
import { FailingSources, QuarantineList, RunsTable, SourceFlow } from "@/ui/organisms/Sources";
import { Canvas } from "@/ui/templates/ShellLayout";

/** Scans still running first, then the newest finished. */
const runningFirst = (a: IngestionRun, b: IngestionRun) =>
  Number(b.finishedAt === null) - Number(a.finishedAt === null) || (b.finishedAt ?? "").localeCompare(a.finishedAt ?? "");

/** Screen 5. Administrators see everything; editors only the upload; nobody else's requests reach the server. */
export function SourcesScreen() {
  const me = useMe();
  const isAdmin = useIsAdmin();
  const canUpload = useCanEditMetadata();
  if (me.isPending) return <Canvas><LoadingRows rows={3} pitch="h-14" /></Canvas>;
  if (isAdmin) return <SourcesAdmin />;
  return canUpload ? <UploadOnly /> : <NotForRole />;
}

function UploadOnly() {
  const [uploading, setUploading] = useState(false);
  return (
    <Canvas>
      <PageHeader title="Sources" subline="Upload files for Atlas to read. Folders are managed by an administrator." actions={
        <Button variant="primary" onClick={() => setUploading(true)}><Upload />Upload files</Button>
      } />
      <UploadSheet open={uploading} onOpenChange={setUploading} />
    </Canvas>
  );
}

function NotForRole() {
  return (
    <Canvas>
      <PageHeader title="Sources" />
      <EmptyState>Only administrators and editors use this screen.</EmptyState>
    </Canvas>
  );
}

/** Documents per source, and the kind most of them are: the colour of the source's mark. */
function useSourceTallies(docs: Document[] | undefined) {
  return useMemo(() => {
    const tally: Record<string, Record<string, number>> = {};
    (docs ?? []).forEach((d) => { (tally[d.sourceId] ??= {})[d.band] = (tally[d.sourceId]?.[d.band] ?? 0) + 1; });
    const entries = Object.entries(tally);
    const counts = Object.fromEntries(entries.map(([id, kinds]) => [id, Object.values(kinds).reduce((sum, n) => sum + n, 0)]));
    const bands = Object.fromEntries(entries.map(([id, kinds]) => [id, Object.entries(kinds).sort((a, b) => b[1] - a[1])[0][0]])) as Record<string, BandKind>;
    return { counts, bands };
  }, [docs]);
}

function findingOf(sources: Source[] | undefined, quarantined: number) {
  if (!sources) return "Where Atlas reads from. It never writes to these folders.";
  const files = quarantined ? `${plural(quarantined, "file")} ${quarantined === 1 ? "is" : "are"} in quarantine.` : "";
  const failing = sources.find((s) => s.status === "error");
  if (failing) return `${failing.name} needs attention. ${files}`;
  return `All sources are syncing. ${files || "Nothing in quarantine."}`;
}

function SourceStats() {
  const sources = useSources().data;
  const docs = useDocuments({}).data;
  const quarantined = useQuarantine().data;
  const lastSync = sources?.map((s) => s.lastSyncAt).filter(Boolean).sort().at(-1) ?? null;
  return (
    <StatLine className="mt-4" items={[
      { label: "sources syncing", value: sources ? `${sources.filter((s) => s.status === "active").length} of ${sources.length}` : "…" },
      { label: "documents searchable", value: docs ? fmtNum(docs.length) : "…" },
      { label: "in quarantine", value: quarantined ? quarantined.length : "…" },
      { label: "last sync", value: sources ? fmtAgo(lastSync) : "…" },
    ]} />
  );
}

/** What is broken comes first: sources that stopped and files Atlas could not read. Absent when there is nothing to do. */
function NeedsYou({ names }: { names: Record<string, string> }) {
  const sources = useSources().data;
  const quarantine = useQuarantine();
  const { sync, retry } = useSourceActions();
  const failing = (sources ?? []).filter((s) => s.status === "error");
  if (!failing.length && !quarantine.isError && !quarantine.data?.length) return null;
  return (
    <Card id="needs-h" title="Needs you" className="mt-6">
      {!!failing.length && <FailingSources sources={failing} onSync={(id) => sync.mutate({ id, key: newKey() })} busyId={sync.isPending ? sync.variables?.id : null} />}
      {quarantine.isError ? <ErrorState what="quarantine" onRetry={() => quarantine.refetch()} /> : !!quarantine.data?.length && (
        <section aria-label="Quarantine">
          <QuarantineList items={quarantine.data} names={names} onRetry={(id) => retry.mutate({ id, key: newKey() })} retrying={retry.isPending ? retry.variables?.id : null} />
        </section>
      )}
    </Card>
  );
}

function ConnectedSources() {
  const sources = useSources();
  const docs = useDocuments({});
  const pro = useFeature("sharepoint");
  const { sync, pause, remove } = useSourceActions();
  const { counts, bands } = useSourceTallies(docs.data);
  const setPaused = (id: string, paused: boolean) => {
    const name = sources.data?.find((s) => s.id === id)?.name ?? "Source";
    void undoable({
      pending: paused ? `Pausing ${name}…` : `Resuming ${name}…`,
      done: paused ? `${name} paused. Its documents stay searchable.` : `${name} resumed`,
      run: () => pause.mutateAsync({ id, paused, key: newKey() }),
      undo: () => pause.mutateAsync({ id, paused: !paused, key: newKey() }),
    }).catch(() => {});
  };
  return (
    <Card id="flow-h" flush title="Connected sources" aside="Read-only" className="mt-6">
      {sources.isPending || docs.isPending ? <div className="px-5"><LoadingRows rows={6} pitch="h-14" /></div> : sources.isError ? <ErrorState what="sources" onRetry={() => sources.refetch()} /> : (
        <SourceFlow sources={sources.data} docCounts={counts} bands={bands} proEnabled={pro.enabled} busyId={sync.isPending ? sync.variables?.id : null}
          onSync={(id) => sync.mutate({ id, key: newKey() })} onPause={setPaused} onRemove={(id) => remove.mutate({ id, key: newKey() })} />
      )}
    </Card>
  );
}

/** History, folded: read when something looks wrong. */
function RecentRuns({ names }: { names: Record<string, string> }) {
  const runs = useRuns();
  const running = runs.data?.some((r) => !r.finishedAt);
  const note = running ? "Running…" : runs.data ? `Last ${runs.data.length}` : undefined;
  return (
    <section aria-label="Recent runs" className="mt-6">
      <Disclosure title={<span className="text-section font-semibold">Recent runs</span>} aside={note}>
        {runs.isPending ? <LoadingRows rows={6} pitch="h-11" /> : runs.isError ? <ErrorState what="runs" onRetry={() => runs.refetch()} />
          : !runs.data.length ? <EmptyState>No scans yet. They appear here once a source is read.</EmptyState>
          : <RunsTable runs={[...runs.data].sort(runningFirst)} names={names} />}
      </Disclosure>
    </section>
  );
}

/** Is everything being read, and what failed? */
function SourcesAdmin() {
  const sources = useSources();
  const quarantined = useQuarantine().data?.length ?? 0;
  const [adding, setAdding] = useState(false);
  const [uploading, setUploading] = useState(false);
  const canUpload = useCanEditMetadata();
  const names = useMemo(() => Object.fromEntries((sources.data ?? []).map((s) => [s.id, s.name])), [sources.data]);
  return (
    <Canvas>
      <PageHeader title="Sources" subline={findingOf(sources.data, quarantined)} actions={<>
        {canUpload && <Button variant="outline" onClick={() => setUploading(true)}><Upload />Upload files</Button>}
        <Button variant="primary" onClick={() => setAdding(true)}><FolderPlus />Add folder</Button>
      </>} />
      <AddFolder open={adding} onOpenChange={setAdding} />
      <UploadSheet open={uploading} onOpenChange={setUploading} />
      <SourceStats />
      <NeedsYou names={names} />
      <ConnectedSources />
      {sources.data && <SourceAccess sources={sources.data} />}
      <RecentRuns names={names} />
    </Canvas>
  );
}
