"use client";

import { DocumentRow } from "@/components/documents/document-row";
import { PagedList } from "@/components/paged-list";
import { useDocuments } from "@/hooks/use-documents";

export function DocumentList() {
  return (
    <PagedList
      query={useDocuments()}
      name="documents"
      renderItem={(document) => <DocumentRow key={document.id} document={document} />}
    />
  );
}
