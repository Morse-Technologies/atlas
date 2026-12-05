import type { Alert, Severity } from "@/lib/api/types";

/** Worst first. */
export const SEVERITIES: readonly Severity[] = ["high", "medium", "low"];

export const bySeverity = (a: Alert, b: Alert) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity);
