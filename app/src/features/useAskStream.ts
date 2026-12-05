"use client";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { Answer, AskEvent, Citation } from "@/lib/api";

export type AskState =
  | { status: "idle" }
  | { status: "streaming"; question: string; text: string; citations: Citation[]; notes: string[] }
  | { status: "done"; answer: Answer }
  | { status: "error"; question: string; message: string };

type Progress = Extract<AskEvent, { type: "meta" | "token" }>;
type Listener = { signal: AbortSignal; onProgress: (event: Progress) => void };

/** Streams an answer from AtlasApi.ask: server-sent events from /api/v1/ask, or the demo stream. */
export function useAskStream() {
  const [state, setState] = useState<AskState>({ status: "idle" });
  const qc = useQueryClient();
  const controller = useRef<AbortController | null>(null);
  const ask = useCallback(async (question: string, opts: { conversationId?: string } = {}) => {
    const { signal } = (controller.current = new AbortController());
    setState({ status: "streaming", question, text: "", citations: [], notes: [] });
    try {
      const onProgress = (event: Progress) => setState((s) => withProgress(s, event));
      const answer = await readAnswer(api.ask(question, { ...opts, signal }), { signal, onProgress });
      if (!answer) return null;
      setState({ status: "done", answer });
      qc.invalidateQueries({ queryKey: ["conversations"] });
      return answer;
    } catch (e: unknown) {
      if (!signal.aborted) setState(failed(question, e)); // an answer the person stopped is not an error to show
      return null;
    }
  }, [qc]);
  const reset = useCallback(() => { controller.current?.abort(); setState({ status: "idle" }); }, []);
  return { state, ask, reset };
}

/** Passes on what arrives until the answer is complete; null when it is stopped or ends early. */
async function readAnswer(events: AsyncIterable<AskEvent>, { signal, onProgress }: Listener): Promise<Answer | null> {
  for await (const event of events) {
    if (signal.aborted) return null;
    if (event.type === "done") return event.answer;
    if (event.type === "error") throw new Error(event.message);
    onProgress(event);
  }
  return null;
}

function withProgress(state: AskState, event: Progress): AskState {
  if (state.status !== "streaming") return state;
  if (event.type === "meta") return { ...state, citations: event.citations, notes: event.notes };
  return { ...state, text: state.text + event.t };
}

const failed = (question: string, e: unknown): AskState =>
  ({ status: "error", question, message: e instanceof Error ? e.message : "The model didn't respond." });
