/**
 * Typed fetch client for the media-tracker backend.
 *
 * - Base URL comes from `VITE_API_BASE_URL` (default http://localhost:8000).
 * - Token auth: `Authorization: Token <token>` on authenticated requests.
 * - A 401 on any request means "logged out" — the registered handler clears
 *   auth state so the app can redirect to login.
 */

import type {
  ArtistDetail,
  Genre,
  MediaType,
  MyReview,
  RecommendationsResponse,
  RegisterResponse,
  SlimWork,
  TokenResponse,
  Work,
  WorkReviews,
} from "@/types/api";

const BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000"
).replace(/\/+$/, "");

// Wired up by AuthContext so the client can read the token and react to 401s
// without importing React state.
let tokenGetter: () => string | null = () => null;
let unauthorizedHandler: () => void = () => {};

export function configureApi(opts: {
  getToken: () => string | null;
  onUnauthorized: () => void;
}) {
  tokenGetter = opts.getToken;
  unauthorizedHandler = opts.onUnauthorized;
}

/** An error carrying the HTTP status and a message safe to show a user. */
export class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, message: string, body: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

/**
 * Turn an error body into a friendly message. The backend uses two shapes:
 * `{ "error": "…" }` and DRF field errors `{ "field": ["msg", …] }`.
 * We don't assume a single fixed shape.
 */
function messageFromBody(status: number, body: unknown): string {
  if (body && typeof body === "object") {
    const record = body as Record<string, unknown>;
    if (typeof record.error === "string") return record.error;
    if (typeof record.detail === "string") return record.detail;
    // First field error we can find.
    for (const value of Object.values(record)) {
      if (typeof value === "string") return value;
      if (Array.isArray(value) && typeof value[0] === "string") return value[0];
    }
  }
  if (typeof body === "string" && body.trim()) return body;
  if (status === 401) return "You're signed out. Please log in again.";
  if (status === 404) return "We couldn't find that.";
  return `Something went wrong (${status}).`;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  /** Send the auth token if we have one. Default true. */
  auth?: boolean;
  signal?: AbortSignal;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = true, signal } = options;
  const headers: Record<string, string> = {};

  if (body !== undefined) headers["Content-Type"] = "application/json";

  const token = tokenGetter();
  if (auth && token) headers["Authorization"] = `Token ${token}`;

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    // Network failure / CORS / server down.
    throw new ApiError(
      0,
      "Can't reach the server. Check that the backend is running.",
      null,
    );
  }

  if (response.status === 401) {
    unauthorizedHandler();
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, messageFromBody(response.status, payload), payload);
  }

  return payload as T;
}

/**
 * The API surface. Only endpoints defined in the contract are exposed here.
 */
export const api = {
  // --- Auth ---
  login(username: string, password: string) {
    return request<TokenResponse>("/api/token/", {
      method: "POST",
      body: { username, password },
      auth: false,
    });
  },
  register(username: string, password: string, email: string) {
    return request<RegisterResponse>("/api/register/", {
      method: "POST",
      body: { username, password, email },
      auth: false,
    });
  },
  logout() {
    return request<void>("/api/logout/", { method: "POST" });
  },

  // --- Recommendations (Home) ---
  recommend(
    query: string,
    mediaTypes: MediaType[],
    opts?: { regenerate?: boolean; signal?: AbortSignal },
  ) {
    // `regenerate` is optional and defaults to false server-side — omit it for
    // normal requests, send `true` only for an explicit user re-roll (bypasses
    // the server's per-query cache and generates a fresh, slow batch).
    const body: { query: string; media_types: MediaType[]; regenerate?: boolean } = {
      query,
      media_types: mediaTypes,
    };
    if (opts?.regenerate) body.regenerate = true;
    return request<RecommendationsResponse>("/api/recommendations/", {
      method: "POST",
      body,
      signal: opts?.signal,
    });
  },
  pickRecommendation(title: string, mediaType: MediaType) {
    return request<Work>("/api/recommendations/pick/", {
      method: "POST",
      body: { title, media_type: mediaType },
    });
  },

  // --- Discovery / Catalog (public) ---
  popular(mediaType: "movie" | "tv", genreId?: number) {
    const query = genreId ? `?genre_id=${genreId}` : "";
    return request<SlimWork[]>(`/api/catalog/popular/${mediaType}/${query}`, {
      auth: false,
    });
  },
  search(q: string, mediaType: MediaType) {
    const params = new URLSearchParams({ q, media_type: mediaType });
    return request<SlimWork[]>(`/api/catalog/search/?${params.toString()}`, {
      auth: false,
    });
  },
  genres(mediaType: "movie" | "tv") {
    return request<Genre[]>(`/api/catalog/genres/${mediaType}/`, { auth: false });
  },

  // --- Work Detail (public) ---
  work(id: number) {
    return request<Work>(`/api/catalog/${id}/`, { auth: false });
  },
  workReviews(id: number) {
    // Auth is optional here: sending the token splits out `my_review`.
    return request<WorkReviews>(`/api/catalog/${id}/reviews/`);
  },
  selectWork(externalId: string, mediaType: MediaType) {
    return request<Work>("/api/catalog/select/", {
      method: "POST",
      body: { external_id: externalId, media_type: mediaType },
      auth: false,
    });
  },

  // --- Artist Detail (public) ---
  artist(id: number) {
    return request<ArtistDetail>(`/api/catalog/artists/${id}/`, { auth: false });
  },

  // --- My Records / Reviews (auth required) ---
  myReviews(q?: string) {
    const query = q ? `?q=${encodeURIComponent(q)}` : "";
    return request<MyReview[]>(`/api/reviews/${query}`);
  },
  getReview(pk: number) {
    return request<MyReview>(`/api/reviews/${pk}/`);
  },
  upsertReview(catalog: number, rating: number, reviewText: string) {
    return request<MyReview>("/api/reviews/", {
      method: "POST",
      body: { catalog, rating, review_text: reviewText },
    });
  },
  editReview(pk: number, patch: { rating?: number; review_text?: string }) {
    return request<MyReview>(`/api/reviews/${pk}/`, {
      method: "PATCH",
      body: patch,
    });
  },
  deleteReview(pk: number) {
    return request<void>(`/api/reviews/${pk}/`, { method: "DELETE" });
  },
};
