import type { Answer, Citation, Document } from "@/lib/api/types";

/** The saved chat followed by the answers of this visit that it does not hold yet. */
export function joinAnswers(saved: readonly Answer[], thisVisit: readonly Answer[]): Answer[] {
  const savedIds = new Set(saved.map((a) => a.id));
  return [...saved, ...thisVisit.filter((a) => !savedIds.has(a.id))];
}

/** Every document the chat names, as a source or as a nearby suggestion, once each. */
export function namedDocumentIds(answers: readonly Answer[], streaming: readonly Citation[]): string[] {
  const cited = [...answers.flatMap((a) => a.citations), ...streaming].map((c) => c.documentId);
  return [...new Set([...cited, ...answers.flatMap((a) => a.nearby)])].sort();
}

/** The revision that was cited, which may no longer be the current one. */
export function citedRevision(doc: Document, versionId: string): string {
  const version = doc.versions.find((v) => v.id === versionId) ?? doc.versions.find((v) => v.id === doc.currentVersionId);
  return version?.revision ?? "n/a";
}

/** Opens the viewer on the cited revision, page and passage. */
export function viewerHref(c: Citation, conversationId?: string): string {
  const box = c.bbox ? `&hl=${c.bbox.x},${c.bbox.y},${c.bbox.w},${c.bbox.h}` : "";
  const from = conversationId ? `&from=${conversationId}` : "";
  return `/documents/${c.documentId}?page=${c.page}&cite=${c.n}&v=${c.versionId}${box}${from}`;
}
