import type { components } from "./schema";

/** Short names for the types generated from FastAPI (`npm run gen:api`). */
export type Document = components["schemas"]["DocumentRead"];
export type IndexResult = components["schemas"]["IndexResult"];
export type Conversation = components["schemas"]["ConversationRead"];
export type Message = components["schemas"]["MessageRead"];
