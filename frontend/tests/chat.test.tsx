import { screen, waitFor, within } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { useState } from "react";
import { beforeEach, expect, test } from "vitest";

import { ConversationChat } from "@/components/chat/conversation-chat";
import { NewChat } from "@/components/chat/new-chat";
import type { Message } from "@/lib/api/types";

import {
  makeConversation,
  makeDocument,
  makeMessage,
  makeSource,
  renderApp,
} from "./helpers";
import { navigation } from "./navigation";
import { API, server } from "./server";

/** What the fake backend has saved. */
let saved: Message[];
let created: unknown[];

beforeEach(() => {
  saved = [];
  created = [];
  server.use(
    http.get(`${API}/documents/1`, () => HttpResponse.json(makeDocument())),
    http.get(`${API}/conversations/7`, () => HttpResponse.json(makeConversation())),
    http.get(`${API}/conversations/7/messages`, () => HttpResponse.json(saved)),
    http.post(`${API}/conversations`, async ({ request }) => {
      created.push(await request.json());
      return HttpResponse.json(makeConversation({ title: null }), { status: 201 });
    }),
    http.post(`${API}/conversations/7/messages`, async ({ request }) => {
      const { question } = (await request.json()) as { question: string };
      await delay(50);
      const answer = makeMessage({
        id: saved.length + 2,
        role: "assistant",
        content: `Answer to ${question}`,
        found: true,
      });
      saved = [
        ...saved,
        makeMessage({ id: saved.length + 1, content: question }),
        answer,
      ];
      return HttpResponse.json(answer, { status: 201 });
    }),
  );
});

function failNextMessage() {
  server.use(
    http.post(
      `${API}/conversations/7/messages`,
      () => HttpResponse.json({ detail: "Rate limit reached" }, { status: 503 }),
      { once: true },
    ),
  );
}

const input = () => screen.findByRole("textbox", { name: "Question" });

test("shows the question at once, then the answer", async () => {
  const user = renderApp(<ConversationChat conversationId={7} />);

  await user.type(await input(), "How long?{Enter}");

  expect(await screen.findByText("Thinking…")).toBeInTheDocument();
  expect(screen.getByText("How long?")).toBeInTheDocument();
  expect(await screen.findByText("Answer to How long?")).toBeInTheDocument();
  expect(screen.getAllByText("How long?")).toHaveLength(1);
  expect(screen.queryByText("Thinking…")).not.toBeInTheDocument();
});

test("a failed question stays on screen and can be sent again", async () => {
  failNextMessage();
  const user = renderApp(<ConversationChat conversationId={7} />);

  await user.type(await input(), "How long?{Enter}");

  expect(await screen.findByText("Rate limit reached")).toBeInTheDocument();
  expect(screen.getByText("How long?")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Try again" }));

  expect(await screen.findByText("Answer to How long?")).toBeInTheDocument();
  expect(screen.queryByText("Rate limit reached")).not.toBeInTheDocument();
});

test("a page button shows all the text used from that page", async () => {
  saved = [
    makeMessage({
      role: "assistant",
      content: "14 days",
      sources: [
        makeSource(3, "First part"),
        makeSource(3, "Second part"),
        makeSource(5, "Other page"),
      ],
    }),
  ];
  const user = renderApp(<ConversationChat conversationId={7} />);

  expect(await screen.findByRole("button", { name: "Page 5" })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Page 3" }));

  const panel = within(await screen.findByRole("dialog"));
  expect(panel.getByText("First part")).toBeInTheDocument();
  expect(panel.getByText("Second part")).toBeInTheDocument();
  expect(panel.queryByText("Other page")).not.toBeInTheDocument();
});

test("a missing conversation shows the reason", async () => {
  const missing = () =>
    HttpResponse.json({ detail: "Conversation not found" }, { status: 404 });
  server.use(
    http.get(`${API}/conversations/7`, missing),
    http.get(`${API}/conversations/7/messages`, missing),
  );
  renderApp(<ConversationChat conversationId={7} />);

  expect(await screen.findByText("Conversation not found")).toBeInTheDocument();
});

test("a conversation is created only with the first question", async () => {
  const user = renderApp(<NewChat documentId={1} />);
  const question = await input();
  expect(created).toEqual([]);

  await user.type(question, "How long?{Enter}");

  await waitFor(() =>
    expect(navigation.push).toHaveBeenCalledWith("/conversations/7"),
  );
  expect(created).toEqual([{ document_id: 1 }]);
  await waitFor(() => expect(saved).toHaveLength(2));
});

test("the user can keep typing after the first question", async () => {
  function App() {
    const [opened, setOpened] = useState(false);
    navigation.push.mockImplementation(() => setOpened(true));
    return opened ? <ConversationChat conversationId={7} /> : <NewChat documentId={1} />;
  }
  const user = renderApp(<App />);
  await user.type(await input(), "How long?{Enter}");
  await screen.findByText("Answer to How long?");

  await user.keyboard("And sick leave?");

  expect(await input()).toHaveValue("And sick leave?");
});

test("a document that is not indexed cannot be asked", async () => {
  server.use(
    http.get(`${API}/documents/1`, () =>
      HttpResponse.json(makeDocument({ chunk_count: 0 })),
    ),
  );
  const user = renderApp(<NewChat documentId={1} />);

  await user.type(await input(), "How long?{Enter}");

  expect(screen.getByText("This document is not indexed")).toBeInTheDocument();
  expect(created).toEqual([]);
});
