"use client";
import { Ellipsis, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "ravennight/src/components/molecules/shared/toast";
import { newKey, useCanEditMetadata, useDeleteDocument } from "@/features/hooks";
import type { Document } from "@/lib/api/types";
import { Button } from "@/ui/atoms";
import { DangerConfirm, Menu } from "@/ui/cells";
import { EditMetadata } from "./EditMetadata";

const WARNING = "Removes the uploaded file from Atlas for good. It stops appearing in search, lists and the map.";

function DeleteConfirm({ doc, onKeep }: { doc: Document; onKeep: () => void }) {
  const router = useRouter();
  const remove = useDeleteDocument();
  const confirm = () => remove.mutateAsync({ id: doc.id, key: newKey() }).then(
    () => { toast.success(`${doc.title} was deleted`); router.replace("/documents"); },
    (e: Error) => { toast.error(e.message); throw e; },
  );
  return (
    <div className="animate-enter rounded-card bg-raised p-4">
      <DangerConfirm warning={WARNING} holdLabel="Hold to delete" doneLabel="Deleted" onConfirm={confirm} onKeep={onKeep} />
    </div>
  );
}

/** What a person with editor_metadata can do with a document. Only an upload can be deleted: a folder document belongs to the folder's owner. */
export function DocumentActions({ doc }: { doc: Document }) {
  const [deleting, setDeleting] = useState(false);
  if (!useCanEditMetadata()) return null;
  return (
    <div role="group" aria-label="Actions" className="mt-4">
      {deleting ? <DeleteConfirm doc={doc} onKeep={() => setDeleting(false)} /> : (
        <div className="flex items-center gap-2">
          <EditMetadata doc={doc} />
          {doc.sourceKind === "upload" && (
            <Menu align="start" trigger={<Button variant="ghost" size="icon" aria-label="More actions"><Ellipsis /></Button>}
              items={[{ label: "Delete document…", icon: <Trash2 />, tone: "danger", onClick: () => setDeleting(true) }]} />
          )}
        </div>
      )}
    </div>
  );
}
