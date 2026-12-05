"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, FileX } from "lucide-react";
import { useConversation, useDocument, useIsAdmin, usePeopleMap, useRelated, useSources } from "@/features/hooks";
import type { Document } from "@/lib/api/types";
import { demo } from "@/lib/demo";
import { CiteMark, Skeleton, buttonStyles } from "@/ui/atoms";
import { Disclosure, ErrorState, LoadingRows, docLabel, revOf } from "@/ui/cells";
import { DetailSection, DocumentHeader, Location, MetadataList, RelatedDocs, Revisions } from "@/ui/organisms/Documents";
import { Canvas } from "@/ui/templates/ShellLayout";
import { citedFile, citedHighlight, citedView, type CitedView } from "./citedView";
import { DocumentActions } from "./DeleteDocument";
import { PeopleNamesError } from "./PeopleNamesError";

const PdfViewer = dynamic(() => import("@/ui/organisms/PdfViewer"), {
  ssr: false,
  loading: () => <div className="flex-1 bg-raised p-6"><Skeleton className="mx-auto aspect-[1/1.414] w-full max-w-[900px]" /></div>,
});

/** For a format the viewer cannot show (spreadsheets): say so and offer the original. */
function NoPreview({ doc }: { doc: Document }) {
  return (
    <div className="grid flex-1 place-items-center bg-raised p-8">
      <div className="flex max-w-sm flex-col items-center text-center">
        <FileX aria-hidden className="size-6 text-muted" />
        <p className="mt-3 text-body font-medium">No preview for this format</p>
        {demo && <p className="mt-1 text-body text-muted">{demo.previewNote}</p>}
        {doc.originalUrl && <a href={doc.originalUrl} download className={`${buttonStyles({ variant: "outline" })} mt-4`}>Download the original</a>}
      </div>
    </div>
  );
}

/** Languages the server reports; anything else (or "" before detection) is not shown. */
const LANGUAGE_NAMES: Record<string, string> = { es: "Spanish", en: "English" };

const PreviewSkeleton = () => <div className="flex-1 bg-raised p-6"><Skeleton className="mx-auto aspect-[1/1.414] w-full max-w-[900px]" /></div>;

/** A document: its file beside what is known about it. */
export function DocumentScreen({ id }: { id: string }) {
  const view = citedView(useSearchParams());
  const { data: doc, isPending, isError, refetch } = useDocument(id);
  if (isError) return <Canvas><ErrorState what="this document" onRetry={() => refetch()} /></Canvas>;
  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <section aria-label="Document" className="flex min-h-[70vh] min-w-0 flex-1 flex-col lg:min-h-0">
        <ViewerBar view={view} doc={doc} />
        {isPending ? <PreviewSkeleton /> : <Preview doc={doc} view={view} />}
      </section>
      <aside aria-label="Document details" className="animate-[drawer-in_620ms_var(--ease-drawer)_both] border-border bg-ground lg:h-[calc((100dvh-66px)/var(--content-zoom))] lg:w-[360px] lg:flex-none lg:overflow-y-auto lg:border-l">
        {isPending ? <div className="p-5"><LoadingRows rows={6} pitch="h-9" /></div> : <DocumentColumn doc={doc} backHref={view.from ? `/ask/${view.from}` : undefined} />}
      </aside>
    </div>
  );
}

function ViewerBar({ view: { from, cite, page }, doc }: { view: CitedView; doc?: Document }) {
  return (
    <div className="flex h-11 flex-none items-center gap-2 border-b border-rule px-4 text-body">
      {from ? <BackToAnswer conversationId={from} /> : (
        <Link href="/documents" className="inline-flex items-center gap-1.5 text-muted hover:text-text"><ArrowLeft className="size-4" />Documents</Link>
      )}
      {cite && doc && <ShownSource n={Number(cite)} doc={doc} page={page} />}
    </div>
  );
}

function ShownSource({ n, doc, page }: { n: number; doc: Document; page: number }) {
  return (
    <span className="ml-auto inline-flex flex-none items-center gap-1.5 text-small whitespace-nowrap text-muted">
      <span className="hidden sm:inline">Showing source</span><CiteMark n={n} kind={doc.band} />
      <span className="hidden sm:inline">{docLabel(doc)} page {page}</span><span className="sm:hidden">p.{page}</span>
    </span>
  );
}

function Preview({ doc, view }: { doc: Document; view: CitedView }) {
  const { earlier, preview } = citedFile(doc, view.versionId);
  return (
    <>
      {earlier && <p role="status" className="border-b border-rule px-4 py-2 text-small text-muted">This answer cites revision {earlier.revision}, which is no longer the current one.</p>}
      {preview ? <PdfViewer src={preview} initialPage={view.page} highlight={citedHighlight(view, doc.band)} /> : <NoPreview doc={doc} />}
    </>
  );
}

/** Used rarely, so folded: older revisions, linked documents and where the file lives. */
function FoldedFacts({ doc }: { doc: Document }) {
  const related = useRelated(doc.id);
  const { data: sources } = useSources(useIsAdmin());
  return (
    <div className="flex flex-col border-t border-rule px-5 py-3">
      <Disclosure title="Revisions" aside={String(doc.versions.length)}><Revisions versions={doc.versions} current={doc.currentVersionId} /></Disclosure>
      <Disclosure title="Related" aside={related.data ? String(related.data.length) : undefined}>
        {related.isPending ? <LoadingRows rows={2} pitch="h-8" /> : related.isError ? <ErrorState what="related documents" onRetry={() => related.refetch()} />
          : <RelatedDocs items={related.data} />}
      </Disclosure>
      <Disclosure title="Location"><Location path={doc.path} source={sources?.find((s) => s.id === doc.sourceId)?.name ?? ""} /></Disclosure>
    </div>
  );
}

function DocumentColumn({ doc, backHref }: { doc: Document; backHref?: string }) {
  const people = usePeopleMap();
  const owner = doc.ownerId ? people.get(doc.ownerId) ?? null : null;
  const language = LANGUAGE_NAMES[doc.language];
  return (
    <>
      <DocumentHeader doc={doc} owner={owner} backHref={backHref} actions={<DocumentActions doc={doc} />} />
      <DetailSection title="Metadata">
        <PeopleNamesError />
        <MetadataList rows={doc.provenance} people={people} />
      </DetailSection>
      <FoldedFacts doc={doc} />
      <p className="px-5 pt-4 pb-6 text-small text-muted num">rev.{revOf(doc)}, {doc.versions.find((v) => v.id === doc.currentVersionId)?.pages} pages{language ? `, ${language}` : ""}</p>
    </>
  );
}

function BackToAnswer({ conversationId }: { conversationId: string }) {
  const conv = useConversation(conversationId);
  return (
    <Link href={`/ask/${conversationId}`} className="inline-flex min-w-0 items-center gap-1.5 text-muted hover:text-text">
      <ArrowLeft className="size-4 flex-none" />
      <span className="truncate">Back to the answer{conv.data ? `: ${conv.data.conversation.title}` : ""}</span>
    </Link>
  );
}
