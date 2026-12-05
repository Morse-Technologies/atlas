"use client";
import { useState, type ComponentProps } from "react";
import { useConversation, useDocumentsById, usePeopleMap } from "@/features/hooks";
import { joinAnswers, namedDocumentIds } from "@/lib/answers";
import type { Answer, Citation } from "@/lib/api/types";
import { AskComposer } from "@/ui/organisms/Assistant";
import { ChatHeader, EmptyChat } from "./ChatFrame";
import { HistoryAside, HistorySheet } from "./ChatHistory";
import { ChatTurns } from "./ChatTurns";
import { useAskSession, useNewChatShortcut } from "./useAskSession";

const FIRST_QUESTION = "Ask about a procedure, a policy or a norm";
const FOLLOW_UP = "Ask a follow-up, for example “and for the other site?”";

type Streaming = { question: string } | null;

/** The stored title, else the first question asked, else the one arriving. */
const titleOf = (stored: string | undefined, turns: Answer[], streaming: Streaming) => stored ?? turns[0]?.question ?? streaming?.question ?? "New chat";

/** The documents and people the answers name. */
function useLookups(turns: Answer[], arriving: Citation[] = []) {
  return { docs: useDocumentsById(namedDocumentIds(turns, arriving)), people: usePeopleMap() };
}

/** The chat as it stands: the stored answers, this visit's, and the one arriving. */
function useChat(conversationId: string | undefined) {
  const conv = useConversation(conversationId ?? "");
  const session = useAskSession(conversationId);
  const turns = joinAnswers(conv.data?.answers ?? [], session.localAnswers);
  const streaming = session.state.status === "streaming" ? session.state : null;
  const lookups = useLookups(turns, streaming?.citations);
  const quiet = !streaming && session.state.status !== "error";
  const empty = !conversationId && !turns.length && quiet;
  return { conv, session, turns, busy: !!streaming, lookups, empty, title: titleOf(conv.data?.conversation.title, turns, streaming) };
}

/** The question being written; sending it clears the field. */
function useComposer({ session, busy }: ReturnType<typeof useChat>) {
  const [draft, setDraft] = useState("");
  const send = (question: string) => { setDraft(""); return session.submit(question); };
  const props: ComponentProps<typeof AskComposer> = { value: draft, onChange: setDraft, onSubmit: () => send(draft), onStop: session.reset, busy };
  return { send, props };
}

/** The Assistant: history on the left, the chat in the middle, a floating composer at the foot. */
export function AskScreen({ conversationId }: { conversationId?: string }) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const chat = useChat(conversationId);
  const composer = useComposer(chat);
  useNewChatShortcut();
  return (
    <div className="flex min-h-0 flex-1 md:h-[calc((100dvh-66px)/var(--content-zoom))]">
      <HistoryAside activeId={chat.session.convId} />
      <section aria-label="Chat" className="flex min-w-0 flex-1 flex-col">
        <ChatHeader title={chat.empty ? null : chat.title} onOpenHistory={() => setHistoryOpen(true)} />
        {chat.empty
          ? <EmptyChat composer={<AskComposer {...composer.props} autoFocus placeholder={FIRST_QUESTION} />} onPick={composer.send} />
          : <Conversation chat={chat} composer={composer} showLoading={!!conversationId} />}
      </section>
      <HistorySheet open={historyOpen} onOpenChange={setHistoryOpen} activeId={chat.session.convId} />
    </div>
  );
}

type ConversationProps = { chat: ReturnType<typeof useChat>; composer: ReturnType<typeof useComposer>; showLoading: boolean };

function Conversation({ chat: { conv, turns, session, lookups }, composer, showLoading }: ConversationProps) {
  return (
    <>
      <ChatTurns conv={conv} turns={turns} session={session} lookups={lookups} onAgain={composer.send} showLoading={showLoading} />
      <div className="sticky bottom-14 z-[41] mx-auto w-full max-w-[760px] px-4 pt-2 pb-4 md:relative md:bottom-0 md:pb-5">
        <AskComposer {...composer.props} placeholder={FOLLOW_UP} />
        <p className="mt-2 text-center text-small text-muted">Answers are written by AI from indexed documents only. Check the cited page before acting on them.</p>
      </div>
    </>
  );
}
