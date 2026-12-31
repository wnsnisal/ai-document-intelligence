import { useInfiniteQuery, type QueryKey } from "@tanstack/react-query";

const PAGE_SIZE = 50;

/** A list from the backend that is loaded page by page. */
export function usePagedQuery<Item>(
  queryKey: QueryKey,
  fetchPage: (
    params: { limit: number; offset: number },
    signal: AbortSignal,
  ) => Promise<Item[]>,
) {
  return useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam, signal }) =>
      fetchPage({ limit: PAGE_SIZE, offset: pageParam }, signal),
    initialPageParam: 0,
    // A full page means there may be more.
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined,
    select: (data) => data.pages.flat(),
  });
}

export type PagedQuery<Item> = ReturnType<typeof usePagedQuery<Item>>;
