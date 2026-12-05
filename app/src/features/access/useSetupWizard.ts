"use client";
import { useRouter } from "next/navigation";
import { toast } from "ravennight/src/components/molecules/shared/toast";
import { useRef, useState } from "react";
import { newKey } from "@/features/hooks";
import { folderName } from "@/features/sources/FolderPicker";
import { ApiError, api, type SetupInput } from "@/lib/api";
import { setupMessage } from "./failures";
import { uploadOutcome } from "./setupFinish";
import { EMPTY_FORM, type SetupForm } from "./setupForm";
import { useAttempt } from "./useAttempt";

const STEP = { account: 0, secondFactor: 1, source: 2 } as const;

/** The setup wizard: administrator, then second factor, then first source. */
export function useSetupWizard() {
  const [step, setStep] = useState<number>(STEP.account);
  const [form, setForm] = useState(EMPTY_FORM);
  const set = (patch: Partial<SetupForm>) => setForm((f) => ({ ...f, ...patch }));
  const attempt = useAttempt();
  const run = async (work: () => Promise<void>) => { if (await attempt.run(work, setupMessage)) attempt.release(); };
  const createAdmin = useCreateAdmin(form.account);
  const goToSources = useGoToSources();
  return {
    step, form, set, busy: attempt.busy, error: attempt.error,
    createAdmin: () => run(async () => { set({ totpUri: await createAdmin() }); setStep(STEP.secondFactor); }),
    signIn: (code: string) => run(async () => { await signInAs(form.account, code); setStep(STEP.source); }),
    finish: () => run(async () => goToSources(await addFirstSource(form))),
  };
}

export type SetupWizard = ReturnType<typeof useSetupWizard>;

/** One key per attempt to create the administrator, so a retry cannot create two. */
function useCreateAdmin(account: SetupInput) {
  const key = useRef<string>(undefined);
  return async () => {
    key.current ??= newKey(); // made on click, not while rendering: the key is random
    return (await api.setup(account, key.current)).totpUri;
  };
}

async function signInAs(account: SetupInput, code: string) {
  const challenge = await api.login(account.email, account.password);
  await api.verifyLogin(challenge.challengeId, challenge.needsCode ? code : undefined);
}

/** Adds the folder or uploads the files, and answers with what to announce. */
async function addFirstSource(form: SetupForm) {
  if (form.kind === "upload") return uploadFirstFiles(form.files);
  await api.createSource({ name: folderName(form.folder), kind: "folder", location: form.folder.trim() });
  return "Atlas is indexing your first source";
}

async function uploadFirstFiles(files: File[]) {
  const outcome = uploadOutcome(await api.uploadFiles(files, newKey()));
  if (!outcome.ok) throw new ApiError(422, outcome.message); // shown as it is by setupMessage
  return outcome.message;
}

function useGoToSources() {
  const router = useRouter();
  return (title: string) => {
    toast.success(title, { description: "You can ask as soon as the first documents are in. Progress is on Sources." });
    router.push("/sources");
  };
}
