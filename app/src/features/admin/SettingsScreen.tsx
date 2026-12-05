"use client";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "ravennight/src/components/molecules/shared/toast";
import { newKey, undoable, useLicense, useSettings, useUpdateSettings } from "@/features/hooks";
import { demo } from "@/lib/demo";
import type { License, ProFeature, Settings, SettingsPatch } from "@/lib/api/types";
import { fmtDate, fmtWhen } from "@/lib/format";
import { Button, Input, Pill, Select, Switch, type Tone } from "@/ui/atoms";
import { Disclosure, ErrorState, Field, KeyValues, LoadingRows, PageHeader, Segmented } from "@/ui/cells";
import { SettingsSection, SwitchRow } from "@/ui/organisms/Admin";
import { Canvas } from "@/ui/templates/ShellLayout";
import { LicenseInstall } from "./LicenseInstall";

// Only what this version of Atlas delivers: a license may name more, and those are not offered as available.
const featureLabel: Partial<Record<ProFeature, string>> = { alerts: "Alerts", map: "Map", audit_reports: "Signed audit reports" };

/** Three languages in one row: the narrowest phones get tighter options instead of a sideways scroll. */
const languageChoice = "max-w-full self-start overflow-x-auto max-[380px]:[&_button]:!px-2";

const availableFeatures = (features: ProFeature[]) => features.flatMap((f) => featureLabel[f] ?? []);

/* Screen 10: Settings ------------------------------------------------------------------------------ */
type Save = (patch: SettingsPatch, what: string) => void;
type SectionProps = { settings: Settings; save: Save };

/** Saves at once and offers Undo with the values from before. */
function useSave(settings: Settings | undefined) {
  const update = useUpdateSettings();
  const save: Save = (patch, what) => {
    const prev = settings ? (Object.fromEntries(Object.keys(patch).map((k) => [k, settings[k as keyof SettingsPatch]])) as SettingsPatch) : null;
    void undoable({
      pending: `Saving ${what.toLowerCase()}…`, done: `${what} saved`,
      run: () => update.mutateAsync({ patch, key: newKey() }),
      undo: prev ? () => update.mutateAsync({ patch: prev, key: newKey() }) : undefined,
    }).catch(() => {});
  };
  return { save, changed: !!update.data };
}

function Organization({ settings, save }: SectionProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const name = typed ?? settings.orgName;
  const changed = typed !== null && typed.trim() !== "" && typed !== settings.orgName;
  const submit = () => { save({ orgName: name.trim() }, "Organization name"); setTyped(null); };
  return (
    <SettingsSection title="Organization" description="The name people see at the top of every screen.">
      <Field label="Organization name">
        {({ id }) => (
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (changed) submit(); }}>
            <Input id={id} value={name} onChange={(e) => setTyped(e.target.value)} />
            <Button type="submit" variant="outline" size="lg" disabled={!changed}>Save</Button>
          </form>
        )}
      </Field>
    </SettingsSection>
  );
}

function CitationRules({ settings: s, save }: SectionProps) {
  return (
    <>
      <SwitchRow title="Always cite a source" badge={s.requireCitation ? undefined : <Pill tone="warning">Off</Pill>}
        description="Atlas refuses to answer when no passage supports the claim. Turning this off is not recommended."
        control={<Switch aria-label="Always cite a source" checked={s.requireCitation} onCheckedChange={(v) => save({ requireCitation: v }, "Citation rule")} />} />
      <SwitchRow title="Warn about contradictions" description="When two current documents disagree, the answer says so and names both."
        control={<Switch aria-label="Warn about contradictions" checked={s.warnContradictions} onCheckedChange={(v) => save({ warnContradictions: v }, "Contradiction warning")} />} />
      <RelevanceField settings={s} save={save} />
    </>
  );
}

/** Saved when the person lets go: every step of a drag would be a write, a toast and an audit event. */
function RelevanceField({ settings: s, save }: SectionProps) {
  const [dragged, setDragged] = useState<number | null>(null);
  const value = dragged ?? s.notFoundThreshold;
  const keep = () => {
    if (dragged !== null && dragged !== s.notFoundThreshold) save({ notFoundThreshold: dragged }, "Threshold");
    setDragged(null);
  };
  return (
    <Field label={`Relevance needed to answer: ${value.toFixed(2)}`} help="Higher means more “not found” and fewer weak answers. Calibrated with your organization's evaluation set; 0.35 is the starting point.">
      {({ id, describedBy }) => (
        <input id={id} aria-describedby={describedBy} type="range" min={0.2} max={0.6} step={0.05} value={value}
          onChange={(e) => setDragged(Number(e.target.value))} onPointerUp={keep} onKeyUp={keep} onBlur={keep}
          className="h-10 w-full accent-[var(--text)]" />
      )}
    </Field>
  );
}

function Languages({ settings: s, save }: SectionProps) {
  return (
    <>
      <div className="flex flex-col gap-2">
        <span className="text-body font-medium">Answer in</span>
        <Segmented className={languageChoice} label="Answer in" value={s.answerLanguage} onChange={(v) => save({ answerLanguage: v }, "Answer language")}
          options={[{ value: "user", label: "Same as the question" }, { value: "es", label: "Spanish" }, { value: "en", label: "English" }]} />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-body font-medium">Word search language</span>
        <Segmented className={languageChoice} label="Word search language" value={s.searchLanguage} onChange={(v) => save({ searchLanguage: v }, "Word search language")}
          options={[{ value: "none", label: "Any (accents ignored)" }, { value: "es", label: "Spanish" }, { value: "en", label: "English" }]} />
        <p className="text-small text-muted">Words are found without caring about accents. Choose a language to also find plurals and other forms (husillo, husillos).</p>
      </div>
    </>
  );
}

