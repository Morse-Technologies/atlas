"use client";
import Link from "next/link";
import { SquarePen } from "lucide-react";
import { useConversations } from "@/features/hooks";
import { useMod } from "@/lib/platform";
import { Kbd, Skeleton } from "@/ui/atoms";
import { EmptyState, ErrorState, Modal } from "@/ui/cells";
import { HistoryList } from "@/ui/organisms/Assistant";

const HISTORY_SKELETON_ROWS = 5;

function ChatHistory({ activeId, onPick }: { activeId?: string; onPick?: () => void }) {
  const conversations = useConversations();
  if (conversations.isPending) {
    return <div className="flex flex-col gap-2 px-2.5">{Array.from({ length: HISTORY_SKELETON_ROWS }, (_, i) => <Skeleton key={i} className="h-5 w-full" />)}</div>;
  }
  if (conversations.isError) return <ErrorState what="your chats" onRetry={() => conversations.refetch()} />;
  if (!conversations.data.length) return <EmptyState>No chats yet. Ask a question to start one.</EmptyState>;
  return <HistoryList items={conversations.data} activeId={activeId} onPick={onPick} />;
}

export function HistoryAside({ activeId }: { activeId?: string }) {
  const mod = useMod();
  return (
    <aside aria-label="Chat history" className="hidden w-64 flex-none flex-col border-r border-border bg-ground md:flex">
      <div className="px-5 pt-5 pb-3">
        <Link href="/ask" className="group flex h-10 items-center justify-between gap-2 rounded-full border border-control px-3.5 text-body transition-colors duration-[var(--dur-1)] hover:bg-active/50">
          <span className="inline-flex items-center gap-2"><SquarePen className="size-4" />New chat</span>
          <span aria-hidden className="invisible flex gap-0.5 group-hover:visible group-focus-visible:visible"><Kbd>{mod}</Kbd><Kbd>⇧</Kbd><Kbd>O</Kbd></span>
        </Link>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4"><ChatHistory activeId={activeId} /></div>
    </aside>
  );
}

/** The history over the chat, on a phone. */
export function HistorySheet({ open, onOpenChange, activeId }: { open: boolean; onOpenChange: (open: boolean) => void; activeId?: string }) {
  const close = () => onOpenChange(false);
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Chats">
      <div className="p-3">
        <Link href="/ask" onClick={close} className="flex h-10 items-center gap-2 rounded-full border border-control px-3.5 text-body">
          <SquarePen className="size-4" />New chat
        </Link>
      </div>
      <div className="px-1.5 pb-6"><ChatHistory activeId={activeId} onPick={close} /></div>
    </Modal>
  );
}
