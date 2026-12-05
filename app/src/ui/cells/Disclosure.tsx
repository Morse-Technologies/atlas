import { Disclosure as RnDisclosure } from "ravennight/src/components/molecules/Disclosure";
import type { ComponentProps } from "react";

/** What few people need, folded away under its title. Never boxed: it already sits on a surface. */
export function Disclosure(props: Omit<ComponentProps<typeof RnDisclosure>, "appearance">) {
  return <RnDisclosure appearance="plain" {...props} />;
}
