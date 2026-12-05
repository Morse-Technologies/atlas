import { SourcesScreen } from "@/features/sources/SourcesScreen";
import { OnceHydrated } from "@/features/shell/OnceHydrated";

export const metadata = { title: "Sources" };

export default function Page() {
  return <OnceHydrated><SourcesScreen /></OnceHydrated>;
}
