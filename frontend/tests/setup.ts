import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { toast } from "sonner";
import { afterAll, afterEach, beforeAll, vi } from "vitest";

import { navigation } from "./navigation";
import { server } from "./server";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: navigation.push }),
  usePathname: () => navigation.pathname,
}));

// jsdom does not implement these browser features.
Element.prototype.scrollIntoView = vi.fn();
window.matchMedia = (query) =>
  ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }) as unknown as MediaQueryList;

// A request without a handler fails the test instead of reaching the network.
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  toast.dismiss();
  server.resetHandlers();
  navigation.push.mockReset();
  navigation.pathname = "/";
});
afterAll(() => server.close());
