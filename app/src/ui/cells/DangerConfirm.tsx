"use client";
import { Button, HoldButton } from "@/ui/atoms";
import { dangerHold } from "@/ui/atoms/HoldButton";

type Props = { warning: string; holdLabel: string; doneLabel: string; onConfirm: () => void | Promise<unknown>; onKeep: () => void };

/** The last step before something is gone for good: what happens, a button to hold, and the way back. */
export function DangerConfirm({ warning, holdLabel, doneLabel, onConfirm, onKeep }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-body text-muted">{warning}</p>
      <div className="flex flex-wrap gap-2">
        <HoldButton className={dangerHold} doneLabel={doneLabel} onConfirm={onConfirm}>{holdLabel}</HoldButton>
        <Button variant="ghost" onClick={onKeep}>Keep it</Button>
      </div>
    </div>
  );
}
