import axios from "axios";

import { toApiError } from "./interceptors";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

/** Every call to the backend goes through this client. */
export const api = axios.create({ baseURL: API_URL });

api.interceptors.response.use((response) => response, toApiError);
