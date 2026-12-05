"use client";
import { Chip } from "ravennight/src/components/atoms/Chip";
import Link from "next/link";
import { History, SquarePen } from "lucide-react";
import type { ReactNode } from "react";
import { demo } from "@/lib/demo";
import { useMod } from "@/lib/platform";
import { Button, Mark, Tooltip } from "@/ui/atoms";

export function ChatHeader({ title, onOpenHistory }: { title: string | null; onOpenHistory: () => void }) {
  const mod = useMod();
  return (
    <header className="flex h-12 flex-none items-center gap-2 px-3 md:px-5">
      <Tooltip label="History">
        <Button variant="ghost" size="icon" onClick={onOpenHistory} aria-label="Open chat history" className="md:hidden">
          <History />
        </Button>
      </Tooltip>
      {title && <h1 className="min-w-0 flex-1 truncate text-body font-medium">{title}</h1>}
      {/* The wrapper hides with its button: a tooltip left behind on desktop widens the page. */}
      <div className="ml-auto md:hidden">
        <Tooltip label={`New chat (${mod} Shift O)`}>
          <Link href="/ask" aria-label="New chat" className="hit-slop grid size-10 place-items-center rounded-full text-muted hover:bg-raised hover:text-text md:hidden">
            <SquarePen className="size-4" />
          </Link>
        </Tooltip>
      </div>
    </header>
  );
}

export function EmptyChat({ composer, onPick }: { composer: ReactNode; onPick: (q: string) => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 pb-16">
      <div className="w-full max-w-[720px] animate-enter">
        <div className="flex flex-col items-center text-center">
          <span className="grid size-14 place-items-center rounded-full bg-raised"><Mark className="size-8" /></span>
          <h1 className="mt-5 text-title font-medium tracking-[-0.01em]">Ask Atlas</h1>
          <p className="mt-1.5 text-body text-muted">Answers come only from your organization&apos;s documents, and every claim points to its page.</p>
        </div>
        <div className="mt-8">{composer}</div>
        <Suggestions onPick={onPick} />
      </div>
    </div>
  );
}

function Suggestions({ onPick }: { onPick: (q: string) => void }) {
  const suggestions = demo?.suggestions ?? [];
  if (!suggestions.length) return null;
  return (
    <ul className="mt-4 flex flex-wrap justify-center gap-2 animate-enter" aria-label="Try asking">
      {suggestions.map((s) => (
        <li key={s}>
          <Chip size="sm" className="rn-round h-auto min-h-9 py-1 whitespace-normal" onClick={() => onPick(s)}>{s}</Chip>
        </li>
      ))}
    </ul>
  );
}
