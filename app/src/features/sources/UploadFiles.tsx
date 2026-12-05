"use client";
import { X } from "lucide-react";
import { FileDrop } from "ravennight/src/components/molecules/FileDrop";
import { Button } from "@/ui/atoms";

/** The server accepts at most this many files per upload. */
export const MAX_UPLOAD_FILES = 50;

type Props = { files: File[]; onChange: (files: File[]) => void };

/** Drop zone plus a file picker, and the list of chosen files. */
export function UploadFiles({ files, onChange }: Props) {
  return (
    <div className="mt-5 flex flex-col gap-3">
      <FileDrop onFiles={(chosen) => onChange([...files, ...chosen].slice(0, MAX_UPLOAD_FILES))}
        title="Drop PDFs, Word or Excel files here, or choose them." hint={`Up to ${MAX_UPLOAD_FILES} files at a time.`} />
      <ChosenFiles files={files} onChange={onChange} />
    </div>
  );
}

function ChosenFiles({ files, onChange }: Props) {
  if (files.length === 0) return null;
  return (
    <ul aria-label="Chosen files" className="flex flex-col gap-1">
      {files.map((f, i) => (
        <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-2 rounded-control bg-raised px-3 py-1.5 text-small">
          <span className="truncate">{f.name}</span>
          <Button variant="ghost" size="icon" aria-label={`Remove ${f.name}`} onClick={() => onChange(files.filter((_, j) => j !== i))}>
            <X />
          </Button>
        </li>
      ))}
    </ul>
  );
}
