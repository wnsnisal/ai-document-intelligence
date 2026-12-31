import { setupServer } from "msw/node";

export const API = "http://api.test";

/** Answers HTTP requests in tests, so axios and its interceptor really run. */
export const server = setupServer();
