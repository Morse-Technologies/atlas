"use client";
import { Moon, Sun } from "lucide-react";
import Link from "next/link";
import { NavItem as RnNavItem } from "ravennight/src/components/molecules/NavItem";
import { Modal } from "@/ui/cells";
import type { NavItem } from "@/ui/organisms/AppRail";
import type { useAccountMenu } from "./AccountMenu";
import type { useTheme } from "./useTheme";

type Props = {
  open: boolean; onOpenChange: (open: boolean) => void; orgName: string; pathname: string;
  screens: NavItem[]; theme: ReturnType<typeof useTheme>; accountItems: ReturnType<typeof useAccountMenu>["items"];
};

/** Everything the bottom bar has no room for, on a phone. */
export function MoreSheet({ open, onOpenChange, orgName, pathname, screens, theme, accountItems }: Props) {
  const close = () => onOpenChange(false);
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Atlas" description={orgName}>
      <nav aria-label="All screens" className="flex flex-col gap-1 p-2">
        {screens.map((n) => (
          <RnNavItem key={n.href} as={Link} href={n.href} onClick={close} active={pathname.startsWith(n.href)}
            className="mb-0" label={n.label} icon={<n.icon strokeWidth={1.6} />} />
        ))}
        <ThemeRow theme={theme} />
        {/* a phone has no sidebar: the account actions live here */}
        <AccountRows items={accountItems} onPick={close} />
      </nav>
    </Modal>
  );
}

function ThemeRow({ theme: { theme, toggle } }: { theme: Props["theme"] }) {
  const dark = theme === "dark";
  return (
    <RnNavItem onClick={(e) => toggle(e)} className="mb-0" label={dark ? "Light theme" : "Dark theme"}
      icon={dark ? <Sun strokeWidth={1.6} /> : <Moon strokeWidth={1.6} />} />
  );
}

function AccountRows({ items, onPick }: { items: Props["accountItems"]; onPick: () => void }) {
  return items.map((item) => item === "separator" ? null : (
    <RnNavItem key={String(item.label)} onClick={() => { onPick(); item.onClick?.(); }} className="mb-0" label={String(item.label)} icon={item.icon} />
  ));
}
