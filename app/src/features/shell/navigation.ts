"use client";
import { FileText, FolderSync, LayoutDashboard, MessageSquareText, Settings, ShieldCheck, TriangleAlert, Users, Waypoints } from "lucide-react";
import { useMemo } from "react";
import { useAlerts, useCanOpenScreen, useFeature } from "@/features/hooks";
import type { ProFeature } from "@/lib/api";
import { hasScreen } from "@/lib/edition";
import type { NavItem } from "@/ui/organisms/AppRail";

export const SCREEN_TITLES: Record<string, string> = {
  dashboard: "Dashboard", ask: "Assistant", documents: "Documents", alerts: "Alerts", map: "Map",
  sources: "Sources", audit: "Audit", users: "Users", settings: "Settings",
};

const ALL_JUMPS: Record<string, string> = { d: "/dashboard", a: "/ask", o: "/documents", l: "/alerts", m: "/map", s: "/sources", u: "/users", t: "/audit", e: "/settings" };
/** The second letter of each "G then letter" jump, for the screens this edition has. */
export const JUMPS = Object.fromEntries(Object.entries(ALL_JUMPS).filter(([, href]) => hasScreen(href)));

/** A Pro screen shows as locked once the license is known not to include it. */
function useProScreen(feature: ProFeature) {
  const { enabled, isPending } = useFeature(feature);
  return { enabled, locked: !enabled && !isPending };
}

type Marks = { openCount?: number; alertsLocked: boolean; mapLocked: boolean };

const screenGroups = ({ openCount, alertsLocked, mapLocked }: Marks): NavItem[][] => [
  [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/ask", label: "Assistant", icon: MessageSquareText },
    { href: "/documents", label: "Documents", icon: FileText },
  ],
  [
    { href: "/alerts", label: "Alerts", icon: TriangleAlert, count: openCount, locked: alertsLocked },
    { href: "/map", label: "Map", icon: Waypoints, locked: mapLocked },
  ],
  [
    { href: "/sources", label: "Sources", icon: FolderSync },
    { href: "/audit", label: "Audit", icon: ShieldCheck },
    { href: "/users", label: "Users", icon: Users },
  ],
];

/** Sidebar groups for this edition and license: Pro screens are hidden in Core, locked without a license. */
export function useNavGroups() {
  const canOpen = useCanOpenScreen();
  const { data: alerts } = useAlerts();
  const alertsPro = useProScreen("alerts");
  const mapPro = useProScreen("map");
  const openCount = alertsPro.enabled ? (alerts?.filter((a) => a.status === "open").length ?? 0) : undefined;
  return useMemo(() => screenGroups({ openCount, alertsLocked: alertsPro.locked, mapLocked: mapPro.locked })
    .map((group) => group.filter((n) => hasScreen(n.href) && canOpen(n.href)))
    .filter((group) => group.length), [canOpen, openCount, alertsPro.locked, mapPro.locked]);
}

/** The sidebar groups, what sits below them, and all of it in one list. */
export function useScreens() {
  const canOpen = useCanOpenScreen();
  const groups = useNavGroups();
  const footer = useMemo<NavItem[]>(() => (canOpen("/settings") ? [{ href: "/settings", label: "Settings", icon: Settings }] : []), [canOpen]);
  const all = useMemo(() => [...groups.flat(), ...footer], [groups, footer]);
  return { groups, footer, all };
}
