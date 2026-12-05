"use client";
import { PromptComposer } from "ravennight/src/components/verticals/PromptComposer";
import type { Answer, Document, PersonName } from "@/lib/api/types";
import { fmtSeconds } from "@/lib/format";
import { Kbd, Mark, Spinner } from "@/ui/atoms";
import { DocBandLink } from "@/ui/cells";
import { AnswerActions, type Reactions } from "./assistant/AnswerActions";
import { AnswerSources } from "./assistant/AnswerSources";
import { AnswerText, type Cited } from "./assistant/AnswerText";

export { HistoryList } from "./assistant/HistoryList";

type ComposerProps = {
  value: string; onChange: (v: string) => void; onSubmit: () => void; onStop?: () => void; busy?: boolean;
  autoFocus?: boolean; placeholder?: string;
};

/** Composer: a floating rounded field, like a messaging app. */
export function AskComposer({ placeholder = "Ask about a procedure, a policy or a norm", ...props }: ComposerProps) {
  const hint = <span data-hint className="hidden items-center gap-1 sm:inline-flex"><Kbd>↵</Kbd> send <span aria-hidden className="mx-1 h-3 w-px bg-border" /><Kbd>⇧</Kbd><Kbd>↵</Kbd> new line</span>;
  // Shortcuts matter to somebody who is typing: they show while the field has the focus.
  return (
    <div className="[&:not(:focus-within)_[data-hint]]:invisible">
      <PromptComposer {...props} id="ask-input" label="Your question" sendLabel="Ask" stopLabel="Stop answering" placeholder={placeholder} hint={hint} />
    </div>
  );
}

/** The user's message: a right-aligned bubble. */
export function UserMessage({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <p className="max-w-[min(80%,560px)] origin-bottom-right animate-[bubble-in_240ms_var(--ease-out)_both] rounded-[22px] rounded-br-[8px] bg-active px-4 py-2.5 text-section">
        {text}
      </p>
    </div>
  );
}

type MessageProps = Cited & Reactions & { answer?: Answer; streamText?: string; notes: string[]; people: Map<string, PersonName> };

/** Atlas's reply: no bubble, sources as bands, an action row. */
export function AssistantMessage({ answer, streamText, notes, people, onFeedback, onRetry, ...cited }: MessageProps) {
  return (
    <article className="flex gap-3.5">
      <span className="mt-0.5 grid size-7 flex-none place-items-center rounded-full bg-raised text-text"><Mark className="size-4" /></span>
      <div className="min-w-0 flex-1">
        <Byline answer={answer} streaming={streamText !== undefined} sources={cited.citations.length} />
        <AnswerBody answer={answer} streamText={streamText} cited={cited} />
        <Notes notes={notes} />
        {answer && cited.citations.length > 0 && <AnswerSources people={people} {...cited} />}
        {answer && <AnswerActions answer={answer} citations={cited.citations} docs={cited.docs} conversationId={cited.conversationId} onFeedback={onFeedback} onRetry={onRetry} />}
      </div>
    </article>
  );
}

function Byline({ answer, streaming, sources }: { answer?: Answer; streaming: boolean; sources: number }) {
  return (
    <p className="mb-2 flex flex-wrap items-center gap-x-2 text-small text-muted">
      <span className="font-medium text-text">Atlas</span>
      {answer && <span className="num">answered in {fmtSeconds(answer.latencyMs)}, {answer.model}, local</span>}
      {streaming && <span className="inline-flex items-center gap-1.5"><Spinner className="size-3" />{sources ? `Reading ${sources} sources` : "Searching your documents"}</span>}
    </p>
  );
}

function AnswerBody({ answer, streamText, cited }: { answer?: Answer; streamText?: string; cited: Cited }) {
  if (streamText === "") return <Searching />;
  if (answer?.outcome === "not_found") return <NotFound answer={answer} docs={cited.docs} />;
  return <AnswerText text={answer?.text ?? streamText ?? ""} streaming={streamText !== undefined} {...cited} />;
}

/** Shown from the question until the first words arrive. */
function Searching() {
  return (
    <div className="space-y-2.5 pt-1" aria-label="Looking for the answer">
      <span className="block h-3.5 w-[56ch] max-w-full animate-pulse rounded-full bg-active" />
      <span className="block h-3.5 w-[40ch] max-w-full animate-pulse rounded-full bg-active [animation-delay:150ms]" />
    </div>
  );
}

function Notes({ notes }: { notes: string[] }) {
  if (!notes.length) return null;
  return (
    <ul className="mt-4 space-y-2">
      {notes.map((note, i) => <li key={i} className="border-l-2 border-border py-0.5 pl-3 text-body text-muted">{note}</li>)}
    </ul>
  );
}

function NotFound({ answer, docs }: { answer: Answer; docs: Map<string, Document> }) {
  const nearby = answer.nearby.flatMap((id) => docs.get(id) ?? []);
  return (
    <div>
      <p className="text-[16px] leading-[1.7]">{answer.text}</p>
      <p className="mt-2 text-body text-muted">
        I only answer when I can point to a page, so I won&apos;t guess. If this should be documented, tell Quality and it will show up here once it&apos;s indexed.
      </p>
      {nearby.length > 0 && (
        <div className="mt-4">
          <h3 className="mb-2 text-body font-medium">These might be related</h3>
          <ul className="flex max-w-md flex-col gap-1.5">
            {nearby.map((d) => <li key={d.id}><DocBandLink doc={d} href={`/documents/${d.id}`} suffix={d.title} /></li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
