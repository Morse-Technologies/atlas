import { expect, test } from "vitest";
import type { Answer, Citation, Document } from "@/lib/api/types";
import { citedRevision, joinAnswers, namedDocumentIds, viewerHref } from "./answers";

const citation = { n: 1, documentId: "d1", versionId: "v1", page: 4 } as Citation;
const answer = (id: string, nearby: string[] = []) => ({ id, citations: [citation], nearby }) as unknown as Answer;

test("an answer already saved is not shown a second time", () => {
  expect(joinAnswers([answer("a")], [answer("a"), answer("b")]).map((a) => a.id)).toEqual(["a", "b"]);
});

test("each named document is listed once", () => {
  expect(namedDocumentIds([answer("a", ["d2"]), answer("b")], [citation])).toEqual(["d1", "d2"]);
  expect(namedDocumentIds([], [])).toEqual([]);
});

test("a citation keeps pointing at the revision it quoted", () => {
  const doc = { currentVersionId: "v2", versions: [{ id: "v1", revision: "3" }, { id: "v2", revision: "4" }] } as unknown as Document;
  expect(citedRevision(doc, "v1")).toBe("3");
  expect(citedRevision(doc, "gone")).toBe("4");
  expect(viewerHref(citation, "c9")).toBe("/documents/d1?page=4&cite=1&v=v1&from=c9");
});
