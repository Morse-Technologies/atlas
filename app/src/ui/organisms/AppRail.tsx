"use client";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Ellipsis, Lock, Moon, PanelLeftClose, PanelLeftOpen, Sun } from "lucide-react";
import { NavItem as RnNavItem } from "ravennight/src/components/molecules/NavItem";
import { DockBar, type DockItem } from "ravennight/src/components/organisms/DockBar";
import { RailLabel, SideRail } from "ravennight/src/components/organisms/SideRail";
import { useRef, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { usePopOnIncrease } from "@/lib/gsapIn";
import { Avatar, Mark } from "@/ui/atoms";
import { Menu } from "@/ui/cells";
import { HOME_PATH } from "@/lib/edition";
import { useCursorTip } from "./CursorTip";
import { PeekPanel, usePeek } from "./RailPeek";

export type NavItem = { href: string; label: string; icon: LucideIcon; count?: number; locked?: boolean };

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/* Sidebar ----------------------------------------------------------------------------------------- */
/* A box only marks where you are or what you are about to press; the other rows are their icon. */
const railRow = "mb-0 px-[9px] [&:not(.rn-active):not([data-hover])]:border-transparent [&:not(.rn-active):not([data-hover])]:bg-transparent";

const navName = (it: NavItem) => (it.locked ? `${it.label}, Atlas Pro` : it.count ? `${it.label}, ${it.count} open` : it.label);

function NavMarks({ it, expanded }: { it: NavItem; expanded: boolean }) {
  const badge = useRef<HTMLSpanElement>(null);
  usePopOnIncrease(badge, it.count);
  return (
    <>
      {it.count ? (
        <span ref={badge} className={cn(
          "absolute grid h-[18px] min-w-[18px] place-items-center rounded-full bg-text px-1 pt-px text-xs leading-none font-bold text-surface num transition-[left,top,right] duration-[var(--dur-3)] ease-in-out",
          expanded ? "top-3 right-2.5" : "top-0.5 left-5",
        )}>{it.count}</span>
      ) : null}
      {it.locked && <Lock aria-hidden className={cn("absolute size-2.5", expanded ? "top-[15px] right-3" : "bottom-1.5 left-[25px]")} strokeWidth={2.5} />}
    </>
  );
}

function NavLink({ it, pathname, expanded, onIntent, peekRef }: {
  it: NavItem; pathname: string; expanded: boolean; onIntent?: (href: string) => void;
  peekRef?: (el: HTMLAnchorElement | null) => void;
}) {
  const active = isActive(pathname, it.href);
  const name = navName(it);
  return (
    <RnNavItem as={Link} href={it.href} ref={peekRef} data-tip={name} aria-label={expanded ? undefined : name} aria-current={active ? "page" : undefined}
      onPointerEnter={() => onIntent?.(it.href)} onFocus={() => onIntent?.(it.href)} active={active} className={railRow}
      icon={<it.icon strokeWidth={1.6} />} label={<RailLabel expanded={expanded}>{it.label}</RailLabel>}>
      <NavMarks it={it} expanded={expanded} />
    </RnNavItem>
  );
}

type SidebarProps = {
  groups: NavItem[][]; footer: NavItem[]; pathname: string; user?: { name: string; email: string; hue: number };
  expanded: boolean; onToggleExpanded: () => void;
  theme: "light" | "dark"; onToggleTheme: (e: MouseEvent) => void; accountItems: ComponentProps<typeof Menu>["items"];
  onIntent?: (href: string) => void;
  /** Optional hover preview for one item (collapsed rail only). */
  peek?: { href: string; content: ReactNode };
};

/** Collapsed (56px icon rail) or expanded (232px with labels); width moves on the in-out curve. */
export function AppSidebar(props: SidebarProps) {
  const { groups, footer, pathname, expanded, onIntent, peek } = props;
  const preview = usePeek(!expanded && !!peek);
  const { node, handlers } = useCursorTip(!expanded && !preview.open);
  const links = (items: NavItem[]) => items.map((it) => (
    <NavLink key={it.href} it={it} pathname={pathname} expanded={expanded} onIntent={onIntent} peekRef={peek?.href === it.href ? preview.bind : undefined} />
  ));
  return (
    <SideRail aria-label="Main" expanded={expanded} {...handlers} className="hidden md:flex" brand={<Brand expanded={expanded} />} groups={groups.map(links)}
      footer={<>{links(footer)}<RailControls {...props} />{props.user && <AccountRow user={props.user} {...props} />}</>}>
      {node}
      {peek && <PeekPanel {...preview}>{peek.content}</PeekPanel>}
    </SideRail>
  );
}

function Brand({ expanded }: { expanded: boolean }) {
  return (
    <Link href={HOME_PATH} data-tip="Atlas" aria-label="Atlas home" className="mb-1 flex h-10 shrink-0 items-center gap-2.5 rounded-card px-1.5 text-text">
      <Mark className="size-7 flex-none" />
      <RailLabel expanded={expanded}><span className="text-section font-medium">Atlas</span></RailLabel>
    </Link>
  );
}

/** The theme and the width of the rail. */
function RailControls({ theme, onToggleTheme, expanded, onToggleExpanded }: SidebarProps) {
  const ThemeIcon = theme === "dark" ? Sun : Moon;
  const FoldIcon = expanded ? PanelLeftClose : PanelLeftOpen;
  const themeName = theme === "dark" ? "Light theme" : "Dark theme";
  return (
    <>
      <RnNavItem onClick={onToggleTheme} data-tip={themeName} className={railRow}
        aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} icon={<ThemeIcon strokeWidth={1.6} />}
        label={<RailLabel expanded={expanded}>{themeName}</RailLabel>} />
      <RnNavItem onClick={onToggleExpanded} data-tip="Expand sidebar" aria-expanded={expanded} className={railRow}
        aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"} icon={<FoldIcon strokeWidth={1.6} />}
        label={<RailLabel expanded={expanded}>Collapse</RailLabel>} />
    </>
  );
}

function AccountRow({ user, expanded, accountItems }: SidebarProps & { user: NonNullable<SidebarProps["user"]> }) {
  return (
    <Menu align="start" items={accountItems} trigger={
      <RnNavItem data-tip={user.name} aria-label={`Account: ${user.name}`} className={cn(railRow, "mt-1 h-12 px-[7px] [&>span:first-child]:size-6")}
        icon={<Avatar name={user.name} hue={user.hue} size={24} />}
        label={<RailLabel expanded={expanded}><span className="block text-left text-body text-text">{user.name}</span><span className="block text-left text-small">{user.email}</span></RailLabel>} />
    } />
  );
}

/** The bottom bar's count: pops when it goes up. */
function CountBadge({ count }: { count: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  usePopOnIncrease(ref, count);
  return <span ref={ref} className="absolute top-1.5 left-1/2 ml-2 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-text px-1 pt-px text-xs leading-none font-bold text-surface num">{count}</span>;
}

/** Below 768px the sidebar becomes a bottom bar with labels: the Ravens Night dock. */
export function BottomBar({ items, pathname, onMore }: { items: NavItem[]; pathname: string; onMore: () => void }) {
  const dock: DockItem[] = items.map((it) => ({
    key: it.href, label: it.label, icon: <it.icon strokeWidth={1.6} />, active: isActive(pathname, it.href),
    badge: it.count ? <CountBadge count={it.count} /> : undefined, as: Link, props: { href: it.href },
  }));
  const more: DockItem = { key: "more", label: "More", icon: <Ellipsis strokeWidth={1.6} />, props: { onClick: onMore } };
  return <DockBar label="Main" className="md:hidden" items={[...dock, more]} />;
}
