import { http, HttpResponse } from "msw";
import { describe, expect, test } from "vitest";

import { listMessages } from "@/lib/api/conversations";
import { listDocuments } from "@/lib/api/documents";
import { ApiError } from "@/lib/api/interceptors";

import { makeMessage } from "./helpers";
import { API, server } from "./server";

const PAGE = { limit: 50, offset: 0 };

describe("error interceptor", () => {
  test.each([
    [
      "text detail",
      () => HttpResponse.json({ detail: "File is not a PDF" }, { status: 422 }),
      "File is not a PDF",
      422,
    ],
    [
      "validation list",
      () => HttpResponse.json({ detail: [{ msg: "Too long" }] }, { status: 422 }),
      "Too long",
      422,
    ],
    [
      "not JSON",
      () => HttpResponse.html("<h1>Bad gateway</h1>", { status: 502 }),
      "The request failed (502).",
      502,
    ],
    [
      "no answer",
      () => HttpResponse.error(),
      `Cannot reach the API at ${API}. Is the backend running?`,
      undefined,
    ],
  ])("%s becomes a readable error", async (_name, reply, message, status) => {
    server.use(http.get(`${API}/documents`, reply));

    const error = await listDocuments(PAGE).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ message, status });
  });

  test("a cancelled request is not reported as an API error", async () => {
    server.use(http.get(`${API}/documents`, () => HttpResponse.json([])));

    const error = await listDocuments(PAGE, AbortSignal.abort()).catch(
      (reason: unknown) => reason,
    );

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(ApiError);
  });
});

test("listMessages loads conversations longer than one request", async () => {
  const saved = Array.from({ length: 230 }, (_, index) => makeMessage({ id: index }));
  server.use(
    http.get(`${API}/conversations/7/messages`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      const offset = Number(query.get("offset"));
      return HttpResponse.json(saved.slice(offset, offset + Number(query.get("limit"))));
    }),
  );

  expect(await listMessages(7)).toEqual(saved);
});
