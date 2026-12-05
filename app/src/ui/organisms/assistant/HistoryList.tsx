"use client";
import Link from "next/link";
import type { ConversationSummary } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { dayGroup } from "./dayGroup";

type Props = { items: ConversationSummary[]; activeId?: string; onPick?: () => void };

const byDay = (items: ConversationSummary[]) =>
  items.reduce<Record<string, ConversationSummary[]>>((groups, c) => ((groups[dayGroup(c.updatedAt)] ??= []).push(c), groups), {});

/** Conversation history, grouped by day. */
export function HistoryList({ items, activeId, onPick }: Props) {
  return (
    <nav aria-label="Conversations" className="flex flex-col gap-4">
      {Object.entries(byDay(items)).map(([day, list]) => (
        <section key={day}>
          <h3 className="px-2.5 pb-1 text-small text-muted" suppressHydrationWarning>{day}</h3>
          <ul className="flex flex-col gap-0.5">
            {list.map((c) => <HistoryRow key={c.id} conversation={c} active={c.id === activeId} onPick={onPick} />)}
          </ul>
        </section>
      ))}
    </nav>
  );
}

function HistoryRow({ conversation, active, onPick }: { conversation: ConversationSummary; active: boolean; onPick?: () => void }) {
  return (
    <li>
      <Link href={`/ask/${conversation.id}`} onClick={onPick} aria-current={active ? "page" : undefined}
        className={cn("block truncate rounded-control px-2.5 py-2 text-body transition-colors duration-[var(--dur-1)] hover:bg-raised text-text", active && "bg-active")}>
        {conversation.title}
      </Link>
    </li>
  );
}
