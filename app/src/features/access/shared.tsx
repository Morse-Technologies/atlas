"use client";
import { CodeSlots } from "ravennight/src/components/molecules/CodeSlots";

export const CODE_LENGTH = 6;

/** The line under the mark: what Atlas promises. */
export const Caption = <p>Every answer points to the page it came from: <span className="font-medium">document, revision, section, page.</span></p>;

/** The boxes for the one-time code. Calls onComplete as soon as the last digit is typed. */
export function CodeInput({ value, onChange, onComplete }: { value: string; onChange: (v: string) => void; onComplete: (v: string) => void }) {
  return (
    <CodeSlots id="otp" autoFocus length={CODE_LENGTH} value={value} onChange={onChange} onComplete={onComplete} aria-describedby="otp-help" />
  );
}
