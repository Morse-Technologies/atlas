import { Suspense } from "react";
import { DocumentsScreen } from "@/features/documents/DocumentsScreen";

export const metadata = { title: "Documents" };

/** The screen reads kind and view from the address, so it waits for it. */
export default function Page() {
  return (
    <Suspense>
      <DocumentsScreen />
    </Suspense>
  );
}
