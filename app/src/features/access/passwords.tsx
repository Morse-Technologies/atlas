"use client";
import { useState } from "react";
import { Input } from "@/ui/atoms";
import { Field } from "@/ui/cells";

export const MIN_PASSWORD_LENGTH = 12;

/** The two fields of a password change, and whether they are enough to send it. */
export function usePasswordDraft() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const ready = !!current && next.length >= MIN_PASSWORD_LENGTH;
  const clear = () => { setCurrent(""); setNext(""); };
  return { current, setCurrent, next, setNext, ready, clear, change: { currentPassword: current, newPassword: next } };
}

type PasswordFieldsProps = { draft: ReturnType<typeof usePasswordDraft>; currentLabel: string; autoFocus?: boolean };

export function PasswordFields({ draft, currentLabel, autoFocus }: PasswordFieldsProps) {
  return (
    <>
      <Field label={currentLabel}>
        {({ id }) => <Input id={id} type="password" autoFocus={autoFocus} value={draft.current} onChange={(e) => draft.setCurrent(e.target.value)} autoComplete="current-password" />}
      </Field>
      <NewPasswordField value={draft.next} onChange={draft.setNext} />
    </>
  );
}

function NewPasswordField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const tooShort = value.length > 0 && value.length < MIN_PASSWORD_LENGTH;
  return (
    <Field label="New password" help={`At least ${MIN_PASSWORD_LENGTH} characters.`} error={tooShort ? `Use at least ${MIN_PASSWORD_LENGTH} characters.` : undefined}>
      {({ id, describedBy, invalid }) => <Input id={id} type="password" value={value} onChange={(e) => onChange(e.target.value)} autoComplete="new-password" aria-describedby={describedBy} aria-invalid={invalid} />}
    </Field>
  );
}
