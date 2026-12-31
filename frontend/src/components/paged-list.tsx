import type { ReactNode } from "react";

import { LoadError } from "@/components/load-error";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { PagedQuery } from "@/hooks/use-paged-query";

/** A sidebar list with its loading, error, empty and "Load more" states. */
export function PagedList<Item>({
  query,
  name,
  renderItem,
}: {
  query: PagedQuery<Item>;
  /** Plural and lower case, for example "documents". */
  name: string;
  renderItem: (item: Item) => ReactNode;
}) {
  if (query.isPending) {
    return (
      <div className="space-y-2 px-2" role="status" aria-label={`Loading ${name}`}>
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
      </div>
    );
  }

  if (!query.data) {
    return (
      <LoadError
        title={`Could not load ${name}`}
        error={query.error}
        onRetry={query.refetch}
      />
    );
  }

  if (query.data.length === 0) {
    return <p className="px-2 text-sm text-muted-foreground">No {name} yet.</p>;
  }

  return (
    <>
      <ul className="space-y-1">{query.data.map(renderItem)}</ul>
      {query.hasNextPage && (
        <Button
          className="mt-2 w-full"
          size="sm"
          variant="ghost"
          disabled={query.isFetchingNextPage}
          onClick={() => query.fetchNextPage()}
        >
          {query.isFetchingNextPage ? "Loading…" : "Load more"}
        </Button>
      )}
    </>
  );
}
