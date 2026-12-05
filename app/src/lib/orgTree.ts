import type { Person } from "@/lib/api/types";

/** A person and the people who report to them. */
export type OrgNode = { person: Person; reports: OrgNode[] };

export type Department = { name: string; people: Person[] };

export const NO_DEPARTMENT = "No department";

const byName = (a: Person, b: Person) => a.name.localeCompare(b.name);

/** The reporting lines as trees. Whoever has no manager in the list heads a tree. */
export function orgTree(people: readonly Person[]): OrgNode[] {
  const listed = new Set(people.map((p) => p.id));
  const reportsOf = (managerId: string | null) => people.filter((p) => p.managerId === managerId).sort(byName);
  const node = (person: Person): OrgNode => ({ person, reports: reportsOf(person.id).map(node) });
  return people.filter((p) => !p.managerId || !listed.has(p.managerId)).sort(byName).map(node);
}

/** The managers above a person, nearest first. It stops if the data holds a loop. */
export function managersOf(people: readonly Person[], id: string): string[] {
  const managerOf = new Map(people.map((p) => [p.id, p.managerId]));
  const chain: string[] = [];
  let next = managerOf.get(id);
  while (next && !chain.includes(next)) {
    chain.push(next);
    next = managerOf.get(next);
  }
  return chain;
}

/** Whether `id` is `above` or reports to them, directly or through others. */
export const reportsThrough = (people: readonly Person[], id: string, above: string) => id === above || managersOf(people, id).includes(above);

/** People grouped by department, the highest in the reporting line first. */
export function byDepartment(people: readonly Person[]): Department[] {
  const rank = new Map(people.map((p) => [p.id, managersOf(people, p.id).length]));
  const sorted = [...people].sort((a, b) => rank.get(a.id)! - rank.get(b.id)! || byName(a, b));
  const names = [...new Set(people.map((p) => p.department || NO_DEPARTMENT))].sort((a, b) => a.localeCompare(b));
  return names.map((name) => ({ name, people: sorted.filter((p) => (p.department || NO_DEPARTMENT) === name) }));
}
