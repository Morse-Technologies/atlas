"use client";
import { usePeopleNames } from "@/features/hooks";
import { ErrorState } from "@/ui/cells";

/** Owners show as names; when the names fail to load, say so instead of leaving the owners blank. */
export function PeopleNamesError() {
  const { isError, refetch } = usePeopleNames();
  return isError ? <ErrorState what="people's names" onRetry={() => refetch()} className="mb-4" /> : null;
}
