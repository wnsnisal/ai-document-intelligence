"use client";

import { DocumentRow } from "@/components/documents/document-row";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDocuments } from "@/hooks/use-documents";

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
