"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, Spinner } from "@/ui/atoms";
import { Steps } from "@/ui/cells";
import { AuthLayout } from "@/ui/templates/AuthLayout";
import { Caption } from "./shared";
import { accountOk, readyToFinish } from "./setupForm";
import { AccountStep, SecondFactorStep, SourceStep } from "./setupSteps";
import { useSetupWizard, type SetupWizard } from "./useSetupWizard";

const STEPS = ["Account", "Sign-in", "Source"];

/** True once an administrator exists: the wizard must not offer to create a second one. */
function useSetupClosed() {
  const [closed, setClosed] = useState(false);
  useEffect(() => { api.setupStatus().then((s) => setClosed(s.setupDone), () => undefined); }, []);
  return closed;
}

export function SetupScreen() {
  const wizard = useSetupWizard();
  const closed = useSetupClosed() && wizard.step === 0;
  if (closed) return <AlreadySetUp />;
  return (
    <AuthLayout aside={Caption}>
      <Steps steps={STEPS} current={wizard.step} />
      <div key={wizard.step} className="mt-8 animate-enter"><CurrentStep wizard={wizard} /></div>
      {wizard.error && <p role="alert" className="mt-4 text-small text-negative">{wizard.error}</p>}
      <WizardActions wizard={wizard} />
    </AuthLayout>
  );
}

function CurrentStep({ wizard: { step, form, set, busy, signIn } }: { wizard: SetupWizard }) {
  if (step === 0) return <AccountStep form={form} set={set} />;
  if (step === 1) return <SecondFactorStep form={form} busy={busy} onCode={signIn} />;
  return <SourceStep form={form} set={set} />;
}

function WizardActions({ wizard: { step, form, busy, createAdmin, finish } }: { wizard: SetupWizard }) {
  const spinner = busy ? <Spinner className="text-on-primary" /> : null;
  return (
    <div className="mt-8 flex items-center justify-between gap-3">
      {step === 0 ? <Link href="/login" className="text-body text-muted hover:text-text">I already have an account</Link> : <span />}
      {step === 0 && <Button variant="primary" size="lg" disabled={!accountOk(form.account) || busy} onClick={createAdmin}>{spinner}Continue<ArrowRight /></Button>}
      {step === 2 && <Button variant="primary" size="lg" disabled={busy || !readyToFinish(form)} onClick={finish}>{spinner}Start indexing</Button>}
    </div>
  );
}

function AlreadySetUp() {
  return (
    <AuthLayout aside={Caption}>
      <h1 className="text-title font-medium">Atlas is already set up</h1>
      <p className="mt-1 text-body text-muted">An administrator exists. Ask them to add you, or sign in.</p>
      <Link href="/login" className="mt-6 inline-block text-body text-text underline">Go to sign in</Link>
    </AuthLayout>
  );
}
