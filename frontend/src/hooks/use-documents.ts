import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  deleteDocument,
  getDocument,
  indexDocument,
  listDocuments,
  uploadDocument,
} from "@/lib/api/documents";

import { CONVERSATIONS_KEY } from "./use-conversations";
import { usePagedQuery } from "./use-paged-query";

const DOCUMENTS_KEY = ["documents"];

/** All documents, newest first, loaded page by page. */
export function useDocuments() {
  return usePagedQuery(DOCUMENTS_KEY, listDocuments);
}

/** One document. Pass null when there is none to load. */
export function useDocument(id: number | null) {
  return useQuery({
    queryKey: [...DOCUMENTS_KEY, id],
    queryFn: ({ signal }) => getDocument(id!, signal),
    enabled: id !== null,
  });
}

export function useUploadDocument() {
  return useDocumentMutation(uploadDocument);
}

export function useIndexDocument() {
  return useDocumentMutation(indexDocument);
}

export function useDeleteDocument() {
  return useDocumentMutation(deleteDocument);
}

/** A change to the documents. Everything about documents is loaded again afterwards. */
function useDocumentMutation<Input, Result>(
  mutationFn: (input: Input) => Promise<Result>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Input) => mutationFn(input),
    // Also after an error: the document may have been deleted in another tab.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: DOCUMENTS_KEY }),
        // Deleting a document deletes its conversations.
        queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY }),
      ]),
  });
}
