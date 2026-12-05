"use client";
import { copyText } from "@/lib/clipboard";
import { ChevronRight, Copy } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "ravennight/src/components/molecules/shared/toast";
import type { AuditEvent, Document, Person, PersonName, Role } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { fmtDate, fmtTime } from "@/lib/format";
import { auditDetailText, labelOfAction, roleInfo, rolesToOffer } from "@/lib/labels";
import { Ago, Avatar, Button, Checkbox, Mark, Pill } from "@/ui/atoms";
import { Disclosure, EmptyState, WithDocChips } from "@/ui/cells";

/* Audit log ------------------------------------------------------------------------------------- */
function Actor({ person }: { person: PersonName | null | undefined }) {
  if (!person) return <span className="flex min-w-0 items-center gap-2 text-muted"><Mark className="size-5" />Atlas</span>;
  return <span className="flex min-w-0 items-center gap-2"><Avatar name={person.name} size={20} /><span className="truncate">{person.name}</span></span>;
}

type EventProps = { event: AuditEvent; people: Map<string, PersonName>; docs: Document[] };

/** One line per event; the whole text, the subject and the chain hash show when it is opened. */
function AuditRow({ event, people, docs }: EventProps) {
  const detail = auditDetailText(event.detail);
  const line = (
    <span className="grid min-w-0 grid-cols-[52px_minmax(0,1fr)] items-center gap-x-4 gap-y-1 font-normal md:grid-cols-[52px_180px_190px_minmax(0,1fr)]">
      <span className="text-small text-muted num" suppressHydrationWarning>{fmtTime(event.at)}</span>
      <Actor person={event.actorId ? people.get(event.actorId) : null} />
      <span className="truncate max-md:col-start-2">{labelOfAction(event.action)}</span>
      <span className="truncate text-muted max-md:col-start-2">{detail}</span>
    </span>
  );
  return (
    <li>
      <Disclosure title={line}>
        <AuditDetails event={event} detail={detail} docs={docs} />
      </Disclosure>
    </li>
  );
}

function AuditDetails({ event, detail, docs }: Pick<EventProps, "event" | "docs"> & { detail: string }) {
  const copyHash = () => void copyText(event.hash).then((done) => toast(done ? "Hash copied" : "Couldn't copy the hash."));
  return (
    <div className="flex flex-col items-start gap-2 md:pl-[68px]">
      <p className="max-w-[80ch] break-words"><WithDocChips text={detail} docs={docs} /></p>
      <p className="text-small break-all text-muted num">Event {event.id} · {event.subject}</p>
      <Button variant="outline" onClick={copyHash} aria-label={`Copy hash of event ${event.id}`}>
        <Copy />{event.hash.slice(0, 8)}…
      </Button>
    </div>
  );
}

function byDay(events: AuditEvent[]) {
  const days = new Map<string, AuditEvent[]>();
  for (const event of events) {
    const day = fmtDate(event.at);
    days.set(day, [...(days.get(day) ?? []), event]);
  }
  return days;
}

/** Events as they happened, newest first, under the day they belong to. */
export function AuditDays({ events, people, docs }: { events: AuditEvent[]; people: Map<string, PersonName>; docs: Document[] }) {
  if (!events.length) return <EmptyState>No events match this filter.</EmptyState>;
  const days = byDay(events);
  return (
    <div className="flex flex-col gap-8">
      {[...days].map(([day, own]) => (
        <section key={day} aria-label={day}>
          <h2 className="mb-1 text-small font-medium text-muted" suppressHydrationWarning>{day}</h2>
          <ul className="flex flex-col divide-y divide-rule">{own.map((e) => <AuditRow key={e.id} event={e} people={people} docs={docs} />)}</ul>
        </section>
      ))}
    </div>
  );
}

/* Users ------------------------------------------------------------------------------------------ */
const USER_GRID = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 md:grid-cols-[minmax(0,2fr)_140px_minmax(0,2fr)_120px_16px]";

