"use client";
import { FolderPlus, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { useCanEditMetadata, useDocuments, useIsAdmin, useMe, useQuarantine, useRuns, useSources } from "@/features/hooks";
import { fmtAgo, fmtNum, plural } from "@/lib/format";
import type { IngestionRun, Source } from "@/lib/api/types";
import { Button } from "@/ui/atoms";
import { Disclosure, EmptyState, ErrorState, LoadingRows, PageHeader, StatLine } from "@/ui/cells";
import { AddFolder } from "./AddFolder";
import { UploadSheet } from "./UploadSheet";
import { SourceAccess } from "./SourceAccess";
import { ConnectedSources } from "./ConnectedSources";
import { NeedsYou } from "./NeedsYou";
import { RunsTable } from "@/ui/organisms/Sources";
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
  const names = useMemo(() => Object.fromEntries((sources.data ?? []).map((s) => [s.id, s.name])), [sources.data]);
  return (
    <Canvas>
      <PageHeader title="Sources" subline={findingOf(sources.data, quarantined)} actions={<AddActions />} />
      <SourceStats />
      <NeedsYou names={names} />
      <ConnectedSources />
      {sources.data && <SourceAccess sources={sources.data} />}
      <RecentRuns names={names} />
    </Canvas>
  );
}

/** Adding a folder or files, each in its sheet. */
function AddActions() {
  const [adding, setAdding] = useState(false);
  const [uploading, setUploading] = useState(false);
  const canUpload = useCanEditMetadata();
  return (
    <>
      {canUpload && <Button variant="outline" onClick={() => setUploading(true)}><Upload />Upload files</Button>}
      <Button variant="primary" onClick={() => setAdding(true)}><FolderPlus />Add folder</Button>
      <AddFolder open={adding} onOpenChange={setAdding} />
      <UploadSheet open={uploading} onOpenChange={setUploading} />
    </>
  );
}
