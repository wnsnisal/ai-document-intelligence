import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, expect, test } from "vitest";

import { AppSidebar } from "@/components/app-sidebar";
import type { Conversation, Document } from "@/lib/api/types";

import { makeConversation, makeDocument, renderApp } from "./helpers";
import { navigation } from "./navigation";
import { API, server } from "./server";

/** What the fake backend has saved. */
let documents: Document[];
let conversations: Conversation[];

beforeEach(() => {
  documents = [makeDocument()];
  conversations = [makeConversation()];
  server.use(
    http.get(`${API}/documents`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      const offset = Number(query.get("offset"));
      return HttpResponse.json(
        documents.slice(offset, offset + Number(query.get("limit"))),
      );
    }),
    http.get(`${API}/conversations`, () => HttpResponse.json(conversations)),
    http.delete(`${API}/documents/1`, () => {
      documents = [];
      conversations = []; // the backend deletes the chats too
      return new HttpResponse(null, { status: 204 });
    }),
    http.delete(`${API}/conversations/7`, () => {
      conversations = [];
      return new HttpResponse(null, { status: 204 });
    }),
  );
});

const pdf = new File(["%PDF-"], "report.pdf", { type: "application/pdf" });

function replyToUpload(reply: () => Response) {
  server.use(http.post(`${API}/documents/upload`, reply));
}

async function openMenu(user: ReturnType<typeof renderApp>, title: string) {
  await user.click(await screen.findByRole("button", { name: `Actions for ${title}` }));
}

test("an uploaded document appears in the list", async () => {
  replyToUpload(() => {
    const document = makeDocument({ id: 2, title: "report" });
    documents = [document, ...documents];
    return HttpResponse.json(document, { status: 201 });
  });
  const user = renderApp(<AppSidebar />);
  await screen.findByText("Handbook");

  await user.upload(screen.getByLabelText("PDF file"), pdf);

  expect(await screen.findByText('"report" is ready')).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /report/ })).toHaveAttribute(
    "href",
    "/documents/2",
  );
});

test("a rejected upload shows the reason", async () => {
  replyToUpload(() =>
    HttpResponse.json({ detail: "PDF is password protected" }, { status: 422 }),
  );
  const user = renderApp(<AppSidebar />);

  await user.upload(screen.getByLabelText("PDF file"), pdf);

  expect(await screen.findByText("PDF is password protected")).toBeInTheDocument();
});

test("a document that was not indexed can be indexed again", async () => {
  documents = [makeDocument({ chunk_count: 0 })];
  server.use(
    http.post(`${API}/documents/1/index`, () => {
      documents = [makeDocument({ chunk_count: 2 })];
      return HttpResponse.json({ document_id: 1, chunk_count: 2 });
    }),
  );
  const user = renderApp(<AppSidebar />);
  expect(await screen.findByText("Not indexed")).toBeInTheDocument();

  await openMenu(user, "Handbook");
  await user.click(await screen.findByRole("menuitem", { name: "Retry indexing" }));

  expect(await screen.findByText('"Handbook" is ready')).toBeInTheDocument();
  expect(screen.queryByText("Not indexed")).not.toBeInTheDocument();
});

test("deleting asks first, and Cancel keeps the document", async () => {
  const user = renderApp(<AppSidebar />);

  await openMenu(user, "Handbook");
  await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
  await user.click(await screen.findByRole("button", { name: "Cancel" }));

  await waitFor(() =>
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
  );
  expect(documents).toHaveLength(1);
});

test("deleting a document also removes its chats from the list", async () => {
  const user = renderApp(<AppSidebar />);
  await screen.findByText("Leave");

  await openMenu(user, "Handbook");
  await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
  await user.click(await screen.findByRole("button", { name: "Delete" }));

  expect(await screen.findByText("No documents yet.")).toBeInTheDocument();
  expect(await screen.findByText("No chats yet.")).toBeInTheDocument();
});

test.each([
  ["/conversations/7", 1],
  ["/conversations/8", 0],
])("deleting a chat while at %s goes home %i times", async (pathname, times) => {
  navigation.pathname = pathname;
  const user = renderApp(<AppSidebar />);

  await openMenu(user, "Leave");
  await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
  await user.click(await screen.findByRole("button", { name: "Delete" }));

  expect(await screen.findByText("No chats yet.")).toBeInTheDocument();
  await screen.findByText('"Leave" was deleted');
  expect(navigation.push).toHaveBeenCalledTimes(times);
});

test("long lists load page by page", async () => {
  documents = Array.from({ length: 53 }, (_, index) =>
    makeDocument({ id: index + 1, title: `Document ${index + 1}` }),
  );
  const user = renderApp(<AppSidebar />);
  await screen.findByText("Document 50");
  expect(screen.queryByText("Document 51")).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Load more" }));

  expect(await screen.findByText("Document 53")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
});
