"use client";

import { FileText } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDocuments } from "@/hooks/use-documents";
import type { Document } from "@/lib/api/types";

export function DocumentList() {
  const documents = useDocuments();

  if (documents.isPending) {
    return (
      <div className="space-y-2 px-2" role="status" aria-label="Loading documents">
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
      </div>
    );
  }

  if (!documents.data) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Could not load documents</AlertTitle>
        <AlertDescription className="space-y-2">
          <p>{documents.error?.message}</p>
          <Button size="sm" variant="outline" onClick={() => documents.refetch()}>
            Try again
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (documents.data.length === 0) {
    return <p className="px-2 text-sm text-muted-foreground">No documents yet.</p>;
  }

  return (
    <>
      <ul className="space-y-1">
        {documents.data.map((document) => (
          <DocumentRow key={document.id} document={document} />
        ))}
      </ul>
      {documents.hasNextPage && (
        <Button
          className="mt-2 w-full"
          size="sm"
          variant="ghost"
          disabled={documents.isFetchingNextPage}
          onClick={() => documents.fetchNextPage()}
        >
          {documents.isFetchingNextPage ? "Loading…" : "Load more"}
        </Button>
      )}
    </>
  );
}

function DocumentRow({ document }: { document: Document }) {
  return (
    <li className="flex items-center gap-2 rounded-md px-2 py-1.5">
      <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm" title={document.title}>
          {document.title}
        </p>
        <p className="text-xs text-muted-foreground">{describePages(document)}</p>
      </div>
      {/* Without chunks, questions about this document find nothing. */}
      {document.chunk_count === 0 && <Badge variant="outline">Not indexed</Badge>}
    </li>
  );
}

function describePages({ page_count }: Document): string {
  if (page_count === null) return "No file";
  return page_count === 1 ? "1 page" : `${page_count} pages`;
}
