"use client";
import { Pencil } from "lucide-react";
import type { Person } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { roleInfo } from "@/lib/labels";
import { byDepartment, orgTree, type OrgNode } from "@/lib/orgTree";
import { Avatar, Pill } from "@/ui/atoms";
import { EmptyState } from "@/ui/cells";

type Edit = (p: Person) => void;

const NOBODY = "No people yet.";
/** Avatar and card size by rank: the head of a line first, then their reports, then everyone below. */
const RANKS = [
  { avatar: "size-14 text-section", card: "md:w-[220px]" },
  { avatar: "size-11 text-body", card: "md:w-[196px]" },
  { avatar: "size-9", card: "md:w-[176px]" },
];

const roleSummary = (p: Person) => p.roles.map((r) => roleInfo[r].label).join(", ");

function PersonCard({ person, rank, onEdit }: { person: Person; rank: number; onEdit: Edit }) {
  const size = RANKS[Math.min(rank, RANKS.length - 1)];
  return (
    <button type="button" onClick={() => onEdit(person)} aria-label={`Edit roles for ${person.name}`} title={roleSummary(person)}
      className={cn("rn-surface-container group relative flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-border p-3 text-left transition-[border-color,transform] duration-[var(--dur-2)] ease-out hover:-translate-y-0.5 hover:border-control md:flex-col md:text-center", size.card, !person.isActive && "text-muted")}>
      <Pencil aria-hidden className="absolute right-2 top-2 size-3.5 text-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" />
      <Avatar name={person.name} size={32} className={cn(size.avatar, !person.isActive && "grayscale")} />
      <span className="min-w-0 max-w-full">
        <span className="block truncate text-body font-semibold">{person.name}</span>
        <span className="block truncate text-small text-muted">{person.department || "No department"}</span>
        {!person.isActive && <Pill tone="warning">Deactivated</Pill>}
      </span>
    </button>
  );
}

/* Tree: who reports to whom. A row of branches on wide screens, an indented list on a phone ----------- */

const BRANCH = "relative flex flex-col gap-3 md:items-center md:gap-0";
/* The connectors: a bar over the siblings and a drop into each card. */
const SIBLING = "md:relative md:px-2 md:pt-6 md:before:absolute md:before:inset-x-0 md:before:top-0 md:before:border-t md:before:border-control md:first:before:left-1/2 md:last:before:right-1/2 md:after:absolute md:after:left-1/2 md:after:top-0 md:after:h-6 md:after:border-l md:after:border-control";
const REPORTS = "ml-6 flex flex-col gap-3 border-l border-control pl-4 md:relative md:ml-0 md:flex-row md:items-start md:justify-center md:gap-0 md:border-l-0 md:pl-0 md:pt-6 md:before:absolute md:before:left-1/2 md:before:top-0 md:before:h-6 md:before:border-l md:before:border-control";

function Branch({ node, rank, onEdit }: { node: OrgNode; rank: number; onEdit: Edit }) {
  return (
    <div className={BRANCH}>
      <PersonCard person={node.person} rank={rank} onEdit={onEdit} />
      {node.reports.length > 0 && (
        <ul aria-label={`Team of ${node.person.name}`} className={REPORTS}>
          {node.reports.map((r) => <li key={r.person.id} className={SIBLING}><Branch node={r} rank={rank + 1} onEdit={onEdit} /></li>)}
        </ul>
      )}
    </div>
  );
}

function Unplaced({ people, onEdit }: { people: Person[]; onEdit: Edit }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-section font-semibold">Not in a reporting line</h2>
      <p className="text-small text-muted">Open a person and choose who they report to.</p>
      <ul className="flex flex-col gap-3 md:flex-row md:flex-wrap">
        {people.map((p) => <li key={p.id}><PersonCard person={p} rank={RANKS.length} onEdit={onEdit} /></li>)}
      </ul>
    </section>
  );
}

export function OrgChart({ people, onEdit }: { people: Person[]; onEdit: Edit }) {
  if (!people.length) return <EmptyState>{NOBODY}</EmptyState>;
  const trees = orgTree(people);
  const lines = trees.filter((n) => n.reports.length);
  const alone = trees.filter((n) => !n.reports.length).map((n) => n.person);
  return (
    <div className="flex flex-col gap-10">
      {lines.map((n) => (
        <div key={n.person.id} className="overflow-x-auto pb-2 pt-1">
          <div className="md:mx-auto md:w-max"><Branch node={n} rank={0} onEdit={onEdit} /></div>
        </div>
      ))}
      {alone.length > 0 && <Unplaced people={alone} onEdit={onEdit} />}
    </div>
  );
}

/* By department: one card per department, highest rank first ---------------------------------------- */

function DepartmentMember({ person, onEdit }: { person: Person; onEdit: Edit }) {
  return (
    <button type="button" onClick={() => onEdit(person)} aria-label={`Edit roles for ${person.name}`} className={cn("flex w-full cursor-pointer items-center gap-3 rounded-control px-2 row-pad text-left hover:bg-raised", !person.isActive && "text-muted")}>
      <Avatar name={person.name} size={32} className={cn(!person.isActive && "grayscale")} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body font-medium">{person.name}</span>
        <span className="block truncate text-small text-muted">{roleSummary(person)}</span>
      </span>
    </button>
  );
}

export function DepartmentBoard({ people, onEdit }: { people: Person[]; onEdit: Edit }) {
  if (!people.length) return <EmptyState>{NOBODY}</EmptyState>;
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {byDepartment(people).map((d) => (
        <section key={d.name} aria-label={d.name} className="rn-surface-container flex min-w-0 flex-col gap-3 rounded-2xl border border-border p-5">
          <h2 className="flex items-baseline justify-between gap-3 text-section font-semibold">{d.name}<span className="text-small font-normal text-muted num">{d.people.length}</span></h2>
          <ul className="flex flex-col divide-y divide-rule">
            {d.people.map((p) => <li key={p.id}><DepartmentMember person={p} onEdit={onEdit} /></li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}
