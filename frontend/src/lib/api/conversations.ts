import { api } from "./client";
import type { Conversation, Message } from "./types";

const MESSAGES_PER_REQUEST = 100; // the most the backend allows

export async function createConversation(documentId: number): Promise<Conversation> {
  const { data } = await api.post<Conversation>("/conversations", {
    document_id: documentId,
  });
  return data;
}

/** Most recently used first. */
export async function listConversations(
  params: { limit: number; offset: number },
  signal?: AbortSignal,
): Promise<Conversation[]> {
  const { data } = await api.get<Conversation[]>("/conversations", { params, signal });
  return data;
}

export async function deleteConversation(id: number): Promise<void> {
  await api.delete(`/conversations/${id}`);
}

export async function getConversation(
  id: number,
  signal?: AbortSignal,
): Promise<Conversation> {
  const { data } = await api.get<Conversation>(`/conversations/${id}`, { signal });
  return data;
}

/** The whole conversation, oldest message first. */
export async function listMessages(
  conversationId: number,
  signal?: AbortSignal,
): Promise<Message[]> {
  const messages: Message[] = [];
  while (true) {
    const { data } = await api.get<Message[]>(
      `/conversations/${conversationId}/messages`,
      { params: { limit: MESSAGES_PER_REQUEST, offset: messages.length }, signal },
    );
    messages.push(...data);
    if (data.length < MESSAGES_PER_REQUEST) return messages;
  }
}

/** Ask a question. Returns the answer; the backend saves both messages. */
export async function sendMessage(
  conversationId: number,
  question: string,
): Promise<Message> {
  const { data } = await api.post<Message>(
    `/conversations/${conversationId}/messages`,
    { question },
  );
  return data;
}
