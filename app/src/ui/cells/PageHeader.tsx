import type { ReactNode } from "react";
import { PageTitle } from "ravennight/src/components/molecules/PageTitle";

export { TitledCard as Card } from "ravennight/src/components/molecules/TitledCard";

/** The title row: a noun h1, one sentence carrying the finding, and real actions only. */
export function PageHeader({ subline, ...props }: { title: ReactNode; subline?: ReactNode; actions?: ReactNode; className?: string }) {
  return <PageTitle {...props} description={subline} />;
}
