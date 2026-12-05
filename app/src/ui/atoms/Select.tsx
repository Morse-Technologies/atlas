"use client";
import { Children, isValidElement, type ReactNode } from "react";
import { Select as RnSelect, type SelectOption } from "ravennight/src/components/atoms/Select";

type SelectProps = {
  id?: string;
  value: string | number;
  onChange: (event: { target: { value: string } }) => void;
  disabled?: boolean;
  /** `<option>` elements, as for a native select. */
  children: ReactNode;
  /** Size classes of the former native select: the library sizes its own trigger. */
  className?: string;
};

function toOptions(children: ReactNode): SelectOption[] {
  return Children.toArray(children)
    .filter((child) => isValidElement<{ value: string | number; children: ReactNode }>(child))
    .map(({ props }) => ({ value: String(props.value), label: Children.toArray(props.children).join("") }));
}

/** The Ravens Night select behind the `<option>` API Atlas screens already use. */
export function Select({ id, value, onChange, disabled, children }: SelectProps) {
  return (
    <RnSelect id={id} disabled={disabled} value={String(value)} options={toOptions(children)}
      onChange={(next) => onChange({ target: { value: next } })} />
  );
}
