"use client";
import Link from "next/link";
import { SquarePen } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { useConversation, useDocumentsById } from "@/features/hooks";
import type { Answer, PersonName } from "@/lib/api/types";
import { Button, Skeleton, buttonStyles } from "@/ui/atoms";
import { ErrorState } from "@/ui/cells";
import { AssistantMessage, UserMessage } from "@/ui/organisms/Assistant";
import { useVotes, type AskSession } from "./useAskSession";

export type Lookups = { docs: ReturnType<typeof useDocumentsById>; people: Map<string, PersonName> };

type Props = {
  conv: ReturnType<typeof useConversation>; turns: Answer[]; session: AskSession;
  lookups: Lookups; onAgain: (q: string) => void; showLoading: boolean;
};

/** Keeps the newest message in view while it streams. */
function useFollowStream(streaming: unknown) {
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scroller.current;
    if (el && streaming) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [streaming]);
  return scroller;
}

export function ChatTurns({ conv, turns, session: { state }, lookups, onAgain, showLoading }: Props) {
  const streaming = state.status === "streaming" ? state : null;
  const [active, setActive] = useState<number | null>(null);
  const scroller = useFollowStream(streaming);
  const marks = { active, onHover: setActive };
  return (
    <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-8 px-4 pt-6 pb-10">
        {showLoading && conv.isPending && <LoadingConversation />}
        {conv.isError && <MissingConversation onRetry={() => conv.refetch()} />}
        <PastTurns turns={turns} lastIsLatest={!streaming} lookups={lookups} marks={marks} onAgain={onAgain} />
        {streaming && (
          <div className="flex flex-col gap-5">
            <UserMessage text={streaming.question} />
            <AssistantMessage streamText={streaming.text} citations={streaming.citations} notes={streaming.notes} {...lookups} {...marks} />
          </div>
        )}
        {state.status === "error" && <ErrorState what="an answer from the local model" onRetry={() => onAgain(state.question)} />}
      </div>
    </div>
  );
}

type PastProps = {
  turns: Answer[]; lastIsLatest: boolean; lookups: Lookups; onAgain: (q: string) => void;
  marks: { active: number | null; onHover: (n: number | null) => void };
};

/** The answered questions. Only the latest answer marks its sources and can be asked again. */
function PastTurns({ turns, lastIsLatest, lookups, marks, onAgain }: PastProps) {
  const { votes, vote } = useVotes();
  return turns.map((a, i) => {
    const latest = lastIsLatest && i === turns.length - 1;
    return (
      <div key={a.id} className="flex flex-col gap-5">
        <UserMessage text={a.question} />
        <AssistantMessage
          answer={votes[a.id] ? { ...a, feedback: votes[a.id] } : a}
          citations={a.citations} notes={a.notes} {...lookups}
          active={latest ? marks.active : null} onHover={marks.onHover} conversationId={a.conversationId}
          onFeedback={(v) => vote(a.id, v)}
          onRetry={latest ? () => onAgain(a.question) : undefined}
        />
      </div>
    );
  });
}

function LoadingConversation() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading conversation">
      <Skeleton className="ml-auto h-11 w-[60%] rounded-[22px]" />
      <Skeleton className="h-4 w-[90%]" /><Skeleton className="h-4 w-[70%]" />
    </div>
  );
}

function MissingConversation({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mx-auto mt-16 max-w-md text-center">
      <h2 className="text-section font-medium">This conversation doesn&apos;t exist</h2>
      <p className="mt-1 text-body text-muted">It may have been deleted, or the link is wrong.</p>
      <div className="mt-4 flex justify-center gap-2">
        <Link href="/ask" className={buttonStyles({ variant: "primary" })}><SquarePen />New chat</Link>
        <Button variant="ghost" onClick={onRetry}>Try again</Button>
      </div>
    </div>
  );
}
