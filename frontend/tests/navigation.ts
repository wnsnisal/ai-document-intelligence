import { vi } from "vitest";

/** Stands in for the Next.js router. */
export const navigation = { push: vi.fn(), pathname: "/" };
