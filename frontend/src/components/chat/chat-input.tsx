"use client";

import { SendHorizontal } from "lucide-react";
import { useState, type FormEvent, type KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const MAX_LENGTH = 1000; // the same limit as the backend

export function ChatInput({
  disabled,
  autoFocus = false,
  onSend,
}: {
  disabled: boolean;
  autoFocus?: boolean;
  onSend: (question: string) => void;
}) {
  const [text, setText] = useState("");
  const question = text.trim();
  const canSend = !disabled && question !== "";

  function send() {
    if (!canSend) return;
    onSend(question);
    setText("");
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    send();
  }

  function handleKeyDown(event: KeyboardEvent) {
    // While composing (for example a Sinhala keyboard), Enter confirms the word.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) {
      return;
    }
    event.preventDefault();
    send();
  }

  return (
    <form className="flex items-end gap-2" onSubmit={handleSubmit}>
      <Textarea
        className="max-h-40 min-h-10"
        aria-label="Question"
        placeholder="Ask a question…"
        maxLength={MAX_LENGTH}
        autoFocus={autoFocus}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      <Button type="submit" size="icon-lg" aria-label="Send" disabled={!canSend}>
        <SendHorizontal aria-hidden />
      </Button>
    </form>
  );
}
