"use client";
import { TableFrame, TableLine } from "ravennight/src/components/organisms/TableFrame";
import { Ellipsis, Pause, Play, RefreshCw, Trash2, TriangleAlert } from "lucide-react";
import { useState } from "react";
import type { BandKind, IngestionRun, QuarantineItem, Source } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { fmtNum } from "@/lib/format";
import { quarantineAdvice } from "@/lib/labels";
import { Ago, Button, HoldButton, Pill, type Tone } from "@/ui/atoms";
import { DangerConfirm, Menu, Modal, SourceStatus } from "@/ui/cells";

/** What removing a source does, said where the action is. */
export const REMOVE_NOTE = "Atlas stops reading this folder and forgets its documents. The folder itself is not touched.";

const kindLabel: Record<Source["kind"], string> = { folder: "Network folder", sharepoint: "SharePoint", erp_sql: "ERP database", upload: "Uploads" };

/* Both tables sit flush inside a card, which already draws the surface; on a phone their rows stack. */
const FLUSH = "stack-rows !border-0 !bg-transparent !shadow-none";
const count = (key: string, header: string) => ({ key, header, className: "w-[88px] text-right" });
const SOURCE_COLUMNS = [
  { key: "source", header: "Source" }, { key: "status", header: "Status" }, { key: "documents", header: "Documents", className: "text-right" },
  { key: "sync", header: "Last sync" }, { key: "actions", header: <span className="sr-only">Actions</span> },
];
const RUN_COLUMNS = [
  { key: "source", header: "Source" }, { key: "finished", header: "Finished" }, count("found", "Found"), count("indexed", "Indexed"),
  count("unchanged", "Unchanged"), count("failed", "Failed"), { key: "duration", header: "Duration (0–5 min)", className: "w-[28%]" },
];

type SourceActions = {
  onSync: (id: string) => void; onPause: (id: string, paused: boolean) => void; onRemove: (id: string) => void;
};

function SourceName({ source, locked, band }: { source: Source; locked: boolean; band: BandKind }) {
  const colour = locked || source.status === "paused" ? "muted" : band;
  return (
    <div className="flex min-w-0 items-stretch gap-3">
      <span aria-hidden className="w-1 flex-none rounded-full" style={{ background: `var(--band-${colour}, var(--control))` }} />
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="truncate font-medium">{source.name}</span>
          {source.pro && <Pill>Pro</Pill>}
        </div>
        <div className="truncate text-small text-muted">{locked ? "Included in Atlas Pro." : `${kindLabel[source.kind]}, ${source.location}`}</div>
      </div>
    </div>
  );
}

type RowProps = { source: Source; locked: boolean; busy: boolean; actions: SourceActions; onAskRemove: () => void };

/** Sync is the everyday action; pausing and removing wait in the menu. */
function SourceButtons({ source, locked, busy, actions, onAskRemove }: RowProps) {
  const paused = source.status === "paused";
  const pause = { label: paused ? "Resume" : "Pause", icon: paused ? <Play /> : <Pause />, onClick: () => actions.onPause(source.id, !paused) };
  const remove = { label: "Remove source…", icon: <Trash2 />, tone: "danger" as const, onClick: onAskRemove };
  const items = [...(locked ? [] : [pause]), ...(source.kind === "upload" ? [] : [remove])];
  return (
    <div className="flex items-center justify-end gap-1.5">
      <HoldButton variant="outline" holdMs={500} doneLabel="Synced" onConfirm={() => actions.onSync(source.id)} disabled={busy || paused || locked} aria-label={`Sync ${source.name} now`}>
        <RefreshCw />Sync
      </HoldButton>
      {!!items.length && <Menu trigger={<Button variant="ghost" size="icon" aria-label={`More actions for ${source.name}`}><Ellipsis /></Button>} items={items} />}
    </div>
  );
}

function RemoveSource({ source, onClose, onRemove }: { source: Source; onClose: () => void; onRemove: (id: string) => void }) {
  return (
    <Modal open onOpenChange={(open) => !open && onClose()} title={`Remove ${source.name}`} description={source.location}>
      <div className="p-6">
        <DangerConfirm warning={REMOVE_NOTE} holdLabel="Hold to remove" doneLabel="Removed" onKeep={onClose} onConfirm={() => { onRemove(source.id); onClose(); }} />
      </div>
    </Modal>
  );
}

type FlowProps = SourceActions & {
  sources: Source[]; docCounts: Record<string, number>; bands: Record<string, BandKind>; busyId?: string | null; proEnabled: boolean;
};

