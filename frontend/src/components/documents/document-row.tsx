"use client";

import { Ellipsis, FileText, RefreshCw, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { DeleteDocumentDialog } from "@/components/documents/delete-document-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { useIndexDocument } from "@/hooks/use-documents";
import type { Document } from "@/lib/api/types";

export function DocumentRow({ document }: { document: Document }) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const index = useIndexDocument();
  // Without chunks, questions about this document find nothing.
  const notIndexed = document.chunk_count === 0;

  function handleRetry() {
    index.mutate(document.id, {
      onSuccess: () => toast.success(`"${document.title}" is ready`),
      onError: (error) =>
        toast.error(`Could not index "${document.title}"`, {
          description: error.message,
        }),
    });
  }

  return (
    <li className="flex items-center gap-2 rounded-md py-1.5 pl-2">
      <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm" title={document.title}>
          {document.title}
        </p>
        <p className="text-xs text-muted-foreground">{describePages(document)}</p>
      </div>
      {index.isPending ? (
        <Spinner aria-label="Indexing" />
      ) : (
        notIndexed && <Badge variant="outline">Not indexed</Badge>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${document.title}`}
            />
          }
        >
          <Ellipsis aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto">
          {/* A document without a file has no text to index. */}
          {notIndexed && document.page_count !== null && (
            <DropdownMenuItem disabled={index.isPending} onClick={handleRetry}>
              <RefreshCw aria-hidden />
              Retry indexing
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setConfirmingDelete(true)}
          >
            <Trash2 aria-hidden />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteDocumentDialog
        document={document}
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
      />
    </li>
  );
}

function describePages({ page_count }: Document): string {
  if (page_count === null) return "No file";
  return page_count === 1 ? "1 page" : `${page_count} pages`;
}
