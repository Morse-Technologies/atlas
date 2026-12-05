import { describe, expect, it } from "vitest";
import { MAX_ZOOM, MIN_ZOOM, stepZoom } from "./zoom";

describe("stepZoom", () => {
  it("lands exactly on both limits", () => {
    expect(stepZoom(stepZoom(1, -1), -1)).toBe(MIN_ZOOM);
    expect([1, 2, 3, 4, 5].reduce((zoom) => stepZoom(zoom, 1), 1)).toBe(MAX_ZOOM);
  });
});
