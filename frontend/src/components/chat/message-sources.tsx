"use client";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { Message } from "@/lib/api/types";

type Source = Message["sources"][number];

/** One button per page. Each opens the text the answer was based on. */
export function MessageSources({ sources }: { sources: Source[] }) {
  const pages = Map.groupBy(
    sources,
    (source) => `${source.document_id}:${source.page_number}`,
  );

  return (
    <div className="mt-2 flex flex-wrap gap-1">
      {[...pages].map(([key, pageSources]) => (
        <PageSource key={key} sources={pageSources} />
      ))}
    </div>
  );
}

/** Several parts of the same page can support one answer. */
function PageSource({ sources }: { sources: Source[] }) {
  const { document_title, page_number } = sources[0];

  return (
    <Sheet>
      <SheetTrigger render={<Button size="xs" variant="outline" />}>
        Page {page_number}
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="wrap-anywhere">{document_title}</SheetTitle>
          <SheetDescription>
            Page {page_number}: the text this answer is based on
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-4">
          {sources.map((source, index) => (
            <blockquote
              key={index}
              className="border-l-2 pl-3 text-sm whitespace-pre-wrap wrap-anywhere"
            >
              {source.text}
            </blockquote>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
