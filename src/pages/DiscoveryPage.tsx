import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";
import { ApiError } from "@/lib/api";
import { useGenres, usePopular, useSearch } from "@/hooks/useCatalog";
import type { MediaType, SlimWork } from "@/types/api";
import { cn } from "@/lib/utils";
import { SlimWorkCard, SlimWorkSkeleton } from "@/components/SlimWorkCard";
import { ErrorState } from "@/components/states";

const MEDIA_OPTIONS: { value: MediaType; label: string }[] = [
  { value: "movie", label: "Film" },
  { value: "tv", label: "Series" },
  { value: "book", label: "Book" },
];

export function DiscoveryPage() {
  const [params, setParams] = useSearchParams();
  const type = params.get("type") as MediaType | null;
  const genreId = params.get("genre");
  const q = params.get("q") ?? "";
  const isSearch = q.trim().length > 0;

  /** Merge changes into the URL search params (drops empty values). */
  function patch(next: Record<string, string | null>) {
    setParams(
      (prev) => {
        const merged = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(next)) {
          if (value === null || value === "") merged.delete(key);
          else merged.set(key, value);
        }
        return merged;
      },
      { replace: false },
    );
  }

  return (
    <div>
      <header>
        <p className="eyebrow mb-3">Discovery</p>
        <h1 className="text-4xl md:text-5xl">Find something.</h1>
      </header>

      {/* Controls */}
      <div className="mt-8 flex flex-col gap-5 border-b border-line pb-8">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <MediaTypeToggle
            value={type}
            onChange={(value) => patch({ type: value, genre: null })}
          />
          {!isSearch && (type === "movie" || type === "tv") && (
            <GenreSelect
              type={type}
              value={genreId}
              onChange={(value) => patch({ genre: value })}
            />
          )}
        </div>

        <SearchField
          initial={q}
          onSubmit={(value) =>
            patch({ q: value, type: type ?? (value ? "movie" : null) })
          }
          onClear={() => patch({ q: null })}
        />
      </div>

      {/* Results */}
      <div className="mt-10">
        {isSearch ? (
          <SearchResults q={q} type={type ?? "movie"} />
        ) : !type ? (
          <ChoosePrompt />
        ) : type === "book" ? (
          <BookBrowseNote />
        ) : (
          <PopularResults type={type} genreId={genreId} />
        )}
      </div>
    </div>
  );
}

function MediaTypeToggle({
  value,
  onChange,
}: {
  value: MediaType | null;
  onChange: (value: MediaType) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Media type"
      className="inline-flex overflow-hidden rounded-[var(--radius)] border border-line-strong"
    >
      {MEDIA_OPTIONS.map((opt, i) => (
        <button
          key={opt.value}
          type="button"
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
          className={cn(
            "h-10 px-5 font-mono text-[0.72rem] uppercase tracking-[0.08em] transition-colors",
            i > 0 && "border-l border-line-strong",
            value === opt.value
              ? "bg-ink text-paper"
              : "text-muted hover:bg-paper-raised hover:text-ink",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function GenreSelect({
  type,
  value,
  onChange,
}: {
  type: "movie" | "tv";
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  const { data: genres, isPending } = useGenres(type);
  return (
    <label className="flex items-center gap-3">
      <span className="eyebrow">Genre</span>
      <select
        value={value ?? ""}
        disabled={isPending}
        onChange={(e) => onChange(e.target.value || null)}
        className="h-10 border-b border-line-strong bg-transparent pr-6 font-mono text-sm text-ink focus:border-accent focus:outline-none disabled:opacity-50"
      >
        <option value="">All genres</option>
        {genres?.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function SearchField({
  initial,
  onSubmit,
  onClear,
}: {
  initial: string;
  onSubmit: (value: string) => void;
  onClear: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  // Keep in sync when the URL query changes (back/forward, external nav).
  useEffect(() => setDraft(initial), [initial]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit(draft.trim());
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="group flex items-center gap-3 border-b border-line-strong pb-2 transition-colors focus-within:border-accent"
    >
      <Search className="size-4 shrink-0 text-faint" />
      <input
        type="search"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Search by title — films, series, books"
        aria-label="Search the catalog by title"
        className="w-full bg-transparent text-[1.05rem] text-ink placeholder:text-faint focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {draft && (
        <button
          type="button"
          onClick={() => {
            setDraft("");
            onClear();
          }}
          aria-label="Clear search"
          className="text-faint transition-colors hover:text-ink"
        >
          <X className="size-4" />
        </button>
      )}
    </form>
  );
}

function PosterGrid({ items }: { items: SlimWork[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {items.map((item) => (
        <SlimWorkCard key={`${item.media_type}-${item.external_id}`} item={item} />
      ))}
    </ul>
  );
}

function GridSkeleton() {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {Array.from({ length: 10 }).map((_, i) => (
        <SlimWorkSkeleton key={i} />
      ))}
    </ul>
  );
}

function PopularResults({
  type,
  genreId,
}: {
  type: "movie" | "tv";
  genreId: string | null;
}) {
  const { data, isPending, isError, error, refetch } = usePopular(type, genreId);

  if (isPending) return <GridSkeleton />;
  if (isError) {
    return (
      <ErrorState
        message={error instanceof ApiError ? error.message : "Couldn't load popular titles."}
        onRetry={() => void refetch()}
      />
    );
  }
  if (data.length === 0) {
    return (
      <p className="py-10 text-muted">Nothing popular to show for this filter.</p>
    );
  }
  return (
    <>
      <p className="meta mb-6">Popular now</p>
      <PosterGrid items={data} />
    </>
  );
}

function SearchResults({ q, type }: { q: string; type: MediaType }) {
  const { data, isPending, isError, error, refetch } = useSearch(q, type);
  const term = q.trim();

  if (isPending) return <GridSkeleton />;
  if (isError) {
    return (
      <ErrorState
        message={error instanceof ApiError ? error.message : "Search failed."}
        onRetry={() => void refetch()}
      />
    );
  }
  if (data.length === 0) {
    return (
      <div className="py-10">
        <p className="eyebrow mb-3">No results</p>
        <h2 className="text-2xl">Nothing matches “{term}”.</h2>
        <p className="mt-2 text-muted">
          Check the spelling, or switch what you're searching in.
        </p>
      </div>
    );
  }
  return (
    <>
      <p className="meta mb-6">
        {data.length} {data.length === 1 ? "result" : "results"} for “{term}”
      </p>
      <PosterGrid items={data} />
    </>
  );
}

function ChoosePrompt() {
  return (
    <div className="py-16 text-center">
      <p className="eyebrow mb-3">Start here</p>
      <h2 className="mx-auto max-w-md text-2xl">
        Pick a type to see what's popular — or search for something specific.
      </h2>
      <p className="mx-auto mt-3 max-w-sm text-muted">
        Films and series can be browsed by genre. Books are search-only.
      </p>
    </div>
  );
}

function BookBrowseNote() {
  return (
    <div className="py-16 text-center">
      <p className="eyebrow mb-3">Books</p>
      <h2 className="mx-auto max-w-md text-2xl">Books are search-only.</h2>
      <p className="mx-auto mt-3 max-w-sm text-muted">
        There's no popular list for books yet — search by title above to find one.
      </p>
    </div>
  );
}
