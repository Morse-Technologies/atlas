"use client";
import { useRouter } from "next/navigation";
import { toast } from "ravennight/src/components/molecules/shared/toast";
import type { FormEvent } from "react";
import { useChangePassword, useMe } from "@/features/hooks";
import { HOME_PATH } from "@/lib/edition";
import { Button, Spinner } from "@/ui/atoms";
import { AuthLayout } from "@/ui/templates/AuthLayout";
import { PasswordFields, usePasswordDraft } from "./passwords";

/** First sign-in of an account whose password someone else set: the only thing the server allows is choosing a new one. */
export function ForcedPasswordScreen() {
  const draft = usePasswordDraft();
  const { submit, pending } = useFirstPasswordChange();
  const onSubmit = (e: FormEvent) => { e.preventDefault(); submit(draft.change); };
  return (
    <AuthLayout>
      <h1 className="text-title font-medium">Choose your password</h1>
      <p className="mt-1 text-body text-muted">The password you were given works once. Choose one only you know to continue.</p>
      <form className="mt-7 flex flex-col gap-4" onSubmit={onSubmit}>
        <PasswordFields draft={draft} currentLabel="Password you were given" autoFocus />
        <Button type="submit" variant="primary" size="lg" disabled={!draft.ready || pending}>
          {pending && <Spinner className="text-on-primary" />}Continue
        </Button>
      </form>
    </AuthLayout>
  );
}

function useFirstPasswordChange() {
  const router = useRouter();
  const { refetch } = useMe();
  const change = useChangePassword();
  const submit = (input: ReturnType<typeof usePasswordDraft>["change"]) => change.mutate(input, {
    // The cached "me" still says the change is pending; refresh it before the shell looks at it again.
    onSuccess: async () => { await refetch(); router.replace(HOME_PATH); },
    onError: (e: Error) => toast.error(e.message),
  });
  return { submit, pending: change.isPending };
}
