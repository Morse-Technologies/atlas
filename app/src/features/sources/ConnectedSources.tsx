"use client";
import { useMemo } from "react";
import { newKey, undoable, useDocuments, useFeature, useSourceActions, useSources } from "@/features/hooks";
import { Card, ErrorState, LoadingRows } from "@/ui/cells";
import { SourceFlow } from "@/ui/organisms/Sources";
import { tallySources } from "./tallies";

type Pause = ReturnType<typeof useSourceActions>["pause"];

/** Pauses or resumes a source at once, and offers to undo it. */
function pauseWithUndo(pause: Pause, { id, name, paused }: { id: string; name: string; paused: boolean }) {
  void undoable({
    pending: paused ? `Pausing ${name}…` : `Resuming ${name}…`,
    done: paused ? `${name} paused. Its documents stay searchable.` : `${name} resumed`,
    run: () => pause.mutateAsync({ id, paused, key: newKey() }),
    undo: () => pause.mutateAsync({ id, paused: !paused, key: newKey() }),
  }).catch(() => {}); // `undoable` has already told the person
}

export function ConnectedSources() {
  const sources = useSources();
  const docs = useDocuments({});
  return (
    <Card id="flow-h" flush title="Connected sources" aside="Read-only" className="mt-6">
      {sources.isPending || docs.isPending ? <div className="px-5"><LoadingRows rows={6} pitch="h-14" /></div>
        : sources.isError ? <ErrorState what="sources" onRetry={() => sources.refetch()} />
        : <Flow />}
    </Card>
  );
}

function Flow() {
  const sources = useSources().data ?? [];
  const docs = useDocuments({}).data;
  const pro = useFeature("sharepoint");
  const { sync, pause, remove } = useSourceActions();
  const { counts, bands } = useMemo(() => tallySources(docs ?? []), [docs]);
  const setPaused = (id: string, paused: boolean) => pauseWithUndo(pause, { id, paused, name: sources.find((s) => s.id === id)?.name ?? "Source" });
  return (
    <SourceFlow sources={sources} docCounts={counts} bands={bands} proEnabled={pro.enabled} busyId={sync.isPending ? sync.variables?.id : null}
      onSync={(id) => sync.mutate({ id, key: newKey() })} onPause={setPaused} onRemove={(id) => remove.mutate({ id, key: newKey() })} />
  );
}
