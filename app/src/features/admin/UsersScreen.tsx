"use client";
import { useState } from "react";
import { usePeople, usePeoplePages } from "@/features/hooks";
import type { Person } from "@/lib/api/types";
import { Plus } from "lucide-react";
import { Button, Reveal } from "@/ui/atoms";
import { Disclosure, ErrorState, LoadMore, LoadingRows, PageHeader, Segmented, Modal } from "@/ui/cells";
import { UserTable } from "@/ui/organisms/Admin";
import { DepartmentBoard, OrgChart } from "@/ui/organisms/People";
import { Canvas } from "@/ui/templates/ShellLayout";
import { AddPerson } from "./AddPerson";
import { PersonSettings } from "./PersonSettings";
import { SecretsOnce, type Secrets } from "./SecretsOnce";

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

/** Which person is being edited, and the access just made for one. */
function usePersonWindows() {
  const [secrets, setSecrets] = useState<Secrets | null>(null);
  const [editing, setEditing] = useState<Person | null>(null);
  const showSecrets = (made: Secrets) => { setEditing(null); setSecrets(made); };
  return { secrets, editing, edit: setEditing, closeEditor: () => setEditing(null), closeSecrets: () => setSecrets(null), showSecrets };
}

function PersonWindows({ secrets, editing, closeEditor, closeSecrets, showSecrets }: ReturnType<typeof usePersonWindows>) {
  return (
    <>
      <Modal open={!!secrets} onOpenChange={(o) => !o && closeSecrets()} title="New access" description="They must choose their own password the next time they sign in.">
        {secrets && <SecretsOnce secrets={secrets} onDone={closeSecrets} />}
      </Modal>
      <Modal open={!!editing} onOpenChange={(o) => !o && closeEditor()} title={editing ? `Roles for ${editing.name}` : ""} description={editing?.email}>
        {editing && <PersonSettings key={editing.id} person={editing} onClose={closeEditor} onSecrets={showSecrets} />}
      </Modal>
    </>
  );
}

function UsersHeader() {
  const { data } = usePeople();
  const [adding, setAdding] = useState(false);
  const active = data?.filter((p) => p.isActive).length ?? 0;
  return (
    <>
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
      <AddPerson open={adding} onOpenChange={setAdding} />
    </>
  );
}

/** Who can do what, and where each person sits. */
export function UsersScreen() {
  const [view, setView] = useState<View>("tree");
  const windows = usePersonWindows();
  return (
    <Canvas>
      <UsersHeader />
      <div className="mt-4 flex justify-end"><Segmented label="View" value={view} onChange={setView} options={[...VIEWS]} /></div>
      <Reveal of={view} className="mt-6">
        {view === "rows" ? <PeopleRows onEdit={windows.edit} /> : <Everyone view={view} onEdit={windows.edit} />}
      </Reveal>
      <PersonWindows {...windows} />
    </Canvas>
  );
}
