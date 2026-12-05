"use client";
import { newKey, useQuarantine, useSourceActions, useSources } from "@/features/hooks";
import type { Source } from "@/lib/api/types";
import { Card, ErrorState } from "@/ui/cells";
import { FailingSources, QuarantineList } from "@/ui/organisms/Sources";

type Names = { names: Record<string, string> };

/** The id of the row whose action is running. */
const busyId = (action: { isPending: boolean; variables?: { id: string } }) => (action.isPending ? action.variables?.id : null);

/** What is broken comes first: sources that stopped and files Atlas could not read. Absent when there is nothing to do. */
export function NeedsYou({ names }: Names) {
  const sources = useSources().data;
  const quarantine = useQuarantine();
  const failing = (sources ?? []).filter((s) => s.status === "error");
  if (!failing.length && !quarantine.isError && !quarantine.data?.length) return null;
  return (
    <Card id="needs-h" title="Needs you" className="mt-6">
      {!!failing.length && <Failing sources={failing} />}
      <Quarantine names={names} />
    </Card>
  );
}

function Failing({ sources }: { sources: Source[] }) {
  const { sync } = useSourceActions();
  return <FailingSources sources={sources} onSync={(id) => sync.mutate({ id, key: newKey() })} busyId={busyId(sync)} />;
}

function Quarantine({ names }: Names) {
  const quarantine = useQuarantine();
  const { retry } = useSourceActions();
  if (quarantine.isError) return <ErrorState what="quarantine" onRetry={() => quarantine.refetch()} />;
  if (!quarantine.data?.length) return null;
  return (
    <section aria-label="Quarantine">
      <QuarantineList items={quarantine.data} names={names} onRetry={(id) => retry.mutate({ id, key: newKey() })} retrying={busyId(retry)} />
    </section>
  );
}
