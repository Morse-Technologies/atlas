"use client";
import { MessageSquareText } from "lucide-react";
import { useMemo } from "react";
import { PaletteDialog, type PaletteEntry } from "ravennight/src/components/organisms/PaletteDialog";

export type PaletteItem = PaletteEntry;

/** ⌘K: ask Atlas, jump to a screen, or open a document. */
export function CommandPalette({ onAsk, items, ...props }: {
  open: boolean; onOpenChange: (o: boolean) => void; query: string; onQueryChange: (q: string) => void;
  items: PaletteItem[]; onAsk: (q: string) => void;
}) {
  const query = props.query.trim();
  const all = useMemo<PaletteItem[]>(() => {
    if (!query) return items;
    const ask = { id: "ask", group: "Ask", label: <>Ask Atlas: <span className="font-medium">“{query}”</span></>, icon: <MessageSquareText />, onSelect: () => onAsk(query) };
    return [ask, ...items];
  }, [items, query, onAsk]);
  return (
    <PaletteDialog {...props} items={all} title="Search or ask" placeholder="Ask a question, find a document or jump to a screen"
      empty="Nothing matches. Press Enter to ask Atlas instead." />
  );
}
