import type { ReactNode } from "react";

import type { Message } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export function ChatMessage({ message }: { message: Message }) {
  const pages = [...new Set(message.sources.map((source) => source.page_number))];

  return (
    <Bubble role={message.role}>
      {message.content}
      {pages.length > 0 && (
        <span className="mt-2 block text-xs text-muted-foreground">
          {pages.length === 1 ? "Page" : "Pages"} {pages.join(", ")}
        </span>
      )}
    </Bubble>
  );
}

export function Bubble({
  role,
  children,
}: {
  role: Message["role"];
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "max-w-[85%] rounded-2xl px-4 py-2 text-sm whitespace-pre-wrap wrap-anywhere",
        role === "user"
          ? "self-end bg-primary text-primary-foreground"
          : "self-start bg-muted",
      )}
    >
      <span className="sr-only">{role === "user" ? "You: " : "Answer: "}</span>
      {children}
    </div>
  );
}
