import { createEvent, fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { ChatInput } from "@/components/chat/chat-input";

import { renderApp } from "./helpers";

function setup(disabled = false) {
  const onSend = vi.fn();
  const user = renderApp(<ChatInput disabled={disabled} onSend={onSend} />);
  return { onSend, user, input: screen.getByRole("textbox", { name: "Question" }) };
}

test("Enter sends the trimmed question and clears the input", async () => {
  const { onSend, user, input } = setup();

  await user.type(input, "  Hello  {Enter}");

  expect(onSend).toHaveBeenCalledExactlyOnceWith("Hello");
  expect(input).toHaveValue("");
});

test("Shift+Enter starts a new line", async () => {
  const { onSend, user, input } = setup();

  await user.type(input, "one{Shift>}{Enter}{/Shift}two");

  expect(input).toHaveValue("one\ntwo");
  expect(onSend).not.toHaveBeenCalled();
});

test("Enter does not send while a word is being composed", async () => {
  const { onSend, user, input } = setup();
  await user.type(input, "නිවාඩු");

  const enter = createEvent.keyDown(input, { key: "Enter", isComposing: true });
  fireEvent(input, enter);

  expect(onSend).not.toHaveBeenCalled();
});

test("a blank question cannot be sent", async () => {
  const { onSend, user, input } = setup();

  await user.type(input, "   {Enter}");

  expect(onSend).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
});

test("a disabled input keeps the text", async () => {
  const { onSend, user, input } = setup(true);

  await user.type(input, "Next question{Enter}");

  expect(onSend).not.toHaveBeenCalled();
  expect(input).toHaveValue("Next question");
});
