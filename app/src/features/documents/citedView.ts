import type { BandKind, Document } from "@/lib/api/types";

const BOX_VALUES = 4;

/** What the address asks of the viewer: a page, and the citation of the answer it came from. */
export function citedView(params: URLSearchParams) {
  return {
    page: Number(params.get("page") ?? 1),
    cite: params.get("cite"),
    from: params.get("from"),
    versionId: params.get("v"),
    box: params.get("hl")?.split(",").map(Number),
  };
}

export type CitedView = ReturnType<typeof citedView>;

/** The cited passage to mark, when the address carries a whole box. */
export function citedHighlight({ page, cite, box }: CitedView, band: BandKind) {
  if (box?.length !== BOX_VALUES) return undefined;
  const [x, y, w, h] = box;
  return { page, x, y, w, h, label: `Source [${cite}]`, band };
}

/** The file to show: the cited revision when it is no longer the current one. */
export function citedFile(doc: Document, versionId: string | null) {
  const earlier = doc.versions.find((v) => v.id === versionId && v.id !== doc.currentVersionId);
  return { earlier, preview: earlier ? earlier.previewUrl : doc.previewUrl };
}
