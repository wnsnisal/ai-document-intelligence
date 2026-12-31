import type { ReactNode } from "react";

import { MessageSources } from "@/components/chat/message-sources";
import type { Message } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export function ChatMessage({ message }: { message: Message }) {
  return (
    <Bubble role={message.role}>
      {message.content}
      {message.sources.length > 0 && <MessageSources sources={message.sources} />}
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
