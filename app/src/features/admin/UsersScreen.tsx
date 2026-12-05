"use client";
import { useState } from "react";
import { toast } from "ravennight/src/components/molecules/shared/toast";
import { newKey, useDeleteUser, usePeople, usePeoplePages, useUpdateRoles } from "@/features/hooks";
import type { Person, Role } from "@/lib/api/types";
import { Plus } from "lucide-react";
import { Button, HoldButton, Reveal, Spinner } from "@/ui/atoms";
import { Disclosure, ErrorState, LoadMore, LoadingRows, PageHeader, Segmented, Modal } from "@/ui/cells";
import { RoleEditor, UserTable } from "@/ui/organisms/Admin";
import { DepartmentBoard, OrgChart } from "@/ui/organisms/People";
import { Canvas } from "@/ui/templates/ShellLayout";
import { AddPerson } from "./AddPerson";
import { PlacementEditor } from "./PlacementEditor";
import { RecoverAccess } from "./RecoverAccess";
import { SecretsOnce, type Secrets } from "./SecretsOnce";

/** Erases an account (GDPR art. 17). The server refuses to delete the last admin. */
function DeleteUser({ person, onDeleted }: { person: Person; onDeleted: () => void }) {
  const remove = useDeleteUser();
  const confirm = () => remove.mutateAsync({ id: person.id, key: newKey() }).then(
    () => { toast.success(`${person.name}'s account was deleted`); onDeleted(); },
    (e: Error) => { toast.error(e.message); throw e; },
  );
  return (
    <div className="flex flex-col gap-2">
      <span className="text-body font-medium">Delete account</span>
      <p className="text-small text-muted">Erases their sign-in, sessions and preferences. Audit records stay under an anonymous id.</p>
      <HoldButton variant="outline" className="self-start" doneLabel="Deleted" onConfirm={confirm}>Hold to delete</HoldButton>
    </div>
  );
}

const VIEWS = [{ value: "tree", label: "Tree" }, { value: "departments", label: "Departments" }, { value: "rows", label: "Rows" }] as const;
type View = (typeof VIEWS)[number]["value"];
const CHARTS = { tree: OrgChart, departments: DepartmentBoard };

/** The tree and the departments need everyone at once; the rows read page by page. */
function Everyone({ view, onEdit }: { view: keyof typeof CHARTS; onEdit: (p: Person) => void }) {
  const { data, isPending, isError, refetch } = usePeople();
  const Chart = CHARTS[view];
  if (isPending) return <LoadingRows rows={4} pitch="h-24" />;
  if (isError) return <ErrorState what="people" onRetry={() => refetch()} />;
  return <Chart people={data} onEdit={onEdit} />;
}

function PeopleRows({ onEdit }: { onEdit: (p: Person) => void }) {
  const { data, isPending, isError, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } = usePeoplePages();
  if (isPending) return <LoadingRows rows={6} pitch="h-16" />;
  if (isError) return <ErrorState what="people" onRetry={() => refetch()} />;
  return (
    <>
      <UserTable people={data} onEdit={onEdit} />
      <LoadMore loaded={data.length} hasMore={!!hasNextPage} loading={isFetchingNextPage} onLoadMore={() => void fetchNextPage()} />
    </>
  );
}

type RolesProps = { person: Person; onClose: () => void; onSecrets: (secrets: Secrets) => void };

function SaveRoles({ person, roles, onClose }: { person: Person; roles: Role[]; onClose: () => void }) {
  const update = useUpdateRoles();
  const save = () => update.mutate({ id: person.id, roles, key: newKey() }, {
    onSuccess: () => { toast.success(`Roles updated for ${person.name}`); onClose(); },
    onError: () => toast.error("Couldn't save the roles. Nothing was changed; try again."),
  });
  return (
    <div className="sticky bottom-0 z-20 flex flex-wrap items-center justify-end gap-2 border-t border-rule bg-surface px-6 py-4">
      {!roles.length && <p className="w-full text-small text-[var(--pill-warning-ink)]">Pick at least one role. To remove access, delete the account instead.</p>}
      <Button variant="ghost" onClick={onClose}>Cancel</Button>
      <Button variant="primary" disabled={!roles.length || update.isPending} onClick={save}>{update.isPending && <Spinner className="text-on-primary" />}Save roles</Button>
    </div>
  );
}

/** One person: their team and roles in view; recovering and deleting the account folded away. */
function PersonSettings({ person, onClose, onSecrets }: RolesProps) {
  const [roles, setRoles] = useState<Role[]>(person.roles);
  return (
    <>
      <PlacementEditor person={person} />
      <RoleEditor roles={roles} onChange={setRoles} />
      <div className="border-t border-rule px-6 py-2">
        <Disclosure title="Account">
          <div className="flex flex-col gap-6 py-2">
            <RecoverAccess person={person} onSecrets={onSecrets} />
            <DeleteUser person={person} onDeleted={onClose} />
          </div>
        </Disclosure>
      </div>
      <SaveRoles person={person} roles={roles} onClose={onClose} />
    </>
  );
}

/* Screen 9: Users ---------------------------------------------------------------------------------- */
export function UsersScreen() {
  const { data } = usePeople();
  const [view, setView] = useState<View>("tree");
  const [adding, setAdding] = useState(false);
  const [secrets, setSecrets] = useState<Secrets | null>(null);
  const [editing, setEditing] = useState<Person | null>(null);
  const active = data?.filter((p) => p.isActive).length ?? 0;
  const close = () => setEditing(null);

  return (
    <Canvas>
      <PageHeader
        title="Users"
        actions={<Button variant="primary" onClick={() => setAdding(true)}><Plus />Add person</Button>}
        subline={data ? `${data.length} people, ${active} active. Answers only ever come from documents a person can already open in the source.` : "Who can ask, edit and approve."}
      />
      <div className="mt-2 max-w-xl">
        <Disclosure title={<span className="text-muted">How people sign in</span>}>
          <p className="text-muted">Local accounts: a password, plus a code from an authenticator app for administrators, auditors and curators.</p>
        </Disclosure>
      </div>
      <div className="mt-4 flex justify-end"><Segmented label="View" value={view} onChange={setView} options={[...VIEWS]} /></div>
      <Reveal of={view} className="mt-6">
        {view === "rows" ? <PeopleRows onEdit={setEditing} /> : <Everyone view={view} onEdit={setEditing} />}
      </Reveal>

      <AddPerson open={adding} onOpenChange={setAdding} />
      <Modal open={!!secrets} onOpenChange={(o) => !o && setSecrets(null)} title="New access" description="They must choose their own password the next time they sign in.">
        {secrets && <SecretsOnce secrets={secrets} onDone={() => setSecrets(null)} />}
      </Modal>
      <Modal open={!!editing} onOpenChange={(o) => !o && close()} title={editing ? `Roles for ${editing.name}` : ""} description={editing?.email}>
        {editing && <PersonSettings key={editing.id} person={editing} onClose={close} onSecrets={(s) => { close(); setSecrets(s); }} />}
      </Modal>
    </Canvas>
  );
}
