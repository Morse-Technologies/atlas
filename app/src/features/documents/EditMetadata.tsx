"use client";
import { Pencil } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "ravennight/src/components/molecules/shared/toast";
import { newKey, useCatalog, useCorrectMetadata, usePeopleNames } from "@/features/hooks";
import type { DocStatus, Document } from "@/lib/api/types";
import { Button, Input, Select, Spinner } from "@/ui/atoms";
import { Field, Modal } from "@/ui/cells";
import { changesOf, formOf, type Form } from "./metadataChanges";

const STATUSES: DocStatus[] = ["current", "draft", "obsolete", "unknown"];

type GroupProps = { form: Form; edit: (change: Partial<Form>) => void };

function Group({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="mb-3 text-small font-medium text-muted">{legend}</legend>
      {children}
    </fieldset>
  );
}

function Identity({ form, edit }: GroupProps) {
  const types = useCatalog().data?.docTypes ?? [];
  return (
    <Group legend="Identity">
      <div className="sm:col-span-2"><Field label="Title">{({ id }) => <Input id={id} value={form.title} onChange={(e) => edit({ title: e.target.value })} />}</Field></div>
      <Field label="Code">{({ id }) => <Input id={id} value={form.code} onChange={(e) => edit({ code: e.target.value })} />}</Field>
      <Field label="Type">{({ id }) => (
        <Select id={id} value={form.docType} onChange={(e) => edit({ docType: e.target.value })}>
          {types.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
          {!types.some((t) => t.key === form.docType) && <option value={form.docType}>{form.docType}</option>}
        </Select>
      )}</Field>
    </Group>
  );
}

function State({ form, edit }: GroupProps) {
  return (
    <Group legend="State">
      <Field label="Status">{({ id }) => (
        <Select id={id} value={form.status} onChange={(e) => edit({ status: e.target.value })}>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
      )}</Field>
      <Field label="Approved on">{({ id }) => <Input id={id} type="date" value={form.approvedAt} onChange={(e) => edit({ approvedAt: e.target.value })} />}</Field>
      <Field label="Review due">{({ id }) => <Input id={id} type="date" value={form.reviewDueAt} onChange={(e) => edit({ reviewDueAt: e.target.value })} />}</Field>
    </Group>
  );
}

function Responsible({ form, edit }: GroupProps) {
  const people = usePeopleNames().data;
  const isFormerOwner = !!form.ownerId && !!people && !people.some((p) => p.id === form.ownerId);
  return (
    <Group legend="Responsible">
      <Field label="Department">{({ id }) => <Input id={id} value={form.department} onChange={(e) => edit({ department: e.target.value })} />}</Field>
      <Field label="Owner">{({ id }) => (
        <Select id={id} value={form.ownerId} onChange={(e) => edit({ ownerId: e.target.value })}>
          <option value="">No owner</option>
          {(people ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          {isFormerOwner && <option value={form.ownerId}>Former member</option>}
        </Select>
      )}</Field>
    </Group>
  );
}

function SaveBar({ disabled, saving }: { disabled: boolean; saving: boolean }) {
  return (
    <div className="sticky bottom-0 z-20 flex justify-end border-t border-rule bg-surface px-6 py-4">
      <Button type="submit" variant="primary" disabled={disabled}>
        {saving && <Spinner className="text-on-primary" />}Save details
      </Button>
    </div>
  );
}

function MetadataForm({ doc, onSaved }: { doc: Document; onSaved: () => void }) {
  const correct = useCorrectMetadata();
  const [form, setForm] = useState(() => formOf(doc));
  const patch = changesOf(doc, form);
  const edit = (change: Partial<Form>) => setForm({ ...form, ...change });
  const save = () => correct.mutate({ id: doc.id, patch, key: newKey() }, {
    onSuccess: () => { toast.success("Details saved", { description: "They stay as you set them when the file is read again." }); onSaved(); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <form className="flex flex-col" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="flex flex-col gap-8 p-6">
        <Identity form={form} edit={edit} />
        <State form={form} edit={edit} />
        <Responsible form={form} edit={edit} />
      </div>
      <SaveBar disabled={!Object.keys(patch).length || correct.isPending} saving={correct.isPending} />
    </form>
  );
}

/** "Edit details": a person with editor_metadata corrects what Atlas read wrongly. Revision is not editable. */
export function EditMetadata({ doc }: { doc: Document }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}><Pencil />Edit details</Button>
      <Modal size="md" open={open} onOpenChange={setOpen} title="Edit details" description="Each value you change is marked as corrected by hand.">
        <MetadataForm doc={doc} onSaved={() => setOpen(false)} />
      </Modal>
    </>
  );
}