function UserRow({ person, onEdit }: { person: Person; onEdit: (p: Person) => void }) {
  return (
    <button type="button" onClick={() => onEdit(person)} aria-label={`Edit roles for ${person.name}`}
      className={cn(USER_GRID, "w-full cursor-pointer rounded-control px-2 row-pad text-left hover:bg-raised", !person.isActive && "text-muted")}>
      <span className="flex min-w-0 items-center gap-3">
        <Avatar name={person.name} hue={person.hue} size={32} className={cn(!person.isActive && "grayscale")} />
        <span className="min-w-0">
          <span className="block truncate text-body font-medium">{person.name}</span>
          <span className="block truncate text-small text-muted">{person.email}</span>
        </span>
      </span>
      <span className="hidden truncate text-body md:block">{person.department}</span>
      <span className="col-span-2 flex flex-wrap gap-1.5 md:col-span-1">
        {person.roles.map((r) => <Pill key={r} tone="neutral">{roleInfo[r].label}</Pill>)}
        {!person.isActive && <Pill tone="warning">Deactivated</Pill>}
      </span>
      <span className="hidden text-small text-muted md:block">{person.isActive && person.lastActiveAt ? <Ago iso={person.lastActiveAt} /> : "n/a"}</span>
      <ChevronRight aria-hidden className="size-4 justify-self-end text-muted max-md:col-start-2 max-md:row-start-1" />
    </button>
  );
}

export function UserTable({ people, onEdit }: { people: Person[]; onEdit: (p: Person) => void }) {
  return (
    <>
      <div aria-hidden className={cn(USER_GRID, "hidden h-[var(--head-height)] border-b border-border px-2 text-[length:var(--head-text)] font-semibold text-muted md:grid")}>
        <span>Person</span><span>Department</span><span>Roles</span><span>Last active</span><span />
      </div>
      <ul className="divide-y divide-rule">
        {people.map((p) => <li key={p.id}><UserRow person={p} onEdit={onEdit} /></li>)}
      </ul>
    </>
  );
}

export function RoleEditor({ roles, onChange }: { roles: Role[]; onChange: (r: Role[]) => void }) {
  return (
    <fieldset className="flex flex-col">
      <legend className="sr-only">Roles</legend>
      {rolesToOffer(roles).map((r) => (
        <div key={r} className="flex items-start gap-3 border-b border-rule px-6 py-4 last:border-0">
          <Checkbox id={`role-${r}`} checked={roles.includes(r)} aria-describedby={`role-${r}-help`}
            onCheckedChange={(v) => onChange(v ? [...roles, r] : roles.filter((x) => x !== r))} className="mt-0.5" />
          <label htmlFor={`role-${r}`} className="text-body">
            <span className="font-medium">{roleInfo[r].label}</span>
            <span id={`role-${r}-help`} className="block text-small text-muted">{roleInfo[r].help}</span>
          </label>
        </div>
      ))}
    </fieldset>
  );
}

/* Settings: a label column beside a panel ---------------------------------------------------------- */
export function SettingsSection({ title, description, children, aside }: { title: string; description: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-rule py-8 first:border-t-0 first:pt-2 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:gap-10" aria-label={title}>
      <div className="lg:pt-1.5">
        <h2 className="text-section font-medium">{title}</h2>
        <p className="mt-1 text-body text-muted">{description}</p>
        {aside}
      </div>
      <div className="flex min-w-0 flex-col gap-6">{children}</div>
    </section>
  );
}

export function SwitchRow({ title, description, control, badge }: { title: string; description: ReactNode; control: ReactNode; badge?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-6">
      <div>
        <p className="flex items-center gap-2 text-body font-medium">{title}{badge}</p>
        <p className="mt-0.5 text-body text-muted">{description}</p>
      </div>
      <div className="pt-0.5">{control}</div>
    </div>
  );
}
