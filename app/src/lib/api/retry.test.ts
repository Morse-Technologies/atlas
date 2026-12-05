import { expect, test } from "vitest";
import { ApiError } from "./http";
import { shouldRetryWrite } from "./retry";

test("a refused write is not sent again", () => {
  for (const status of [403, 409, 422, 499]) expect(shouldRetryWrite(0, new ApiError(status, "no"))).toBe(false);
});

test("a write that may not have arrived is sent again twice at most", () => {
  for (const error of [new ApiError(500, "boom"), new TypeError("network")]) {
    expect([0, 1, 2].map((failures) => shouldRetryWrite(failures, error))).toEqual([true, true, false]);
  }
});
