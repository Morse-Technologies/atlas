"use client";
import { Copy } from "lucide-react";
import { useState, type ReactNode } from "react";
import { FolderPicker } from "@/features/sources/FolderPicker";
import { UploadFiles } from "@/features/sources/UploadFiles";
import type { SetupInput } from "@/lib/api";
import { Button, Input } from "@/ui/atoms";
import { Field, Segmented } from "@/ui/cells";
import { MIN_PASSWORD_LENGTH } from "./passwords";
import type { SetupForm } from "./setupForm";
import { CODE_LENGTH, CodeInput } from "./shared";

type StepProps = { form: SetupForm; set: (patch: Partial<SetupForm>) => void };

function StepTitle({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h1 className="text-title font-medium">{title}</h1>
      <p className="mt-1 text-body text-muted">{children}</p>
    </>
  );
}

export function AccountStep({ form: { account }, set }: StepProps) {
  const edit = (patch: Partial<SetupInput>) => set({ account: { ...account, ...patch } });
  return (
    <>
      <StepTitle title="Create the administrator account">This account manages people, sources and settings.</StepTitle>
      <div className="mt-6 flex flex-col gap-4">
        <Field label="Organization">{({ id }) => <Input id={id} value={account.orgName} onChange={(e) => edit({ orgName: e.target.value })} autoComplete="organization" />}</Field>
        <Field label="Full name">{({ id }) => <Input id={id} value={account.name} onChange={(e) => edit({ name: e.target.value })} autoComplete="name" />}</Field>
        <Field label="Work email">{({ id }) => <Input id={id} type="email" value={account.email} onChange={(e) => edit({ email: e.target.value })} autoComplete="email" />}</Field>
        <AdminPasswordField value={account.password} onChange={(password) => edit({ password })} />
      </div>
    </>
  );
}

function AdminPasswordField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const missing = value && value.length < MIN_PASSWORD_LENGTH ? MIN_PASSWORD_LENGTH - value.length : 0;
  return (
    <Field label="Password" help={`At least ${MIN_PASSWORD_LENGTH} characters.`} error={missing ? `${missing} more characters.` : undefined}>
      {({ id, describedBy, invalid }) => <Input id={id} type="password" value={value} onChange={(e) => onChange(e.target.value)} autoComplete="new-password" aria-describedby={describedBy} aria-invalid={invalid} />}
    </Field>
  );
}

/** The shared secret inside an otpauth:// address. */
const secretOf = (uri: string) => (URL.canParse(uri) ? (new URL(uri).searchParams.get("secret") ?? "") : "");

/** Shows the secret to put in an authenticator app, then asks for its first code, which also signs the administrator in. */
export function SecondFactorStep({ form, busy, onCode }: { form: SetupForm; busy: boolean; onCode: (code: string) => void }) {
  const [code, setCode] = useState("");
  return (
    <>
      <StepTitle title="Add the second factor">Add this key to an authenticator app on your phone, then enter the {CODE_LENGTH}-digit code it shows.</StepTitle>
      <div className="mt-6 flex flex-col gap-3">
        <SecretKey uri={form.totpUri} />
        <label htmlFor="otp" className="mt-3 text-body font-medium">Verification code</label>
        <CodeInput value={code} onChange={setCode} onComplete={onCode} />
        <p id="otp-help" className="text-small text-muted">{busy ? "Signing in…" : "Keep the key safe. If you lose your phone, the person who runs the server can reset it."}</p>
      </div>
    </>
  );
}

function SecretKey({ uri }: { uri: string }) {
  const secret = secretOf(uri);
  return (
    <>
      <div className="flex items-center justify-between gap-3 rounded-card bg-raised px-4 py-3">
        <code className="text-body font-medium tracking-wider break-all">{secret}</code>
        <Button variant="ghost" size="icon" onClick={() => navigator.clipboard?.writeText(secret)} aria-label="Copy the key"><Copy /></Button>
      </div>
      <a href={uri} className="text-small text-muted underline">On your phone? Open it in your authenticator</a>
    </>
  );
}

export function SourceStep({ form, set }: StepProps) {
  return (
    <>
      <StepTitle title="Where are your documents?">Atlas reads them where they are and never moves or changes them.</StepTitle>
      <Segmented className="mt-6" label="Source kind" value={form.kind} onChange={(kind) => set({ kind, check: "idle" })}
        options={[{ value: "folder", label: "Network folder" }, { value: "upload", label: "Upload files" }]} />
      {form.kind === "folder" ? <FolderPicker folder={form.folder} check={form.check} checkDetail={form.checkDetail} onChange={set} /> : <UploadFiles files={form.files} onChange={(files) => set({ files })} />}
    </>
  );
}
