import { Button as RnButton, type ButtonProps as RnButtonProps } from "ravennight/src/components/atoms/Button";
import {
  childrenLayout, rnButtonClassName, type ButtonSize, type ButtonStyle,
} from "ravennight/src/components/atoms/Buttons/buttonChrome";
import { cn } from "@/lib/cn";

export const RN_STYLES = {
  primary: "primary", secondary: "secondary", outline: "light", ghost: "tertiary", danger: "danger",
} as const satisfies Record<string, ButtonStyle>;

type Variant = keyof typeof RN_STYLES;
export type Look = { variant?: Variant; size?: ButtonSize | "icon" };

export const rnSize = (size: Look["size"] = "md"): ButtonSize => (size === "icon" ? "sm" : size);

export function buttonClasses(className?: string) {
  return cn("shrink-0 whitespace-nowrap [&_svg]:size-4 [&_svg]:shrink-0", className);
}

/** The button look for a link. A class cannot set the library's data-style, so ravennight.css colours these. */
export function buttonStyles({ variant, size }: { variant: "primary" | "outline" | "ghost"; size?: Look["size"] }) {
  const layout = childrenLayout(rnSize(size), "medium", size === "icon");
  return cn(rnButtonClassName({ layout }), buttonClasses(), `rn-link-${variant}`);
}

export type ButtonProps = Omit<RnButtonProps, "style" | "size" | "iconOnly" | "rounded"> & Look;

/** The Ravens Night button behind the `variant` names Atlas screens use. */
export function Button({ className, variant = "secondary", size, ...props }: ButtonProps) {
  return (
    <RnButton {...props} style={RN_STYLES[variant]} size={rnSize(size)} iconOnly={size === "icon"}
      className={buttonClasses(className)} />
  );
}
