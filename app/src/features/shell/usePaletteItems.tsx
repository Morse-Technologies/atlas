"use client";
import { FileText, Moon, PanelLeft, SquarePen, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { useDocumentMatches } from "@/features/hooks";
import type { Document } from "@/lib/api";
import { Kbd } from "@/ui/atoms";
import { docLabel } from "@/ui/cells";
import type { NavItem } from "@/ui/organisms/AppRail";
import type { PaletteItem } from "@/ui/organisms/CommandPalette";
import { JUMPS } from "./navigation";
import type { useSidebar } from "./useSidebar";
import type { useTheme } from "./useTheme";

const PALETTE_MAX_DOCS = 6;
const HINTS: Record<string, string[]> = Object.fromEntries(Object.entries(JUMPS).map(([k, v]) => [v, ["G", k.toUpperCase()]]));

type PaletteSource = { query: string; screens: NavItem[]; nav: ReturnType<typeof useSidebar>; theme: ReturnType<typeof useTheme> };
type Go = (href: string) => void;
/** A row found by the words of its label. */
type Command = PaletteItem & { label: string };

const keys = (...labels: string[]) => <span className="flex gap-0.5">{labels.map((k) => <Kbd key={k}>{k}</Kbd>)}</span>;

const screenItems = (screens: NavItem[], go: Go) => screens.map<Command>((n) => ({
  id: `go-${n.href}`, group: "Go to", label: n.label, icon: <n.icon />, onSelect: () => go(n.href),
  hint: HINTS[n.href] ? keys(...HINTS[n.href]) : undefined,
}));

function actionItems({ nav, theme }: PaletteSource, go: Go): Command[] {
  const dark = theme.theme === "dark";
  return [
    { id: "act-new", group: "Actions", label: "New chat", icon: <SquarePen />, onSelect: () => go("/ask"), hint: keys("⌘", "⇧", "O") },
    { id: "act-nav", group: "Actions", label: nav.expanded ? "Collapse sidebar" : "Expand sidebar", icon: <PanelLeft />, onSelect: nav.toggle, hint: keys("⌘", "\\") },
    { id: "act-theme", group: "Actions", label: dark ? "Switch to light theme" : "Switch to dark theme", icon: dark ? <Sun /> : <Moon />, onSelect: () => theme.toggle() },
  ];
}

const documentItems = (docs: Document[], go: Go) => docs.slice(0, PALETTE_MAX_DOCS).map<PaletteItem>((d) => ({
  id: `doc-${d.id}`, group: "Documents", label: `${docLabel(d)}, ${d.title}`, hint: d.department,
  icon: <FileText />, onSelect: () => go(`/documents/${d.id}`),
}));

/** Palette rows: matching documents first, then screens, then actions. */
export function usePaletteItems(source: PaletteSource): PaletteItem[] {
  const router = useRouter();
  const { query, screens, nav, theme } = source;
  const { data: docs } = useDocumentMatches(query);
  return useMemo(() => {
    const q = query.trim().toLowerCase();
    const matching = [...screenItems(screens, router.push), ...actionItems(source, router.push)].filter((i) => !q || i.label.toLowerCase().includes(q));
    return [...documentItems(q ? (docs ?? []) : [], router.push), ...matching];
  }, [query, docs, screens, nav.expanded, nav.toggle, theme.theme, theme.toggle, router]); // eslint-disable-line react-hooks/exhaustive-deps
}
