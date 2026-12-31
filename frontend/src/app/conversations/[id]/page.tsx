import { Suspense } from "react";

import { ConversationChat } from "@/components/chat/conversation-chat";
import { Spinner } from "@/components/ui/spinner";

export default function ConversationPage({
  params,
}: PageProps<"/conversations/[id]">) {
  return (
    <Suspense fallback={<Spinner className="m-auto" />}>
      {/* The key gives every conversation its own state. */}
      {params.then(({ id }) => (
        <ConversationChat key={id} conversationId={Number(id)} />
      ))}
    </Suspense>
  );
}
