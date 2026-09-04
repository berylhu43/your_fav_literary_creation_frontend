/**
 * TypeScript types that mirror the response shapes in
 * `api_contract_for_frontend.md`. These are the contract — if the live
 * backend disagrees, the live response wins and this file must be corrected.
 */

export type MediaType = "movie" | "tv" | "book";

/** An artist reference embedded in credits. */
export interface Artist {
  id: number;
  name: string;
  /** Empty string when no image (never null). */
  profile_url: string;
}

/** Credits grouped by role on a full Work. Any group may be empty. */
export interface Credits {
  directors: Artist[];
  actors: Artist[];
  authors: Artist[];
}

/** Full work detail — `GET /api/catalog/<id>/`, select, pick. */
export interface Work {
  id: number;
  title: string;
  media_type: MediaType;
  release_year: number | null;
  pages: number | null;
  runtime: number | null;
  episodes: number | null;
  cover_url: string | null;
  description: string | null;
  genres: string[];
  average_rating: number | null;
  credits: Credits;
}

/**
 * Search results, popular film/tv, and filmography items.
 * Note: identified by `external_id`, not a persisted `id`. To open one,
 * POST it to `/api/catalog/select/` to obtain a real Work with an `id`.
 * Filmography items may additionally carry `character` (cast) or
 * `jobs` (crew); either may be absent/null.
 */
export interface SlimWork {
  // Numeric (TMDB) for movies/tv, but a string (Google Books id) for books.
  // The contract shows only the numeric case; live responses use both.
  external_id: string;
  media_type: MediaType;
  title: string;
  year: string | null;
  poster_url: string | null;
  character?: string | null;
  jobs?: string[] | null;
}

/** A review shown on a work's page (anyone's). `rating` is a string. */
export interface PublicReview {
  id: number;
  user: string;
  rating: string;
  review_text: string;
  created_at: string;
}

/** The current user's own review. `catalog` is the work id. */
export interface MyReview {
  id: number;
  catalog: number;
  title: string;
  media_type: MediaType;
  rating: string;
  review_text: string;
  created_at: string;
}

/** `GET /api/catalog/<id>/reviews/` */
export interface WorkReviews {
  my_review: PublicReview | null;
  other_reviews: PublicReview[];
}

/** A genre option — `GET /api/catalog/genres/{movie,tv}/` */
export interface Genre {
  id: number;
  name: string;
}

/**
 * A single recommendation — a title, not yet a persisted work.
 * Note: the live API also returns `year` (a string), which the contract
 * doc omits. Per "live response wins", it's included here as optional.
 */
export interface Recommendation {
  title: string;
  media_type: MediaType;
  reason: string;
  year?: string | null;
}

/** `POST /api/recommendations/` */
export interface RecommendationsResponse {
  recommendations: Recommendation[];
}

/** `POST /api/token/` */
export interface TokenResponse {
  token: string;
}

/** `POST /api/register/` */
export interface RegisterResponse {
  token: string;
  username: string;
}

/** Artist detail — `GET /api/catalog/artists/<id>/` */
export interface ArtistDetail {
  artist: Artist;
  cast: SlimWork[];
  crew: SlimWork[];
  has_filmography: boolean;
}
