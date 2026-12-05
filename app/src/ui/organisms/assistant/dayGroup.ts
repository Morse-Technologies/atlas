import { clockNow } from "@/lib/clock";
import { MS_PER_DAY } from "@/lib/format";

const WEEK_DAYS = 7;

/** The heading a conversation goes under, by whole days since it was last used. */
export function dayGroup(iso: string) {
  const days = Math.floor((clockNow().getTime() - new Date(iso).getTime()) / MS_PER_DAY);
  if (days < 1) return "Today";
  if (days < 2) return "Yesterday";
  return days < WEEK_DAYS ? "This week" : "Earlier";
}
