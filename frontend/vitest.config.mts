import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    // The page shares the API's address, because jsdom enforces CORS like a browser.
    environmentOptions: { jsdom: { url: "http://api.test" } },
    include: ["tests/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/setup.ts"],
    // A fixed address, so a local .env file cannot change the tests.
    env: { NEXT_PUBLIC_API_URL: "http://api.test" },
  },
});
