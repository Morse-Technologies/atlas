"use client";
import { Checkbox as RnCheckbox } from "ravennight/src/components/atoms/Checkbox";
import { Switch as RnSwitch } from "ravennight/src/components/atoms/Switch";

type ToggleProps = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
  className?: string;
};

/** Ravens Night toggles without their own label: Atlas rows label them. */
export function Switch({ onCheckedChange, ...props }: ToggleProps) {
  return <RnSwitch {...props} label="" onChange={onCheckedChange} />;
}

export function Checkbox({ onCheckedChange, ...props }: ToggleProps) {
  return <RnCheckbox {...props} label="" onChange={onCheckedChange} />;
}
