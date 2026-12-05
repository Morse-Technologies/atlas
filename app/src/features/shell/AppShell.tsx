"use client";
import { usePathname, useRouter } from "next/navigation";
import { ViewTransition, useCallback, useEffect, useState, type ReactNode } from "react";
import { useAlerts, useCanOpenScreen, useFeature, useMe, usePrefetchScreen } from "@/features/hooks";
import { hasScreen } from "@/lib/edition";
import { AppSidebar, BottomBar } from "@/ui/organisms/AppRail";
import { ShellLayout } from "@/ui/templates/ShellLayout";
import { useAccountMenu } from "./AccountMenu";
import { AlertsPeek } from "./AlertsPeek";
import { MoreSheet } from "./MoreSheet";
import { SCREEN_TITLES, useScreens } from "./navigation";
import { RenewalBanner } from "./RenewalBanner";
import { ShellPalette } from "./ShellPalette";
import { ShellTopBar } from "./ShellTopBar";
import { useShellShortcuts } from "./useShellShortcuts";
import { useSidebar } from "./useSidebar";
import { useTheme } from "./useTheme";

const BOTTOM_BAR_ITEMS = 4;

/** The signed-in person; whoever must change their password is sent to do it. */
function useSignedIn() {
  const router = useRouter();
  const { data: me } = useMe();
  useEffect(() => { if (me?.mustChangePassword) router.replace("/password"); }, [me?.mustChangePassword, router]);
  return me;
}

function useShell() {
  const theme = useTheme();
  const nav = useSidebar();
  const [palette, setPalette] = useState(false);
  const [more, setMore] = useState(false);
  const togglePalette = useCallback(() => setPalette((o) => !o), []);
  useShellShortcuts({ onPalette: togglePalette, onToggleNav: nav.toggle, canOpen: useCanOpenScreen() });
  return { theme, nav, palette, setPalette, more, setMore };
}

/** The screen under the bars; a new key per section plays the page transition. */
function ScreenArea({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      <div className="flex min-h-0 flex-1 flex-col"><RenewalBanner />{children}</div>
    </ViewTransition>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const me = useSignedIn();
  const shell = useShell();
  const screens = useScreens();
  const account = useAccountMenu();
  const orgName = me?.orgName ?? "";
  const root = pathname.split("/")[1] ?? "";
  return (
    <ShellLayout
      rail={<ShellRail shell={shell} screens={screens} user={me ?? undefined} accountItems={account.items} />}
      topbar={<ShellTopBar orgName={orgName} section={SCREEN_TITLES[root] ?? ""} onSearch={() => shell.setPalette(true)} />}
      bottomBar={<BottomBar items={screens.all.slice(0, BOTTOM_BAR_ITEMS)} pathname={pathname} onMore={() => shell.setMore(true)} />}
    >
      <ScreenArea key={root}>{children}</ScreenArea>
      <ShellPalette open={shell.palette} onOpenChange={shell.setPalette} screens={screens.all} nav={shell.nav} theme={shell.theme} />
      {account.sheet}
      <MoreSheet open={shell.more} onOpenChange={shell.setMore} orgName={orgName} pathname={pathname} screens={screens.all} theme={shell.theme} accountItems={account.items} />
    </ShellLayout>
  );
}

type RailProps = {
  shell: ReturnType<typeof useShell>; screens: ReturnType<typeof useScreens>;
  user: ReturnType<typeof useMe>["data"]; accountItems: ReturnType<typeof useAccountMenu>["items"];
};

function ShellRail({ shell: { nav, theme }, screens, user, accountItems }: RailProps) {
  const pathname = usePathname();
  const prefetch = usePrefetchScreen();
  const { data: alerts } = useAlerts();
  const alertsPro = useFeature("alerts");
  const peek = alertsPro.enabled && hasScreen("/alerts") ? { href: "/alerts", content: <AlertsPeek alerts={alerts ?? []} /> } : undefined;
  return (
    <AppSidebar
      groups={screens.groups} footer={screens.footer} pathname={pathname} user={user} peek={peek}
      expanded={nav.expanded} onToggleExpanded={nav.toggle} onIntent={prefetch}
      theme={theme.theme} onToggleTheme={(e) => theme.toggle(e)} accountItems={accountItems}
    />
  );
}
