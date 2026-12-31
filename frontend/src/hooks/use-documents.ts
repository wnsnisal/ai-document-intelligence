import { useInfiniteQuery } from "@tanstack/react-query";

import { listDocuments } from "@/lib/api/documents";

const PAGE_SIZE = 50;

/** All documents, newest first, loaded page by page. */
export function useDocuments() {
  return useInfiniteQuery({
    queryKey: ["documents"],
    queryFn: ({ pageParam, signal }) =>
      listDocuments({ limit: PAGE_SIZE, offset: pageParam }, signal),
    initialPageParam: 0,
    // A full page means there may be more.
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined,
    select: (data) => data.pages.flat(),
  });
}
