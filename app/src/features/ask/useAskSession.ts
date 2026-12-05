"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { newKey, useFeedback } from "@/features/hooks";
import { useAskStream } from "@/features/useAskStream";
import type { Answer } from "@/lib/api/types";

/** Asks the question the address came with (`?q=`), once. */
function useQuestionFromAddress(ask: (question: string) => void, enabled: boolean) {
  const question = useSearchParams().get("q") ?? "";
  const asked = useRef("");
  useEffect(() => {
    if (!question || asked.current === question || !enabled) return;
    asked.current = question;
    ask(question);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question]);
}

/** One chat: the answers asked in this visit, and the live stream. */
export function useAskSession(conversationId: string | undefined) {
  const { state, ask, reset } = useAskStream();
  const [localAnswers, setLocalAnswers] = useState<Answer[]>([]);
  const [convId, setConvId] = useState(conversationId);
  const submit = async (question: string) => {
    const answer = await ask(question, { conversationId: convId });
    if (!answer) return;
    setLocalAnswers((a) => [...a, answer]);
    reset();
    if (convId) return;
    setConvId(answer.conversationId);
    window.history.replaceState(null, "", `/ask/${answer.conversationId}`);
  };
  useQuestionFromAddress(submit, !conversationId);
  return { state, reset, submit, localAnswers, convId };
}

export type AskSession = ReturnType<typeof useAskSession>;

/** ⌘⇧O starts a new chat. */
export function useNewChatShortcut() {
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "o") { e.preventDefault(); router.push("/ask"); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);
}

/** Optimistic thumbs up/down that rolls back if the server refuses it. */
export function useVotes() {
  const feedback = useFeedback();
  const [votes, setVotes] = useState<Record<string, "up" | "down">>({});
  const vote = (answerId: string, value: "up" | "down") => {
    const before = votes[answerId];
    setVotes((m) => ({ ...m, [answerId]: value }));
    feedback.mutate({ id: answerId, value, key: newKey() }, { onError: () => setVotes((m) => ({ ...m, [answerId]: before })) });
  };
  return { votes, vote };
}
