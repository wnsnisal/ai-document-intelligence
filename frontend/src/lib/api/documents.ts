import { api } from "./client";
import type { Document, IndexResult } from "./types";

export async function listDocuments(
  params: { limit: number; offset: number },
  signal?: AbortSignal,
): Promise<Document[]> {
  const { data } = await api.get<Document[]>("/documents", { params, signal });
  return data;
}

export async function getDocument(
  id: number,
  signal?: AbortSignal,
): Promise<Document> {
  const { data } = await api.get<Document>(`/documents/${id}`, { signal });
  return data;
}

/** Save a PDF and index it. `chunk_count` is 0 when only the indexing failed. */
export async function uploadDocument(file: File): Promise<Document> {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post<Document>("/documents/upload", form);
  return data;
}

export async function indexDocument(id: number): Promise<IndexResult> {
  const { data } = await api.post<IndexResult>(`/documents/${id}/index`);
  return data;
}

export async function deleteDocument(id: number): Promise<void> {
  await api.delete(`/documents/${id}`);
}
