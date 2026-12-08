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

The same SPA is packaged as a native desktop app with [Tauri 2](https://tauri.app). It runs entirely on your machine: on launch it starts the Django backend locally, and stops it when you quit. Nothing is hosted, so you bring your own API keys and start with an empty database.

### Setup

**1. Clone both repos side by side.** The app finds the backend by looking next to this repo:

```bash
mkdir media-ledger && cd media-ledger
git clone https://github.com/berylhu43/your_fav_literary_creation.git
git clone https://github.com/berylhu43/your_fav_literary_creation_frontend.git
```

```
media-ledger/
  your_fav_literary_creation/            # backend (Django)
  your_fav_literary_creation_frontend/   # this repo
```

**2. Set up the backend.** It needs a virtualenv at `.venv`, because that is the Python the app runs. See the [backend README](https://github.com/berylhu43/your_fav_literary_creation#getting-started) for details.

```bash
cd your_fav_literary_creation
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env    # fill in DJANGO_SECRET_KEY, DEBUG=True, and your API keys
python manage.py migrate
cd ..
```

The API keys are your own: TMDB (movies/TV), Google Books (books) and DeepSeek (recommendations). Each feature works only if its key is set.

**3. Build the app.** You need Node 20+ and the Rust toolchain ([rustup](https://rustup.rs)).

```bash
cd your_fav_literary_creation_frontend
npm install
npm run desktop:build
```

The app ends up in `src-tauri/target/release/bundle/` (`macos/Media Ledger.app` on a Mac). Drag it into Applications. Open it and register an account on the login page.

The build is unsigned. If macOS says it can't be opened, right-click the app → Open the first time.

### How it works

- **The backend location is fixed at build time.** It defaults to `../your_fav_literary_creation` relative to this repo. If you move the backend, rebuild, or build with `MEDIA_LEDGER_BACKEND_DIR=/path/to/backend npm run desktop:build`. The build prints a warning if it can't find `manage.py` there.
- **Starting and stopping.** On launch the app runs `.venv/bin/python manage.py runserver 127.0.0.1:8000 --noreload` in the backend folder, and kills it on quit. If something is already listening on port 8000 (for example you started Django yourself), it uses that and starts nothing.
- **Logs.** Backend output goes to `~/Library/Logs/com.berylhu43.medialedger/backend.log` on macOS. Check it first if the app shows errors.
- **Frontend changes** only reach the app after `npm run desktop:build` again. For development, `npm run desktop:dev` opens a native window against the Vite dev server with hot reload.
- **Routing** uses `HashRouter`, because there is no server in the app to fall back to `index.html` on deep links.
- **CORS.** The backend allows the Tauri origins `tauri://localhost` (macOS/Linux) and `http://tauri.localhost` (Windows).
