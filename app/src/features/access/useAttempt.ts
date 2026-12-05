"use client";
import { useState } from "react";

/** One request at a time: whether it is running, and what to tell the person when it fails. */
export function useAttempt() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Runs the work and answers whether it succeeded. After a success it stays busy until `release`. */
  const run = async (work: () => Promise<void>, explain: (err: unknown) => string) => {
    setBusy(true);
    setError(null);
    try {
      await work();
      return true;
    } catch (err: unknown) {
      setError(explain(err));
      setBusy(false);
      return false;
    }
  };
  return { busy, error, setError, run, release: () => setBusy(false) };
}
