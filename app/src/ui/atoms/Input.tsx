"use client";
import type { ComponentProps } from "react";
import { Input as RnInput } from "ravennight/src/components/atoms/Input";
import { cn } from "@/lib/cn";

type InputProps = Omit<ComponentProps<"input">, "size">;

/** The Ravens Night input with the native `onChange(event)` Atlas screens use. */
export function Input({ className, onChange, placeholder = "", ...props }: InputProps) {
  return (
    <RnInput {...props} placeholder={placeholder} onChange={(_, event) => onChange?.(event)}
      inputClassName={cn("aria-invalid:!border-negative", className)} />
  );
}
