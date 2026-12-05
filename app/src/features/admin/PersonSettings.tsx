"use client";
import { useState } from "react";
import { toast } from "ravennight/src/components/molecules/shared/toast";
import { newKey, useDeleteUser, useUpdateRoles } from "@/features/hooks";
import type { Person, Role } from "@/lib/api/types";
import { Button, HoldButton, Spinner } from "@/ui/atoms";
import { Disclosure } from "@/ui/cells";
import { RoleEditor } from "@/ui/organisms/Admin";
import { PlacementEditor } from "./PlacementEditor";
import { RecoverAccess } from "./RecoverAccess";
import type { Secrets } from "./SecretsOnce";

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

type Props = { person: Person; onClose: () => void; onSecrets: (secrets: Secrets) => void };

/** One person: their team and roles in view; recovering and deleting the account folded away. */
export function PersonSettings({ person, onClose, onSecrets }: Props) {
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
