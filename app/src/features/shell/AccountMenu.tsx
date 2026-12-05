"use client";
import { useQueryClient } from "@tanstack/react-query";
import { KeyRound, LogOut, ShieldCheck, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "ravennight/src/components/molecules/shared/toast";
import { PasswordFields, usePasswordDraft } from "@/features/access/passwords";
import { newKey, useChangePassword, useDeleteMe } from "@/features/hooks";
import { api } from "@/lib/api";
import { Button, HoldButton } from "@/ui/atoms";
import { Modal } from "@/ui/cells";

/** Ends the session and forgets cached data, so the next account starts clean. */
function useSignOut() {
  const router = useRouter();
  const qc = useQueryClient();
  // The server ends the session and clears the cookie; if it can't be reached the person still leaves this screen.
  return () => { api.logout().catch(() => undefined).finally(() => { qc.clear(); router.replace("/login"); }); };
}

/** The account menu items plus the sheet that confirms deleting your own account. */
export function useAccountMenu() {
  const router = useRouter();
  const leave = useSignOut();
  const [deleting, setDeleting] = useState(false);
  const [changing, setChanging] = useState(false);
  const items = [
    { label: "Change password", icon: <KeyRound />, onClick: () => setChanging(true) },
    { label: "Privacy", icon: <ShieldCheck />, onClick: () => router.push("/privacy") },
    { label: "Delete my account", icon: <Trash2 />, tone: "danger" as const, onClick: () => setDeleting(true) },
    "separator" as const,
    { label: "Sign out", icon: <LogOut />, onClick: leave },
  ];
  const sheet = (
    <>
      <ChangePasswordSheet open={changing} onOpenChange={setChanging} />
      <DeleteMeSheet open={deleting} onOpenChange={setDeleting} onDeleted={leave} />
    </>
  );
  return { items, sheet };
}

function DeleteMeSheet({ open, onOpenChange, onDeleted }: { open: boolean; onOpenChange: (o: boolean) => void; onDeleted: () => void }) {
  const remove = useDeleteMe();
  const confirm = () => remove.mutateAsync(newKey()).then(onDeleted, (e: Error) => { toast.error(e.message); throw e; });
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Delete my account" description="This can't be undone.">
      <div className="flex flex-col gap-4 p-6 text-body">
        <p>Your sign-in, sessions and preferences are erased. Audit records stay, under an anonymous id, for the period your organization keeps them.</p>
        <HoldButton variant="outline" doneLabel="Deleted" onConfirm={confirm}>Hold to delete my account</HoldButton>
      </div>
    </Modal>
  );
}

function ChangePasswordSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const change = useChangePassword();
  const draft = usePasswordDraft();
  const done = () => { toast.success("Password changed. Your other sessions were signed out."); draft.clear(); onOpenChange(false); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    change.mutate(draft.change, { onSuccess: done, onError: (err: Error) => toast.error(err.message) });
  };
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Change password" description="You stay signed in here; other devices are signed out.">
      <form className="flex flex-col gap-4 p-6" onSubmit={submit}>
        <PasswordFields draft={draft} currentLabel="Current password" />
        <Button type="submit" variant="primary" disabled={!draft.ready || change.isPending}>Change password</Button>
      </form>
    </Modal>
  );
}
