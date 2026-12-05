import { describe, expect, it } from "vitest";
import type { Person } from "@/lib/api/types";
import { byDepartment, NO_DEPARTMENT, orgTree, reportsThrough } from "./orgTree";

const person = (id: string, managerId: string | null, department = "IT") => ({ id, name: id, managerId, department }) as Person;
const staff = [person("cal", "bea"), person("bea", "ada"), person("ada", null), person("zoe", null, "")];

describe("orgTree", () => {
  it("nests each person under their manager", () => {
    const [ada, zoe] = orgTree(staff);
    expect(ada.reports[0].reports[0].person.id).toBe("cal");
    expect(zoe.reports).toEqual([]);
  });

  it("heads a tree with someone whose manager is not in the list", () => {
    expect(orgTree([person("cal", "gone")]).map((n) => n.person.id)).toEqual(["cal"]);
  });

  it("knows who reports through whom, and survives a loop", () => {
    expect(reportsThrough(staff, "cal", "ada")).toBe(true);
    expect(reportsThrough(staff, "ada", "cal")).toBe(false);
    expect(reportsThrough([person("a", "b"), person("b", "a")], "a", "c")).toBe(false);
  });

  it("groups by department with the highest rank first", () => {
    const groups = byDepartment(staff);
    expect(groups.map((g) => g.name)).toEqual(["IT", NO_DEPARTMENT]);
    expect(groups[0].people.map((p) => p.id)).toEqual(["ada", "bea", "cal"]);
  });
});
