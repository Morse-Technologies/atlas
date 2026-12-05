"use client";
import { useState } from "react";
import { toast } from "ravennight/src/components/molecules/shared/toast";
import { useCreateUser } from "@/features/hooks";
import { isEmail } from "@/lib/format";
import type { Role } from "@/lib/api/types";
import { Button, Checkbox, Input, Spinner } from "@/ui/atoms";
import { Field, Modal } from "@/ui/cells";
import { RoleEditor } from "@/ui/organisms/Admin";
import { SecretsOnce, type Secrets } from "./SecretsOnce";

/** Roles that cannot sign in without a second factor (the server enforces the same rule). */
const SECOND_FACTOR_ROLES: Role[] = ["admin", "auditor", "curator"];
const requiresSecondFactor = (roles: Role[]) => roles.some((r) => SECOND_FACTOR_ROLES.includes(r));

interface Form { name: string; email: string; roles: Role[]; secondFactor: boolean }
const EMPTY: Form = { name: "", email: "", roles: ["viewer"], secondFactor: false };

type StepProps = { form: Form; edit: (change: Partial<Form>) => void };

function WhoStep({ form, edit }: StepProps) {
  return (
    <div className="flex flex-col gap-4 p-6">
      <Field label="Full name">{({ id }) => <Input id={id} value={form.name} onChange={(e) => edit({ name: e.target.value })} autoComplete="off" autoFocus />}</Field>
      <Field label="Work email">{({ id }) => <Input id={id} type="email" value={form.email} onChange={(e) => edit({ email: e.target.value })} autoComplete="off" />}</Field>
    </div>
  );
}

function PermissionsStep({ form, edit }: StepProps) {
  const locked = requiresSecondFactor(form.roles);
  return (
    <>
      <RoleEditor roles={form.roles} onChange={(roles) => edit({ roles })} />
      <div className="flex items-start gap-3 border-t border-rule px-6 py-4">
        <Checkbox id="second-factor" checked={form.secondFactor || locked} disabled={locked} onCheckedChange={(v) => edit({ secondFactor: v })}
          aria-describedby="second-factor-help" className="mt-0.5" />
        <label htmlFor="second-factor" className="text-body">
          <span className="font-medium">Second factor</span>
          <span id="second-factor-help" className="block text-small text-muted">{locked ? "Required for administrators, auditors and curators." : "An authenticator code at every sign-in."}</span>
        </label>
      </div>
    </>
  );
}

function useCreate(onCreated: (secrets: Secrets) => void) {
  const create = useCreateUser();
  const submit = (form: Form) => create.mutate({ ...form, secondFactor: form.secondFactor || requiresSecondFactor(form.roles) }, {
    onSuccess: (r) => onCreated({ password: r.password, totpUri: r.totpUri }),
    onError: (e: Error) => toast.error(e.message),
  });
  return { submit, creating: create.isPending };
}

/** "Add person" in two steps, who and then what they may do; it reports the secrets the server returned. */
function PersonForm({ onCreated }: { onCreated: (secrets: Secrets) => void }) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [asking, setAsking] = useState<"who" | "permissions">("who");
  const { submit, creating } = useCreate(onCreated);
  const edit = (change: Partial<Form>) => setForm({ ...form, ...change });
  const isWho = asking === "who";
  const ready = isWho ? form.name.trim() !== "" && isEmail(form.email) : form.roles.length > 0;
  const advance = () => { if (!ready) return; if (isWho) setAsking("permissions"); else submit(form); };
  return (
    <form className="flex flex-col" onSubmit={(e) => { e.preventDefault(); advance(); }}>
      {isWho ? <WhoStep form={form} edit={edit} /> : <PermissionsStep form={form} edit={edit} />}
      <div className="sticky bottom-0 z-20 flex items-center gap-2 border-t border-rule bg-surface px-6 py-4">
        <span className="mr-auto text-small text-muted">Step {isWho ? 1 : 2} of 2</span>
        {!isWho && <Button variant="ghost" onClick={() => setAsking("who")}>Back</Button>}
        <Button key={asking} type="submit" variant="primary" disabled={!ready || creating}>
          {creating && <Spinner className="text-on-primary" />}{isWho ? "Continue" : "Create account"}
        </Button>
      </div>
    </form>
  );
}

/** "Add person": creates the account, then shows its one-time secrets until "Done". */
export function AddPerson({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [secrets, setSecrets] = useState<Secrets | null>(null);
  const close = () => { setSecrets(null); onOpenChange(false); };
  return (
    <Modal open={open} onOpenChange={(o) => (o ? onOpenChange(true) : close())} title={secrets ? "Account created" : "Add person"}
      description={secrets ? "They must choose their own password the first time they sign in." : "Atlas makes a one-time password for them."}>
      {secrets ? <SecretsOnce secrets={secrets} onDone={close} /> : <PersonForm onCreated={setSecrets} />}
    </Modal>
  );
}
