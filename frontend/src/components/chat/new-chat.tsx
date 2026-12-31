"use client";

import { useRouter } from "next/navigation";

import { ChatInput } from "@/components/chat/chat-input";
import { ChatLayout } from "@/components/chat/chat-layout";
import { LoadError } from "@/components/load-error";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { useCreateConversation, useSendMessage } from "@/hooks/use-conversations";
import { useDocument } from "@/hooks/use-documents";
import { isNotFound } from "@/lib/api/interceptors";

/** The conversation is created with the first question, so none is saved empty. */
export function NewChat({ documentId }: { documentId: number }) {
  const router = useRouter();
  const document = useDocument(documentId);
  const create = useCreateConversation();
  const send = useSendMessage();

  function start(question: string) {
    create.mutate(documentId, {
      onSuccess: ({ id }) => {
        // The answer takes seconds: open the conversation and wait for it there.
        send.mutate({ conversationId: id, question, messagesBefore: 0 });
        router.push(`/conversations/${id}`);
      },
    });
  }

  if (document.isPending) return <Spinner className="m-auto" />;
  // After a delete, the old data is still in the cache: do not keep showing it.
  if (!document.data || isNotFound(document.error)) {
    return (
      <LoadError
        title="Could not open the document"
        error={document.error}
        onRetry={document.refetch}
      />
    );
  }

  const notIndexed = document.data.chunk_count === 0;
  return (
    <ChatLayout
      title={document.data.title}
      input={
        <ChatInput disabled={notIndexed || create.isPending} onSend={start} />
      }
    >
      <p className="m-auto text-center text-muted-foreground">
        Ask anything about this document, in English or Sinhala.
      </p>
      {notIndexed && (
        <Alert>
          <AlertTitle>This document is not indexed</AlertTitle>
          <AlertDescription>
            Questions cannot be answered yet. If it has a file, choose Retry indexing in
            its menu.
          </AlertDescription>
        </Alert>
      )}
      {create.isError && (
        <Alert variant="destructive">
          <AlertTitle>Could not start the chat</AlertTitle>
          <AlertDescription>{create.error.message}</AlertDescription>
        </Alert>
      )}
    </ChatLayout>
  );
}
