import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  createConversation,
  getConversation,
  listMessages,
  sendMessage,
} from "@/lib/api/conversations";

const SEND_KEY = ["send-message"];

type SendInput = {
  conversationId: number;
  question: string;
  /** How many messages were on screen when the question was sent. */
  messagesBefore: number;
};

export function useConversation(id: number) {
  return useQuery({
    queryKey: ["conversations", id],
    queryFn: ({ signal }) => getConversation(id, signal),
  });
}

export function useMessages(conversationId: number) {
  return useQuery({
    queryKey: ["conversations", conversationId, "messages"],
    queryFn: ({ signal }) => listMessages(conversationId, signal),
  });
}

export function useCreateConversation() {
  return useMutation({ mutationFn: createConversation });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: SEND_KEY,
    mutationFn: ({ conversationId, question }: SendInput) =>
      sendMessage(conversationId, question),
    // Returning the promise keeps the question pending until the saved messages load.
    onSuccess: (_answer, { conversationId }) =>
      queryClient.invalidateQueries({ queryKey: ["conversations", conversationId] }),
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
