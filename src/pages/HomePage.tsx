import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { ArrowRight, Loader2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { mediaLabel } from "@/lib/format";
import type { MediaType, Recommendation } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ErrorState } from "@/components/states";

const MEDIA_OPTIONS: { value: MediaType; label: string }[] = [
  { value: "movie", label: "Film" },
  { value: "tv", label: "Series" },
  { value: "book", label: "Book" },
];

const DRAFT_KEY = "ledger.rec-draft";

interface Draft {
  query: string;
  types: MediaType[];
}

function loadDraft(): Draft {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Draft;
      if (Array.isArray(parsed.types) && typeof parsed.query === "string") {
        return parsed;
      }
    }
  } catch {
    // ignore malformed draft
  }
  return { query: "", types: ["movie", "tv", "book"] };
}

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const initial = loadDraft();

  const [query, setQuery] = useState(initial.query);
  const [types, setTypes] = useState<Set<MediaType>>(new Set(initial.types));
  // The query as it was at submit time, so editing the field afterward
  // doesn't rewrite the results header.
  const [submittedQuery, setSubmittedQuery] = useState("");

  const recommend = useMutation({
    mutationFn: (vars: { query: string; types: MediaType[] }) =>
      api.recommend(vars.query, vars.types),
  });

  function persistDraft(nextQuery: string, nextTypes: Set<MediaType>) {
    const draft: Draft = { query: nextQuery, types: [...nextTypes] };
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // storage unavailable — non-fatal
    }
  }

  function toggleType(value: MediaType, checked: boolean) {
    setTypes((prev) => {
      const next = new Set(prev);
      if (checked) next.add(value);
      else next.delete(value);
      persistDraft(query, next);
      return next;
    });
  }

  const canSubmit = query.trim().length > 0 && types.size > 0;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    const trimmed = query.trim();
    setSubmittedQuery(trimmed);
    recommend.mutate({ query: trimmed, types: [...types] });
  }

  const results = recommend.data?.recommendations ?? [];

  return (
    <div className="mx-auto max-w-2xl">
      {/* Hero — the prompt is the thesis */}
      <section>
        <p className="eyebrow mb-4">Recommendations</p>
        <h1 className="text-balance text-5xl leading-[1.02] md:text-6xl">
          What are you in the mood for?
        </h1>
        <p className="mt-5 max-w-lg text-lg text-muted">
          Describe it in your own words — a feeling, a night, a genre. We'll
          suggest a few things to watch or read.
        </p>
      </section>

      {/* The input */}
      <form onSubmit={handleSubmit} className="mt-12">
        <label htmlFor="mood" className="sr-only">
          What you're in the mood for
        </label>
        <textarea
          id="mood"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            persistDraft(e.target.value, types);
          }}
          rows={2}
          autoFocus
          placeholder="a sci-fi movie that's easy to follow after a long day"
          className="w-full resize-none border-b border-line-strong bg-transparent pb-3 font-serif text-2xl leading-snug text-ink placeholder:text-faint focus:border-accent focus:outline-none"
        />

        <fieldset className="mt-8">
          <legend className="eyebrow mb-4">Look in</legend>
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            {MEDIA_OPTIONS.map((opt) => {
              const id = `media-${opt.value}`;
              return (
                <label
                  key={opt.value}
                  htmlFor={id}
                  className="flex cursor-pointer items-center gap-2.5 select-none"
                >
                  <Checkbox
                    id={id}
                    checked={types.has(opt.value)}
                    onCheckedChange={(c) => toggleType(opt.value, c === true)}
                  />
                  <span className="font-mono text-sm tracking-wide text-ink">
                    {opt.label}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-10">
          {isAuthenticated ? (
            <Button
              type="submit"
              size="lg"
              disabled={!canSubmit || recommend.isPending}
            >
              {recommend.isPending ? "Thinking" : "Get recommendations"}
              {!recommend.isPending && <ArrowRight />}
            </Button>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="meta">Recommendations are personal to your ledger.</p>
              <Button asChild size="lg">
                <Link to="/login" state={{ from: { pathname: "/" } }}>
                  Log in to continue
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          )}
          {types.size === 0 && (
            <p className="meta mt-3 text-danger">Pick at least one kind to look in.</p>
          )}
        </div>
      </form>

      {/* Results region */}
      <section aria-live="polite" className="mt-16">
        {recommend.isPending && <RecommendLoading query={submittedQuery} />}

        {recommend.isError && !recommend.isPending && (
          <ErrorState
            message={
              recommend.error instanceof ApiError
                ? recommend.error.message
                : "We couldn't reach the recommender. Try again."
            }
            onRetry={() =>
              recommend.mutate({ query: submittedQuery, types: [...types] })
            }
          />
        )}

        {recommend.isSuccess && !recommend.isPending && (
          <>
            {results.length === 0 ? (
              <div className="border-t border-line pt-8">
                <p className="eyebrow mb-3">No suggestions</p>
                <h2 className="text-2xl">Nothing came back this time.</h2>
                <p className="mt-2 text-muted">
                  Try describing it a little differently, or widen what you're
                  looking in.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-baseline justify-between border-t border-line pt-6">
                  <h2 className="font-serif text-2xl text-ink">A few things for you</h2>
                  <span className="meta">{results.length} ideas</span>
                </div>
                {submittedQuery && (
                  <p className="meta mt-1">for “{submittedQuery}”</p>
                )}
                <ul className="mt-2">
                  {results.map((rec, i) => (
                    <RecommendationRow key={`${rec.title}-${i}`} rec={rec} />
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function RecommendLoading({ query }: { query: string }) {
  return (
    <div className="border-t border-line pt-8">
      <div className="flex items-center gap-3 text-muted">
        <Loader2 className="size-4 animate-spin" />
        <span className="meta">
          {query ? `Finding a few things for “${query}”` : "Finding a few things"}
        </span>
      </div>
      <p className="mt-3 max-w-sm text-sm text-faint">
        This takes a few seconds — worth the wait.
      </p>
      <div className="mt-8 space-y-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className="border-t border-line pt-6">
            <div className="h-3 w-24 animate-pulse bg-paper-raised" />
            <div className="mt-3 h-5 w-2/3 animate-pulse bg-paper-raised" />
            <div className="mt-3 h-3 w-full animate-pulse bg-paper-raised" />
          </div>
        ))}
      </div>
    </div>
  );
}

function RecommendationRow({ rec }: { rec: Recommendation }) {
  const navigate = useNavigate();
  const pick = useMutation({
    mutationFn: () => api.pickRecommendation(rec.title, rec.media_type),
    onSuccess: (work) => navigate(`/work/${work.id}`),
  });

  const notFound = pick.error instanceof ApiError && pick.error.status === 404;

  return (
    <li className="border-t border-line">
      <div className="flex items-start gap-5 py-6">
        <div className="min-w-0 flex-1">
          <p className="meta">
            {mediaLabel(rec.media_type)}
            {rec.year ? ` · ${rec.year}` : ""}
          </p>
          <h3 className="mt-1 font-serif text-xl text-ink">{rec.title}</h3>
          <p className="mt-2 max-w-prose text-muted">{rec.reason}</p>
          {pick.isError && (
            <p className="mt-3 text-sm text-danger">
              {notFound
                ? "We couldn't track that one down. Try another."
                : pick.error instanceof ApiError
                  ? pick.error.message
                  : "Couldn't open that one."}
            </p>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          className="mt-1 shrink-0"
          onClick={() => pick.mutate()}
          disabled={pick.isPending}
        >
          {pick.isPending ? "Opening" : "Open"}
        </Button>
      </div>
    </li>
  );
}
