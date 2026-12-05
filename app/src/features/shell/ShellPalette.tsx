"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { NavItem } from "@/ui/organisms/AppRail";
import { CommandPalette } from "@/ui/organisms/CommandPalette";
import { usePaletteItems } from "./usePaletteItems";
import type { useSidebar } from "./useSidebar";
import type { useTheme } from "./useTheme";

type Props = {
  open: boolean; onOpenChange: (open: boolean) => void;
  screens: NavItem[]; nav: ReturnType<typeof useSidebar>; theme: ReturnType<typeof useTheme>;
};

/** The command palette and what is typed in it; closing it forgets the text. */
export function ShellPalette({ open, onOpenChange, ...source }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const items = usePaletteItems({ query, ...source });
  return (
    <CommandPalette
      open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setQuery(""); }}
      query={query} onQueryChange={setQuery} items={items}
      onAsk={(q) => router.push(`/ask?q=${encodeURIComponent(q)}`)}
    />
  );
}
