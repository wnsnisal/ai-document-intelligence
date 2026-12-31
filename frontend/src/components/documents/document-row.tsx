"use client";

import { FileText, RefreshCw, Trash2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { DeleteDialog } from "@/components/delete-dialog";
import { SidebarRow } from "@/components/sidebar-row";
import { Badge } from "@/components/ui/badge";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { useDeleteDocument, useIndexDocument } from "@/hooks/use-documents";
import type { Document } from "@/lib/api/types";

export function DocumentRow({ document }: { document: Document }) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const index = useIndexDocument();
  const remove = useDeleteDocument();
  const router = useRouter();
  const pathname = usePathname();
  const href = `/documents/${document.id}`;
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

  async function handleDelete() {
    await remove.mutateAsync(document.id);
    if (pathname === href) router.push("/");
  }

  return (
    <>
      <SidebarRow
        href={href}
        icon={<FileText aria-hidden />}
        title={document.title}
        subtitle={describePages(document)}
        status={
          index.isPending ? (
            <Spinner aria-label="Indexing" />
          ) : (
            notIndexed && <Badge variant="outline">Not indexed</Badge>
          )
        }
        menuItems={
          <>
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
          </>
        }
      />
      <DeleteDialog
        kind="document"
        name={document.title}
        consequence={`"${document.title}" and all chats about it will be deleted.`}
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        isDeleting={remove.isPending}
        onDelete={handleDelete}
      />
    </>
  );
}

function describePages({ page_count }: Document): string {
  if (page_count === null) return "No file";
  return page_count === 1 ? "1 page" : `${page_count} pages`;
}
