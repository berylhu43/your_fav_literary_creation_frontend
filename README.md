# Ledger — media-tracker frontend

A React SPA for a personal media tracker: get recommendations, discover films/series/books, and keep a searchable record of everything you've watched and read. It consumes the Django/DRF backend described in [`api_contract_for_frontend.md`](./api_contract_for_frontend.md) — that contract is the single source of truth for endpoints and shapes.

Design direction is a minimalist **"Ledger"** — ink on warm paper, poster art carries the color, a catalog-index typographic system (Newsreader serif for titles, Inter for body, IBM Plex Mono for metadata).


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

## Desktop app (Tauri)

The same SPA is packaged as a native desktop app with [Tauri 2](https://tauri.app), for local use against the Django backend on `127.0.0.1:8000`.

Prerequisites: the Rust toolchain (`rustup`) in addition to Node.

```bash
npm run desktop:dev     # opens a native window against the Vite dev server
npm run desktop:build   # builds the app into src-tauri/target/release/bundle/
```

- **The app starts the backend itself.** On launch it runs `.venv/bin/python manage.py runserver 127.0.0.1:8000 --noreload` in the backend project and stops it on quit. If something is already listening on port 8000 (you started Django yourself), it uses that and starts nothing.
- The backend location defaults to `~/Desktop/your_fav_literary_creation`. To change it, set `MEDIA_LEDGER_BACKEND_DIR` when building (or when launching from a terminal).
- Backend output goes to `~/Library/Logs/com.berylhu43.medialedger/backend.log`.
- The backend allows the Tauri origins in CORS: `tauri://localhost` (macOS/Linux) and `http://tauri.localhost` (Windows).
- Routing uses `HashRouter`, because there is no server in the app to fall back to `index.html` on deep links.
