import axios from "axios";

/** An error with a message that can be shown to the user. */
export class ApiError extends Error {
  constructor(
    message: string,
    /** The HTTP status. Undefined when the backend did not answer. */
    readonly status?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

/** Response middleware: turn every failed request into an `ApiError`. */
export function toApiError(error: unknown): never {
  // A cancelled request is not a failure, for example when the user leaves the page.
  if (axios.isCancel(error) || !axios.isAxiosError(error)) throw error;

  if (!error.response) {
    // No answer: backend stopped, wrong URL or CORS.
    throw new ApiError(
      `Cannot reach the API at ${error.config?.baseURL}. Is the backend running?`,
    );
  }
  const { data, status } = error.response;
  throw new ApiError(
    readDetail(data) ?? `The request failed (${status}).`,
    status,
  );
}

/** FastAPI sends `detail` as text, or as a list for validation errors. */
function readDetail(data: unknown): string | undefined {
  const detail = (data as { detail?: unknown } | null | undefined)?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && typeof detail[0]?.msg === "string") {
    return detail[0].msg;
  }
  return undefined;
}
