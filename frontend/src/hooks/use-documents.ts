import {
  useInfiniteQuery,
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

const PAGE_SIZE = 50;
const DOCUMENTS_KEY = ["documents"];

/** All documents, newest first, loaded page by page. */
export function useDocuments() {
  return useInfiniteQuery({
    queryKey: DOCUMENTS_KEY,
    queryFn: ({ pageParam, signal }) =>
      listDocuments({ limit: PAGE_SIZE, offset: pageParam }, signal),
    initialPageParam: 0,
    // A full page means there may be more.
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined,
    select: (data) => data.pages.flat(),
  });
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
    onSettled: () => queryClient.invalidateQueries({ queryKey: DOCUMENTS_KEY }),
  });
}
