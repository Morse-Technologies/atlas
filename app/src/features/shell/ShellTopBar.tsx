"use client";
import { useIsFetching } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { isDemoApi } from "@/lib/api";
import { useMod } from "@/lib/platform";
import { Kbd, Pill, Spinner } from "@/ui/atoms";
import { TopBar } from "@/ui/templates/ShellLayout";

type Props = { orgName: string; section: string; onSearch: () => void };

export function ShellTopBar({ orgName, section, onSearch }: Props) {
  return (
    <TopBar scope={<><span className="truncate text-text">{orgName}</span><span aria-hidden>/</span><span className="truncate">{section}</span>{isDemoApi && <Pill className="ml-auto sm:ml-2">Demo data</Pill>}</>}>
      <UpdatingMark />
      <SearchButton onClick={onSearch} />
    </TopBar>
  );
}

function UpdatingMark() {
  const fetching = useIsFetching();
  return (
    <span aria-hidden className={`inline-flex items-center gap-1.5 text-small text-muted transition-opacity duration-[var(--dur-2)] ${fetching ? "opacity-100" : "opacity-0"}`}>
      {/* mounted only while reading: its loop keeps running when merely transparent */}
      {fetching ? <><Spinner className="size-3" />Updating</> : null}
    </span>
  );
}

function SearchButton({ onClick }: { onClick: () => void }) {
  const mod = useMod();
  return (
    <button type="button" onClick={onClick} data-style="secondary"
      className="rn-btn rn-surface-sunk hidden h-9 w-72 items-center gap-2 rounded-xl px-3 text-body text-fg-muted lg:flex">
      <Search aria-hidden className="size-4" strokeWidth={1.5} />
      <span className="flex-1 text-left">Search or ask</span>
      <Kbd>{mod === "⌘" ? "⌘K" : "Ctrl K"}</Kbd>
    </button>
  );
}