/** One row per source: what it is, its state, how much it holds, when it last synced, and what you can do. */
export function SourceFlow({ sources, docCounts, bands, busyId, proEnabled, ...actions }: FlowProps) {
  const [removing, setRemoving] = useState<Source | null>(null);
  return (
    <>
      <TableFrame label="Connected sources" caption="Sources Atlas reads from" className={FLUSH} columns={SOURCE_COLUMNS}>
        <tbody>
          {sources.map((s) => {
            const locked = s.pro && !proEnabled;
            return (
              <TableLine key={s.id}>
                {/* takes the spare width and truncates, so a long location never pushes the table out */}
                <td className="md:w-full md:max-w-0"><SourceName source={s} locked={locked} band={bands[s.id] ?? "procedure"} /></td>
                <td data-label="Status"><SourceStatus status={locked ? "paused" : s.status} /></td>
                <td data-label="Documents" className="text-right num">{fmtNum(docCounts[s.id] ?? 0)}</td>
                <td data-label="Last sync" className="whitespace-nowrap text-muted">{s.lastSyncAt ? <Ago iso={s.lastSyncAt} /> : "Never"}</td>
                <td><SourceButtons source={s} locked={locked} busy={busyId === s.id} actions={actions} onAskRemove={() => setRemoving(s)} /></td>
              </TableLine>
            );
          })}
        </tbody>
      </TableFrame>
      {removing && <RemoveSource source={removing} onClose={() => setRemoving(null)} onRemove={actions.onRemove} />}
    </>
  );
}

/** A source that stopped being read, with the reason and the one thing to try. */
export function FailingSources({ sources, onSync, busyId }: { sources: Source[]; onSync: (id: string) => void; busyId?: string | null }) {
  return (
    <ul className="flex flex-col">
      {sources.map((s) => (
        <li key={s.id} className="flex flex-col items-start gap-x-4 gap-y-2 row-pad sm:flex-row">
          <div role="alert" className="w-full min-w-0 flex-1">
            <p className="flex items-center gap-2 text-body font-medium"><TriangleAlert aria-hidden className="size-4 flex-none text-negative" />{s.name} is not being read</p>
            <p className="mt-0.5 text-body break-words text-muted">{s.lastError ?? "Sync failed."}</p>
          </div>
          <HoldButton variant="outline" holdMs={500} doneLabel="Queued" onConfirm={() => onSync(s.id)} disabled={busyId === s.id}>
            <RefreshCw />Try again
          </HoldButton>
        </li>
      ))}
    </ul>
  );
}

/** Recent runs; the duration bar is drawn to exact scale on a shared 0–5 minute axis. */
export function RunsTable({ runs, names }: { runs: IngestionRun[]; names: Record<string, string> }) {
  const axis = 300; // seconds
  return (
    <TableFrame label="Recent runs" caption="Recent ingestion runs" className={FLUSH} tableClassName="md:min-w-[760px]" columns={RUN_COLUMNS}>
        <tbody>
          {runs.map((r) => {
            const secs = r.finishedAt ? (new Date(r.finishedAt).getTime() - new Date(r.startedAt).getTime()) / 1000 : 0;
            return (
              <TableLine key={r.id}>
                <td>{names[r.sourceId]}</td>
                <td data-label="Finished" className="text-muted" aria-live="polite">{r.finishedAt ? <Ago iso={r.finishedAt} /> : "Running…"}</td>
                <td data-label="Found" className="text-right num">{r.discovered}</td>
                <td data-label="Indexed" className="text-right num">{r.indexed}</td>
                <td data-label="Unchanged" className="text-right text-muted num">{r.skipped}</td>
                <td data-label="Failed" className={cn("text-right num", r.failed ? "font-medium text-[var(--pill-negative-ink)] dark:text-negative" : "text-muted")}>{r.failed}</td>
                <td data-label="Duration">
                  <div className="flex items-center gap-3 max-md:w-1/2">
                    <div className="h-1.5 flex-1 rounded-full bg-rule">
                      <div className="h-full origin-left rounded-full bg-text animate-[bar-grow-x_360ms_var(--ease-out)_both]" style={{ width: `${Math.min(secs / axis, 1) * 100}%` }} />
                    </div>
                    <span className="w-12 text-right text-small text-muted num">{secs >= 60 ? `${Math.floor(secs / 60)}m ${Math.round(secs % 60)}s` : `${Math.round(secs)} s`}</span>
                  </div>
                </td>
              </TableLine>
            );
          })}
        </tbody>
    </TableFrame>
  );
}

const reason: Record<QuarantineItem["reason"], [Tone, string]> = {
  encrypted: ["warning", "Encrypted"], corrupt: ["negative", "Corrupt"], unsupported: ["neutral", "Unsupported format"], too_large: ["neutral", "Too large"], hostile: ["negative", "Unsafe file"],
  retries_exhausted: ["warning", "Failed after several tries"],
};

export function QuarantineList({ items, names, onRetry, retrying }: {
  items: QuarantineItem[]; names: Record<string, string>; onRetry: (id: string) => void; retrying?: string | null;
}) {
  return (
    <ul className="flex flex-col">
      {items.map((q) => (
        <li key={q.id} className="flex flex-col items-start gap-x-4 gap-y-2 row-pad sm:flex-row">
          <div className="w-full min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-body font-medium">{q.path.split("/").pop()}</span>
              <Pill tone={reason[q.reason][0]}>{reason[q.reason][1]}</Pill>
            </div>
            <p className="mt-0.5 text-body">{quarantineAdvice[q.reason]}</p>
            <p className="mt-0.5 truncate text-small text-muted">{names[q.sourceId]}, {q.path}, <Ago iso={q.at} /></p>
          </div>
          <HoldButton variant="outline" holdMs={500} doneLabel="Queued" onConfirm={() => onRetry(q.id)} disabled={retrying === q.id}>
            <RefreshCw />Try again
          </HoldButton>
        </li>
      ))}
    </ul>
  );
}
