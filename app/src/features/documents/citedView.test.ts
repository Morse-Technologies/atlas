import { describe, expect, it } from "vitest";
import type { Document } from "@/lib/api/types";
import { citedFile, citedHighlight, citedView } from "./citedView";

const view = (query: string) => citedView(new URLSearchParams(query));
const doc = { previewUrl: "now.pdf", currentVersionId: "v2", versions: [{ id: "v1", previewUrl: "before.pdf" }, { id: "v2", previewUrl: "now.pdf" }] } as Document;

describe("the cited view", () => {
  it("opens the first page unless the address names one", () => {
    expect(view("").page).toBe(1);
    expect(view("page=3").page).toBe(3);
  });

  it("marks a passage only when all four sides arrive", () => {
    expect(citedHighlight(view("cite=2&hl=1,2,3,4"), "norm")).toMatchObject({ page: 1, x: 1, y: 2, w: 3, h: 4, label: "Source [2]" });
    expect(citedHighlight(view("hl=1,2,3"), "norm")).toBeUndefined();
    expect(citedHighlight(view("hl=1,2,3,4,5"), "norm")).toBeUndefined();
  });

  it("shows an earlier revision only when it is not the current one", () => {
    expect(citedFile(doc, "v1").preview).toBe("before.pdf");
    expect(citedFile(doc, "v2").earlier).toBeUndefined();
    expect(citedFile(doc, "gone").preview).toBe("now.pdf");
  });
});
