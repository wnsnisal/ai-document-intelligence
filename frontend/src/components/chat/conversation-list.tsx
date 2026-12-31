"use client";

import { ConversationRow } from "@/components/chat/conversation-row";
import { PagedList } from "@/components/paged-list";
import { useConversations } from "@/hooks/use-conversations";

export function ConversationList() {
  return (
    <PagedList
      query={useConversations()}
      name="chats"
      renderItem={(conversation) => (
        <ConversationRow key={conversation.id} conversation={conversation} />
      )}
    />
  );
}
