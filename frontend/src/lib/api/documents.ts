import { api } from "./client";
import type { Document } from "./types";

export async function listDocuments(
  params: { limit: number; offset: number },
  signal?: AbortSignal,
): Promise<Document[]> {
  const { data } = await api.get<Document[]>("/documents", { params, signal });
  return data;
}
