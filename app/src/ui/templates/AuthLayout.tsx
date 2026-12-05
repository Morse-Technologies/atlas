import Link from "next/link";
import type { ReactNode } from "react";
import { AuthFrame } from "ravennight/src/components/templates/AppFrame";
import { demo } from "@/lib/demo";
import { Halftone, Mark, Motion } from "@/ui/atoms";

/** Sign-in and setup: the form on the left, a piece of the real product on the right (hidden on phones). */
export function AuthLayout({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  const brand = (
    <>
      <Mark className="size-7" />
      <span className="text-section font-medium">Atlas</span>
      {demo && <span className="text-body text-muted">{demo.brand}</span>}
    </>
  );
  const showcase = aside && (
    <>
      <Halftone />
      <div className="rn-surface-container absolute right-10 bottom-10 left-10 max-w-[420px] animate-enter rounded-card px-5 py-4 text-body [animation-delay:200ms]">{aside}</div>
    </>
  );
  return (
    <>
      <AuthFrame brand={brand} aside={showcase} footer={<p>Runs on your own server. Documents never leave it. <Link href="/privacy" className="underline hover:text-text">Privacy</Link></p>}>
        {children}
      </AuthFrame>
      <Motion />
    </>
  );
}
