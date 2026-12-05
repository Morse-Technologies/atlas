"use client";
import { useState, type ComponentProps } from "react";
import { useConversation, useDocumentsById, usePeopleMap } from "@/features/hooks";
import { joinAnswers, namedDocumentIds } from "@/lib/answers";
import { AskComposer } from "@/ui/organisms/Assistant";
import { ChatHeader, EmptyChat } from "./ChatFrame";
import { HistoryAside, HistorySheet } from "./ChatHistory";
import { ChatTurns } from "./ChatTurns";
import { useAskSession, useNewChatShortcut } from "./useAskSession";

const FIRST_QUESTION = "Ask about a procedure, a policy or a norm";
const FOLLOW_UP = "Ask a follow-up, for example “and for the other site?”";

/** The chat as it stands: the stored answers, this visit's, and the one arriving. */
function useChat(conversationId: string | undefined) {
  const conv = useConversation(conversationId ?? "");
  const session = useAskSession(conversationId);
  const turns = joinAnswers(conv.data?.answers ?? [], session.localAnswers);
  const streaming = session.state.status === "streaming" ? session.state : null;
  const docs = useDocumentsById(namedDocumentIds(turns, streaming?.citations ?? []));
  const people = usePeopleMap();
  const empty = !conversationId && turns.length === 0 && !streaming && session.state.status !== "error";
  const title = conv.data?.conversation.title ?? turns[0]?.question ?? streaming?.question ?? "New chat";
  return { conv, session, turns, busy: !!streaming, lookups: { docs, people }, empty, title };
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
