"use client";
import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { BarList as RnBarList } from "ravennight/src/components/molecules/BarList";
import { KpiStrip as RnKpiStrip } from "ravennight/src/components/molecules/KpiStrip";
import { ColumnChart } from "ravennight/src/components/organisms/ColumnChart";
import { cn } from "@/lib/cn";
import { fmtDayMonth, fmtNum, fmtWeekday } from "@/lib/format";
import { useGrow } from "@/lib/gsapIn";
import { CountUp } from "@/ui/atoms/CountUp";

export { KeyValues } from "ravennight/src/components/molecules/KeyValues";

function linkTo(href: string) {
  return function wrap(content: ReactNode) {
    return <Link href={href} className="block rounded-control outline-offset-4 transition-opacity hover:opacity-80">{content}</Link>;
  };
}

/** KPI tiles; a figure with a destination is a link. */
export function KpiStrip({ items, className }: {
  items: { label: string; value: ReactNode; note?: ReactNode; href?: string }[];
  className?: string;
}) {
  const kpis = items.map(({ href, value, ...kpi }) => ({ ...kpi, value: <CountUp value={value} />, link: href ? linkTo(href) : undefined }));
  return <RnKpiStrip className={className} items={kpis} />;
}

/** A few figures on one line, without tiles: for a screen whose real content is below. */
export function StatLine({ items, className }: { items: { label: string; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("flex flex-wrap gap-x-8 gap-y-2", className)}>
      {items.map((item) => (
        <div key={item.label} className="flex items-baseline gap-2">
          <dd className="order-1 text-section font-semibold num"><CountUp value={item.value} /></dd>
          <dt className="order-2 text-small text-muted">{item.label}</dt>
        </div>
      ))}
    </dl>
  );
}

/** Questions per day, today in the accent, not-found as a cap. */
export function DayBars({ data, height }: { data: { day: string; questions: number; notFound: number }[]; height?: number }) {
  const chart = useRef<HTMLDivElement>(null);
  useGrow(chart, { selector: "[data-bar]", axis: "y" });
  const columns = data.map((d) => ({
    key: d.day, value: d.questions, part: d.notFound,
    title: `${fmtDayMonth(d.day)}: ${d.questions} questions, ${d.notFound} not found`,
    label: <>{fmtWeekday(d.day).slice(0, 2)}<span className="block">{fmtDayMonth(d.day).split(" ")[0]}</span></>,
  }));
  const summary = `Questions per day over the last ${data.length} days. Today: ${data[data.length - 1]?.questions} questions.`;
  return <div ref={chart} className="w-full"><ColumnChart columns={columns} summary={summary} height={height} /></div>;
}

/** A one-figure ranking. */
export function BarList({ rows, unit }: { rows: { label: ReactNode; value: number; href?: string }[]; unit?: string }) {
  const bars = rows.map(({ label, value }) => ({ label, value, display: <>{fmtNum(value)}{unit && <span className="sr-only"> {unit}</span>}</> }));
  return <RnBarList rows={bars} />;
}
