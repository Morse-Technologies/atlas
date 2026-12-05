import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api";
import { setupMessage, signInMessage } from "./failures";

describe("what a failed sign-in says", () => {
  it("answers every refusal of credentials alike", () => {
    expect(signInMessage(new ApiError(401, "locked"), "wrong")).toBe("wrong");
    expect(signInMessage(new Error("Invalid credentials"), "wrong")).toBe("wrong");
  });

  it("passes on what is wrong with a request, and hides a server fault", () => {
    expect(signInMessage(new ApiError(499, "too many tries"), "wrong")).toBe("too many tries");
    expect(signInMessage(new ApiError(500, "stack"), "wrong")).toMatch(/couldn't be reached/);
  });

  it("says when setup is already done, and reads a 401 as a wrong code", () => {
    expect(setupMessage(new ApiError(409, "x"))).toMatch(/already set up/);
    expect(setupMessage(new ApiError(401, "x"))).toMatch(/code isn't right/);
  });
});
