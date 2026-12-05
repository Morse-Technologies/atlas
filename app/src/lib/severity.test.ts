import { describe, expect, it } from "vitest";
import type { Alert, Severity } from "@/lib/api/types";
import { bySeverity } from "./severity";

const alert = (severity: Severity) => ({ severity }) as Alert;

describe("bySeverity", () => {
  it("puts the worst first", () => {
    expect(["low", "high", "medium"].map((s) => alert(s as Severity)).sort(bySeverity).map((a) => a.severity)).toEqual(["high", "medium", "low"]);
  });
});
