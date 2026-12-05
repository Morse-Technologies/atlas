import type { BandKind, Document } from "@/lib/api/types";

/** Documents per source, and the kind most of them are: the colour of the source's mark. */
export function tallySources(docs: readonly Document[]) {
  const bySource = new Map<string, Map<BandKind, number>>();
  for (const { sourceId, band } of docs) {
    const kinds = bySource.get(sourceId) ?? new Map<BandKind, number>();
    bySource.set(sourceId, kinds.set(band, (kinds.get(band) ?? 0) + 1));
  }
  const counts: Record<string, number> = {};
  const bands: Record<string, BandKind> = {};
  for (const [id, kinds] of bySource) {
    const mostFirst = [...kinds].sort((a, b) => b[1] - a[1]);
    counts[id] = mostFirst.reduce((sum, [, n]) => sum + n, 0);
    bands[id] = mostFirst[0][0];
  }
  return { counts, bands };
}
