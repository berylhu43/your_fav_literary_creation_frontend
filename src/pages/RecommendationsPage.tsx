import { useMemo, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { mediaLabel } from "@/lib/format";
import type { MediaType, Recommendation } from "@/types/api";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/states";

const VALID_TYPES: MediaType[] = ["movie", "tv", "book"];

/** Parse the `types` URL param into a canonical, valid list. */
function parseTypes(raw: string | null): MediaType[] {
  if (!raw) return [];
  const chosen = new Set(raw.split(","));
  return VALID_TYPES.filter((t) => chosen.has(t));
}

/**
 * The recommendation results, on their own page. The intent (query + media
 * types) lives entirely in the URL, so this page is shareable and — because
 * the query key is derived from the URL — navigating to a work detail and back
 * restores the same batch from the cache with no new LLM call.
 */
export function RecommendationsPage() {
  const [params] = useSearchParams();
  const query = (params.get("q") ?? "").trim();
  const rawTypes = params.get("types");
  // Memoized so the query key keeps a stable reference across renders.
  const types = useMemo(() => parseTypes(rawTypes), [rawTypes]);
  const hasIntent = query.length > 0 && types.length > 0;

  // Set for one fetch when the user explicitly re-rolls, so the queryFn sends
  // `regenerate: true` (cache bypass) for that call only, then reverts.
  const regenerateOnce = useRef(false);

  const recommendations = useQuery({
    queryKey: ["recommendations", query, types],
    // No abort signal on purpose: consuming it makes React Query abort the
    // in-flight fetch when the query's observers drop (e.g. StrictMode's dev
    // double-mount, or a quick unmount), which would fire a *second* paid LLM
    // call. Without it, a remount reuses the in-flight request — one call.
    queryFn: () => {
      const regenerate = regenerateOnce.current;
      regenerateOnce.current = false;
      return api.recommend(query, types, { regenerate });
    },
    enabled: hasIntent,
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60,
    retry: false,
  });

  function regenerate() {
    if (!hasIntent || recommendations.isFetching) return;
    regenerateOnce.current = true;
    void recommendations.refetch();
  }

  const results = recommendations.data?.recommendations ?? [];

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        to="/"
        className="mb-10 inline-flex items-center gap-2 font-mono text-[0.72rem] uppercase tracking-[0.1em] text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-3.5" />
        New search
      </Link>

      {!hasIntent ? (
        <div className="py-16 text-center">
          <p className="eyebrow mb-3">Recommendations</p>
          <h1 className="mx-auto max-w-md text-2xl">
            Tell us what you're in the mood for.
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-muted">
            <Link to="/" className="text-accent underline-offset-4 hover:underline">
              Start a search
            </Link>{" "}
            and we'll suggest a few things to watch or read.
          </p>
        </div>
      ) : (
        <>
          <header>
            <p className="eyebrow mb-4">Recommendations</p>
            <h1 className="text-balance font-serif text-4xl leading-[1.06] md:text-5xl">
              “{query}”
            </h1>
            <p className="meta mt-4">{types.map(mediaLabel).join(" · ")}</p>
          </header>

          <section aria-live="polite" className="mt-12">
            {recommendations.isFetching ? (
              <RecommendLoading />
            ) : recommendations.isError ? (
              <ErrorState
                message={
                  recommendations.error instanceof ApiError
                    ? recommendations.error.message
                    : "We couldn't reach the recommender. Try again."
                }
                onRetry={() => void recommendations.refetch()}
              />
            ) : recommendations.data ? (
              results.length === 0 ? (
                <div className="border-t border-line pt-8">
                  <p className="eyebrow mb-3">No suggestions</p>
                  <h2 className="text-2xl">Nothing came back this time.</h2>
                  <p className="mt-2 text-muted">
                    Try{" "}
                    <Link to="/" className="text-accent underline-offset-4 hover:underline">
                      a different description
                    </Link>
                    , or widen what you're looking in.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-baseline justify-between gap-4 border-t border-line pt-6">
                    <h2 className="font-serif text-2xl text-ink">A few things for you</h2>
                    <div className="flex shrink-0 items-baseline gap-4">
                      <span className="meta">{results.length} ideas</span>
                      <button
                        type="button"
                        onClick={regenerate}
                        aria-label="Regenerate a fresh set of recommendations for this prompt"
                        className="font-mono text-[0.72rem] uppercase tracking-[0.08em] text-accent underline-offset-4 transition-colors hover:underline"
                      >
                        Regenerate
                      </button>
                    </div>
                  </div>
                  <ul className="mt-2">
                    {results.map((rec, i) => (
                      <RecommendationRow key={`${rec.title}-${i}`} rec={rec} />
                    ))}
                  </ul>
                </>
              )
            ) : null}
          </section>
        </>
      )}
    </div>
  );
}

function RecommendLoading() {
  return (
    <div className="border-t border-line pt-8">
      <div className="flex items-center gap-3 text-muted">
        <Loader2 className="size-4 animate-spin" />
        <span className="meta">Finding a few things</span>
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
