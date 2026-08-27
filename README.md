# Ledger — media-tracker frontend

A React SPA for a personal media tracker: get recommendations, discover films/series/books, and keep a searchable record of everything you've watched and read. It consumes the Django/DRF backend described in [`api_contract_for_frontend.md`](./api_contract_for_frontend.md) — that contract is the single source of truth for endpoints and shapes.

Design direction is a minimalist **"Ledger"** — ink on warm paper, poster art carries the color, a catalog-index typographic system (Newsreader serif for titles, Inter for body, IBM Plex Mono for metadata).

---

## ⚠️ Contract corrections (live responses differ from the doc)

The contract says *"if anything here differs from the live response, the live response wins."* Four differences were found against the running backend and handled in the frontend. **The backend owner should reconcile these in `api_contract_for_frontend.md`:**



1. **`SlimWork.external_id` is a *string* for books.**
   The contract shows only the numeric case (`27205`). For books the id is a Google Books string (e.g. `"e_9MDwAAQBAJ"`); movies/tv stay numeric. Typed as `number | string`, and `POST /api/catalog/select/` is sent the value as-is. Verified end-to-end (a book search result opens correctly). — `src/types/api.ts`, `src/lib/api.ts`

2. **`profile_url` can be an empty string `""`, not just a URL.**
   Seen on artist credits (and it's currently `""` for every artist in the test data). Treated as "no image": Work Detail shows text-only credits, and Artist Detail falls back to an initials placeholder. — `src/pages/ArtistDetailPage.tsx`

3. **Book cover URLs are `http://books.google.com/...` (not HTTPS).**
   These load fine on the `http://localhost` dev origin, but a browser will **block them as mixed content when the app is served over HTTPS**. No frontend change is possible under the current contract — the backend should return HTTPS URLs (or proxy them) before production. — affects book posters in Discovery/Artist pages.

---

## Tech stack

- **Vite** + **React 19** + **TypeScript**
- **Tailwind CSS v4** (CSS-first tokens in `src/index.css`) + **shadcn/ui**-style primitives
- **React Router v7** for routing
- **TanStack Query v5** for all API data fetching (loading / error / cache)
- **React Context** for auth state (no Redux)

## Prerequisites

- Node 20+ and npm
- The backend running and reachable (default `http://localhost:8000`) with CORS allowing `http://localhost:5173`

## Setup

```bash
npm install
cp .env.example .env   # then edit if your backend isn't on localhost:8000
```

### Environment

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8000` | Base URL of the backend. No trailing slash. Never hardcoded. |

## Scripts

```bash
npm run dev       # dev server on http://localhost:5173 (strict port)
npm run build     # type-check + production build to dist/
npm run preview   # serve the production build locally
npm run lint      # type-check only (tsc --noEmit)
```

## Authentication

Token auth, no cookies/sessions. `POST /api/token/` (login) and `POST /api/register/` return a token, sent as `Authorization: Token <token>` on authenticated requests. The token is stored in `localStorage` and exposed via `AuthContext`. Any **401** clears the session and routes to `/login` (a protected route bounces there and returns you afterward).

Public browsing (catalog reads, artist, search, popular, `select`) works logged-out; recommendations and reviews require auth.

## Pages & routes

| Route | Page | Notes |
|---|---|---|
| `/` | Home / Recommendations | Input-first: mood text + media checkboxes → results → open. Auth-gated. |
| `/discovery` | Discovery | Type + genre chooser → popular; search is a `?q=` sub-state (films/series/books). |
| `/records` | My Records | Your reviews, searchable. Auth-required. |
| `/work/:id` | Work Detail | Shared hub: details, credits, reviews, add/edit/delete your review. |
| `/artist/:id` | Artist Detail | Portrait + full filmography; loops back to Work Detail. |
| `/login` | Login / Register | Toggle between sign-in and sign-up. |

**Design note:** artist images appear **only** on Artist Detail; Work Detail lists credits as text links by design.

## Project structure

```
src/
  components/
    ui/            shadcn-style primitives (button, input, checkbox, textarea, label)
    layout/        Nav, AppLayout
    RatingInput.tsx, SlimWorkCard.tsx, states.tsx, RequireAuth.tsx
  context/         AuthContext
  hooks/           useReviews, useWork, useCatalog, useDebounce
  lib/             api (typed client), query-client, format, utils
  pages/           Home, Discovery, MyRecords, WorkDetail, ArtistDetail, Login, NotFound
  types/           api.ts — TypeScript mirror of the contract shapes
```

The typed API client (`src/lib/api.ts`) is the only place that talks to the backend; every endpoint it exposes is defined in the contract — none are invented.

## Not built

- **Wishlist** — marked unavailable in the contract.
