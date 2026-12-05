"use client";
import { QUERY_FRESH_MS } from "@/lib/queryTimes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { shouldRetryWrite } from "@/lib/api/retry";
import { ToastHost } from "ravennight/src/components/molecules/shared/ToastHost";

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    // Stale-while-revalidate: cached data shows instantly and refreshes quietly on focus or after 30 s.
    // Failed writes retry with the same variables, so the same idempotency key.
    () => new QueryClient({ defaultOptions: { queries: { staleTime: QUERY_FRESH_MS, refetchOnWindowFocus: true, retry: 1 }, mutations: { retry: shouldRetryWrite } } }),
  );
  return (
    <QueryClientProvider client={client}>
      {children}
      <ToastHost />
    </QueryClientProvider>
  );
}
