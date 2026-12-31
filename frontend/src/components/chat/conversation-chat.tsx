"use client";

import { useEffect, useRef } from "react";

import { ChatInput } from "@/components/chat/chat-input";
import { ChatLayout } from "@/components/chat/chat-layout";
import { Bubble, ChatMessage } from "@/components/chat/chat-message";
import { LoadError } from "@/components/load-error";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  useConversation,
  useLastSend,
  useMessages,
  useSendMessage,
} from "@/hooks/use-conversations";
import { useDocument } from "@/hooks/use-documents";
import { isNotFound } from "@/lib/api/interceptors";

export function ConversationChat({ conversationId }: { conversationId: number }) {
  const conversation = useConversation(conversationId);
  const document = useDocument(conversation.data?.document_id ?? null);
  const messages = useMessages(conversationId);
  const send = useSendMessage();
  const lastSend = useLastSend(conversationId);

  const count = messages.data?.length ?? 0;
  // Once the saved messages are loaded, they replace the waiting question.
  const unsaved =
    lastSend && lastSend.status !== "success" && count === lastSend.input.messagesBefore
      ? lastSend
      : undefined;

  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [count, unsaved?.status]);

  function ask(question: string) {
    send.mutate({ conversationId, question, messagesBefore: count });
  }

  if (messages.isPending || conversation.isPending) {
    return <Spinner className="m-auto" />;
  }
  // After a delete, the old data is still in the cache: do not keep showing it.
  if (!messages.data || !conversation.data || isNotFound(conversation.error)) {
    return (
      <LoadError
        title="Could not open the chat"
        error={conversation.error ?? messages.error}
        onRetry={() => {
          messages.refetch();
          conversation.refetch();
        }}
      />
    );
  }

  return (
    <ChatLayout
      title={document.data?.title ?? conversation.data.title ?? "Chat"}
      input={
        <ChatInput
          disabled={lastSend?.status === "pending"}
          // The first question was typed on the document page. Keep typing here.
          autoFocus={lastSend !== undefined}
          onSend={ask}
        />
      }
    >
      {messages.data.map((message) => (
        <ChatMessage key={message.id} message={message} />
      ))}
      {unsaved && <Bubble role="user">{unsaved.input.question}</Bubble>}
      {unsaved?.status === "pending" && (
        <p
          className="flex items-center gap-2 text-sm text-muted-foreground"
          role="status"
        >
          <Spinner aria-hidden /> Thinking…
        </p>
      )}
      {unsaved?.status === "error" && (
        <Alert variant="destructive">
          <AlertTitle>Your question was not answered</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>{unsaved.error?.message}</p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => ask(unsaved.input.question)}
            >
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <div ref={end} />
    </ChatLayout>
  );
}
