import { fmtAgo, fmtWhen } from "@/lib/format";

/** "4 min ago", with the exact moment on hover. */
export function Ago({ iso, className }: { iso: string; className?: string }) {
  return <time dateTime={iso} title={fmtWhen(iso)} className={className} suppressHydrationWarning>{fmtAgo(iso)}</time>;
}
