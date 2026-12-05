"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LogIn } from "lucide-react";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { safeNext } from "@/lib/auth";
import { demo } from "@/lib/demo";
import { Button, Input, Spinner } from "@/ui/atoms";
import { Field } from "@/ui/cells";
import { AuthLayout } from "@/ui/templates/AuthLayout";
import { codeMessage, signInMessage } from "./failures";
import { Caption, CODE_LENGTH, CodeInput } from "./shared";
import { useAttempt } from "./useAttempt";

type Credentials = { email: string; password: string };
const NO_CREDENTIALS: Credentials = { email: "", password: "" };
const WRONG_CREDENTIALS = "That email and password don't match. Check them and try again.";

/** Sign in: password, then a one-time code. */
export function LoginScreen() {
  const [credentials, setCredentials] = useState(NO_CREDENTIALS);
  const signIn = useSignIn();
  const step = signIn.challengeId ? "code" : "password";
  const fillDemo = (account: Credentials) => { setCredentials(account); signIn.setError(null); };
  return (
    <AuthLayout aside={Caption}>
      <div key={step} className="animate-enter">
        {step === "password"
          ? <PasswordStep credentials={credentials} onChange={setCredentials} signIn={signIn} />
          : <CodeStep email={credentials.email} signIn={signIn} />}
      </div>
      <DemoHint step={step} onFill={fillDemo} />
      <p className="mt-8 text-body text-muted">First time on this server? <Link href="/setup" className="text-text underline">Set up Atlas</Link></p>
    </AuthLayout>
  );
}

/** Completes sign-in. The server sets the session cookie; the app then loads the page it was heading to. */
function useFinishSignIn() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  return async (challengeId: string, code?: string) => {
    await api.verifyLogin(challengeId, code);
    router.replace(safeNext(next));
  };
}

function useSignIn() {
  const finish = useFinishSignIn();
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const attempt = useAttempt();
  const submitPassword = async ({ email, password }: Credentials) => {
    if (!email.trim() || !password) return attempt.setError("Enter your email and password.");
    const done = await attempt.run(async () => {
      const challenge = await api.login(email.trim(), password);
      if (challenge.needsCode) setChallengeId(challenge.challengeId);
      else await finish(challenge.challengeId);
    }, (err) => signInMessage(err, WRONG_CREDENTIALS));
    if (done) attempt.release();
  };
  // a good code leaves this screen, so the button stays busy until it does
  const submitCode = (code: string) => attempt.run(() => finish(challengeId ?? "", code), codeMessage);
  const back = () => { setChallengeId(null); attempt.setError(null); };
  return { ...attempt, challengeId, submitPassword, submitCode, back };
}

type SignIn = ReturnType<typeof useSignIn>;
type PasswordStepProps = { credentials: Credentials; onChange: (credentials: Credentials) => void; signIn: SignIn };

function PasswordStep({ credentials, onChange, signIn }: PasswordStepProps) {
  const submit = (e: FormEvent) => { e.preventDefault(); void signIn.submitPassword(credentials); };
  return (
    <>
      <h1 className="text-title font-medium">Sign in to Atlas</h1>
      <p className="mt-1 text-body text-muted">Atlas only shows answers from documents you can already open.</p>
      <form onSubmit={submit} className="mt-7 flex flex-col gap-4" noValidate>
        <Field label="Email">{({ id }) => <Input id={id} type="email" autoComplete="username" autoFocus value={credentials.email} onChange={(e) => onChange({ ...credentials, email: e.target.value })} />}</Field>
        <RevealablePassword value={credentials.password} onChange={(password) => onChange({ ...credentials, password })} error={signIn.error} />
        <Button type="submit" variant="primary" size="lg" className="mt-2" disabled={signIn.busy}>
          {signIn.busy ? <Spinner className="text-on-primary" /> : <LogIn />}Continue
        </Button>
      </form>
    </>
  );
}

type RevealableProps = { value: string; onChange: (value: string) => void; error: string | null };

/** A password that can be shown, and that warns about Caps Lock. */
function RevealablePassword({ value, onChange, error }: RevealableProps) {
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  return (
    <Field label="Password" error={error ?? undefined} help={caps ? "Caps Lock is on." : undefined}>{({ id, describedBy, invalid }) => (
      <div className="relative">
        <Input id={id} type={show ? "text" : "password"} autoComplete="current-password" value={value} onChange={(e) => onChange(e.target.value)}
          onKeyUp={(e) => setCaps(e.getModifierState("CapsLock"))} onBlur={() => setCaps(false)} className="pr-11" aria-describedby={describedBy} aria-invalid={invalid} />
        <Button variant="ghost" size="icon" onClick={() => setShow((v) => !v)} aria-pressed={show} aria-label={show ? "Hide password" : "Show password"}
          className="!absolute top-1/2 right-1 -translate-y-1/2">
          {show ? <EyeOff /> : <Eye />}
        </Button>
      </div>
    )}</Field>
  );
}

function CodeStep({ email, signIn }: { email: string; signIn: SignIn }) {
  const [code, setCode] = useState("");
  const submit = async (value: string) => { if (!(await signIn.submitCode(value))) setCode(""); };
  const submitForm = (e: FormEvent) => { e.preventDefault(); if (code.length === CODE_LENGTH) void submit(code); };
  return (
    <>
      <h1 className="text-title font-medium">Enter your code</h1>
      <p className="mt-1 text-body text-muted">Open the authenticator for {email.trim().toLowerCase()} and enter the {CODE_LENGTH}-digit code.</p>
      <form onSubmit={submitForm} className="mt-7 flex flex-col gap-3">
        <label htmlFor="otp" className="text-body font-medium">Verification code</label>
        <CodeInput value={code} onChange={setCode} onComplete={submit} />
        <p id="otp-help" className={signIn.error ? "text-small text-negative" : "text-small text-muted"}>{signIn.error ?? "The code changes every 30 seconds."}</p>
        <CodeActions busy={signIn.busy} complete={code.length >= CODE_LENGTH} onBack={signIn.back} />
      </form>
    </>
  );
}

function CodeActions({ busy, complete, onBack }: { busy: boolean; complete: boolean; onBack: () => void }) {
  return (
    <div className="mt-2 flex items-center gap-2">
      <Button type="submit" variant="primary" size="lg" className="flex-1" disabled={busy || !complete}>
        {busy ? <Spinner className="text-on-primary" /> : <LogIn />}Sign in
      </Button>
      <Button variant="ghost" size="lg" onClick={onBack}>Back</Button>
    </div>
  );
}

function DemoHint({ step, onFill }: { step: "password" | "code"; onFill: (credentials: Credentials) => void }) {
  const account = demo?.account;
  if (!account) return null;
  if (step === "code") return <p className="mt-5 rounded-card bg-raised px-3.5 py-2.5 text-small text-muted">Demo code: <span className="text-text num">{account.code}</span></p>;
  return (
    <button type="button" onClick={() => onFill({ email: account.email, password: account.password })}
      className="mt-5 flex w-full items-center justify-between gap-3 rounded-card border border-dashed border-control px-3.5 py-2.5 text-left text-small text-muted transition-[border-color,color] duration-[var(--dur-1)] hover:border-accent hover:text-text">
      <span>Demo: fill in the demo account <span className="text-text">{account.email}</span></span>
      <ArrowRight className="size-4 flex-none" />
    </button>
  );
}
