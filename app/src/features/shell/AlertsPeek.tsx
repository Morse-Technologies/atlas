"use client";
import Link from "next/link";
import { useDocuments } from "@/features/hooks";
import type { Alert, Document } from "@/lib/api";
import { bySeverity } from "@/lib/severity";
import { DocChip, SeverityPill } from "@/ui/cells";

const PEEKED_ALERTS = 4;

/** Mounted only once the pointer rests on Alerts, so the documents it names are not read on every screen. */
export function AlertsPeek({ alerts }: { alerts: Alert[] }) {
  const { data: docs = [] } = useDocuments({});
  const open = alerts.filter((a) => a.status === "open").sort(bySeverity);
  return (
    <div>
      <div className="flex items-baseline justify-between px-1 pb-2">
        <span className="text-body font-medium">Open alerts</span>
        <Link href="/alerts" className="text-small text-muted hover:text-text">View all {open.length}</Link>
      </div>
      <ul className="flex flex-col">
        {open.slice(0, PEEKED_ALERTS).map((a) => <PeekedAlert key={a.id} alert={a} doc={docs.find((d) => d.id === a.documentIds[0])} />)}
      </ul>
    </div>
  );
}

function PeekedAlert({ alert, doc }: { alert: Alert; doc?: Document }) {
  return (
    <li>
      <Link href={`/alerts?id=${alert.id}`} className="flex items-start gap-2 rounded-control px-1.5 py-2 hover:bg-raised">
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-body">{alert.title}</span>
          {doc && <DocChip doc={doc} className="mt-1" />}
        </span>
        <SeverityPill severity={alert.severity} />
      </Link>
    </li>
  );
}
