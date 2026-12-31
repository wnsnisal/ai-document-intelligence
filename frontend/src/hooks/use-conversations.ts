import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  createConversation,
  deleteConversation,
  getConversation,
  listConversations,
  listMessages,
  sendMessage,
} from "@/lib/api/conversations";

import { usePagedQuery } from "./use-paged-query";

export const CONVERSATIONS_KEY = ["conversations"];
const SEND_KEY = ["send-message"];

type SendInput = {
  conversationId: number;
  question: string;
  /** How many messages were on screen when the question was sent. */
  messagesBefore: number;
};

/** All conversations, most recently used first. */
export function useConversations() {
  return usePagedQuery([...CONVERSATIONS_KEY, "list"], listConversations);
}

export function useConversation(id: number) {
  return useQuery({
    queryKey: [...CONVERSATIONS_KEY, id],
    queryFn: ({ signal }) => getConversation(id, signal),
  });
}

export function useMessages(conversationId: number) {
  return useQuery({
    queryKey: [...CONVERSATIONS_KEY, conversationId, "messages"],
    queryFn: ({ signal }) => listMessages(conversationId, signal),
  });
}

export function useCreateConversation() {
  return useMutation({ mutationFn: createConversation });
}

export function useDeleteConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteConversation,
    onSettled: () => queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY }),
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: SEND_KEY,
    mutationFn: ({ conversationId, question }: SendInput) =>
      sendMessage(conversationId, question),
    // Returning the promise keeps the question pending until the saved messages load.
    // The list changes too: this conversation moves to the top.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY }),
  });
}

/**
 * The last question sent in a conversation, with its status.
 *
 * It is read from the shared mutation cache, not from the component that sent it, so
 * a waiting question survives moving to another page and back.
 */
export function useLastSend(conversationId: number) {
  const sends = useMutationState({
    filters: { mutationKey: SEND_KEY },
    select: ({ state }) => ({
      status: state.status,
      error: state.error,
      input: state.variables as SendInput,
    }),
  });
  return sends.findLast((send) => send.input.conversationId === conversationId);
}
