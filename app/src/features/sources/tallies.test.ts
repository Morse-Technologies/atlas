import { describe, expect, it } from "vitest";
import type { Document } from "@/lib/api/types";
import { tallySources } from "./tallies";

const doc = (sourceId: string, band: Document["band"]) => ({ sourceId, band }) as Document;

describe("tallySources", () => {
  it("counts each source and takes its most frequent kind, the first seen on a tie", () => {
    const docs = [doc("a", "norm"), doc("a", "manual"), doc("a", "manual"), doc("b", "erp"), doc("b", "norm")];
    expect(tallySources(docs)).toEqual({ counts: { a: 3, b: 2 }, bands: { a: "manual", b: "erp" } });
  });

  it("has nothing to say without documents", () => {
    expect(tallySources([])).toEqual({ counts: {}, bands: {} });
  });
});