function Answers(props: SectionProps) {
  return (
    <SettingsSection title="Answers" description="How Atlas behaves when it answers. These are the promises the assistant keeps."
      aside={<p className="mt-4 border-l-2 border-border pl-3 text-small text-muted">A weak match reads: “I couldn&apos;t find this in your documents. These might be related: …”</p>}>
      <CitationRules {...props} />
      <Languages {...props} />
    </SettingsSection>
  );
}

/** Set in the deployment and read rarely: one line, the rest on request. */
function Models({ settings: s }: { settings: Settings }) {
  const summary = `${answerModeLabel[s.answerMode][1]} · ${s.networkIsolated ? "network isolated" : "network open"}`;
  return (
    <SettingsSection title="Models and network" description="Everything runs on this server. Change models in the deployment, then check the evaluation report.">
      <Disclosure title={summary}>
        <KeyValues rows={[{ k: "Answers", v: s.chatModel }, { k: "Search", v: s.embedModel }, { k: "Reranking", v: s.rerankModel },
          { k: "Answer mode", v: <AnswerMode mode={s.answerMode} gaps={s.answerGaps} /> },
          { k: "Network", v: s.networkIsolated ? "Isolated: no telemetry, no license checks, no model downloads" : "Open" }]} />
      </Disclosure>
    </SettingsSection>
  );
}

function Retention({ settings, save }: SectionProps) {
  return (
    <SettingsSection title="Retention" description="How long questions and answers are kept. The audit log is kept in full.">
      <Field label="Keep records for">
        {({ id }) => (
          <Select id={id} value={settings.retentionDays} onChange={(e) => save({ retentionDays: Number(e.target.value) }, "Retention")} className="h-10">
            <option value={365}>1 year</option><option value={730}>2 years</option><option value={1825}>5 years</option>
          </Select>
        )}
      </Field>
    </SettingsSection>
  );
}

/** Only the demo build can pretend to be Core. */
function PlanPreview({ license }: { license: License }) {
  const qc = useQueryClient();
  const preview = (plan: "core" | "pro") => { demo?.setPreviewPlan(plan); qc.invalidateQueries({ queryKey: ["license"] }); toast(plan === "core" ? "Previewing Atlas Core" : "Back to Atlas Pro"); };
  if (!demo) return null;
  return <SwitchRow title="Preview as Atlas Core" badge={<Pill>Demo only</Pill>} description="Shows how the app looks without a Pro license. Resets on reload."
    control={<Switch aria-label="Preview as Atlas Core" checked={license.plan === "core"} onCheckedChange={(v) => preview(v ? "core" : "pro")} />} />;
}

function LicenseDetails({ license }: { license: License }) {
  const isPro = license.plan === "pro";
  const summary = isPro ? `Atlas Pro, valid until ${fmtDate(license.validUntil)}` : "Atlas Core";
  return (
    <Disclosure title={summary}>
      <div className="flex flex-col gap-5">
        <KeyValues rows={[
          { k: "Plan", v: isPro ? "Atlas Pro" : "Atlas Core (open source)" },
          { k: "Organization", v: license.organization },
          { k: "Valid until", v: isPro ? fmtDate(license.validUntil) : "n/a" },
          { k: "Features", v: availableFeatures(license.features).join(", ") || "None" },
        ]} />
        <LicenseInstall />
        <PlanPreview license={license} />
      </div>
    </Disclosure>
  );
}

function SettingsForm({ settings }: { settings: Settings }) {
  const { data: license } = useLicense();
  const { save, changed } = useSave(settings);
  return (
    <div className="mt-6">
      <Organization settings={settings} save={save} />
      <Answers settings={settings} save={save} />
      <Models settings={settings} />
      <Retention settings={settings} save={save} />
      <SettingsSection title="License" description="Checked offline with a signed file. Nothing is sent to Morse.">
        {license ? <LicenseDetails license={license} /> : <LoadingRows rows={1} pitch="h-10" />}
      </SettingsSection>
      <p className="pb-4 text-small text-muted" suppressHydrationWarning>Last change recorded {changed ? fmtWhen(new Date().toISOString()) : "before this session"}.</p>
    </div>
  );
}

export function SettingsScreen() {
  const { data, isPending, isError, refetch } = useSettings();
  if (isError) return <Canvas><ErrorState what="settings" onRetry={() => refetch()} /></Canvas>;
  return (
    <Canvas className="max-w-[1152px]">
      <PageHeader title="Settings" subline="Changes save on their own and are recorded in the audit log." />
      {isPending || !data ? <div className="mt-8"><LoadingRows rows={8} pitch="h-14" /></div> : <SettingsForm settings={data} />}
    </Canvas>
  );
}

const answerModeLabel: Record<Settings["answerMode"], [Tone, string]> = {
  generated: ["neutral", "Written answers"], passages: ["warning", "Passages only"], keyword: ["warning", "Word search only"],
};

/** What a question gets with the models installed, and what is missing for something better. */
function AnswerMode({ mode, gaps }: { mode: Settings["answerMode"]; gaps: string[] }) {
  const [tone, label] = answerModeLabel[mode];
  return (
    <div className="flex flex-col items-start gap-1">
      <Pill tone={tone}>{label}</Pill>
      {gaps.length > 0 && <ul className="list-disc pl-5 text-small text-muted">{gaps.map((gap) => <li key={gap}>{gap}</li>)}</ul>}
    </div>
  );
}
