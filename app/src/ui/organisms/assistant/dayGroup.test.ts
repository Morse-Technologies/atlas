import { describe, expect, it } from "vitest";
import { clockNow } from "@/lib/clock";
import { MS_PER_DAY } from "@/lib/format";
import { dayGroup } from "./dayGroup";

const daysAgo = (days: number) => dayGroup(new Date(clockNow().getTime() - days * MS_PER_DAY).toISOString());

describe("dayGroup", () => {
  it("changes heading exactly at one, two and seven days", () => {
    expect([0.9, 1.1, 2.1, 6.9, 7.1].map(daysAgo)).toEqual(["Today", "Yesterday", "This week", "This week", "Earlier"]);
  });
});
