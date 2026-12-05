"use client";
import { useState } from "react";
import { toast } from "ravennight/src/components/molecules/shared/toast";
import { newKey, usePeople, useUpdatePlacement } from "@/features/hooks";
import type { Person, Placement } from "@/lib/api/types";
import { reportsThrough } from "@/lib/orgTree";
import { Button, Input, Select, Spinner } from "@/ui/atoms";
import { Field } from "@/ui/cells";

const MAX_DEPARTMENT_LENGTH = 80;

function useSavePlacement(person: Person) {
  const update = useUpdatePlacement();
  const save = (placement: Placement) => update.mutate({ id: person.id, placement, key: newKey() }, {
    onSuccess: () => toast.success(`Team updated for ${person.name}`),
    onError: () => toast.error("Couldn't save the team. Nothing was changed; try again."),
  });
  return { save, saving: update.isPending };
}

/** Department and manager of one person: what the tree and the department view are drawn from. */
export function PlacementEditor({ person }: { person: Person }) {
  const people = usePeople().data ?? [];
  const [department, setDepartment] = useState(person.department);
  const [managerId, setManagerId] = useState(person.managerId ?? "");
  const { save, saving } = useSavePlacement(person);
  const managers = people.filter((p) => !reportsThrough(people, p.id, person.id));
  const departments = [...new Set(people.map((p) => p.department).filter(Boolean))];
  return (
    <form className="flex flex-col gap-4 border-b border-rule px-6 py-4"
      onSubmit={(e) => { e.preventDefault(); save({ department: department.trim(), managerId: managerId || null }); }}>
      <Field label="Department">{({ id }) => <Input id={id} list="departments" maxLength={MAX_DEPARTMENT_LENGTH} value={department} onChange={(e) => setDepartment(e.target.value)} />}</Field>
      <datalist id="departments">{departments.map((d) => <option key={d} value={d} />)}</datalist>
      <Field label="Reports to">{({ id }) => (
        <Select id={id} value={managerId} onChange={(e) => setManagerId(e.target.value)}>
          <option value="">Nobody</option>
          {managers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      )}</Field>
      <Button type="submit" variant="outline" className="self-start" disabled={saving}>{saving && <Spinner />}Save team</Button>
    </form>
  );
}
