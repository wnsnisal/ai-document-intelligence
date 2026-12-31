import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

import { Providers } from "@/components/providers";
import type { Conversation, Document, Message } from "@/lib/api/types";

const NOW = "2026-01-01T00:00:00Z";

/** Render with the real providers, and return a user who can click and type. */
export function renderApp(ui: ReactNode) {
  const user = userEvent.setup();
  render(<Providers>{ui}</Providers>);
  return user;
}

export function makeDocument(values: Partial<Document> = {}): Document {
  return {
    id: 1,
    title: "Handbook",
    description: null,
    original_filename: "handbook.pdf",
    file_size: 100,
    page_count: 2,
    chunk_count: 2,
    created_at: NOW,
    updated_at: NOW,
    ...values,
  };
}

export function makeConversation(values: Partial<Conversation> = {}): Conversation {
  return {
    id: 7,
    title: "Leave",
    document_id: 1,
    created_at: NOW,
    updated_at: NOW,
    ...values,
  };
}

export function makeMessage(values: Partial<Message> = {}): Message {
  return {
    id: 1,
    role: "user",
    content: "Question",
    found: null,
    sources: [],
    created_at: NOW,
    ...values,
  };
}

export function makeSource(page_number: number, text: string): Message["sources"][number] {
  return { document_id: 1, document_title: "Handbook", page_number, text, score: 0.8 };
}
