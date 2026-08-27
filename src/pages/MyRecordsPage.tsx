import { useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { ApiError } from "@/lib/api";
import { useDebounce } from "@/hooks/useDebounce";
import { useMyReviews } from "@/hooks/useReviews";
import { formatDate, formatRating, mediaLabel } from "@/lib/format";
import type { MyReview } from "@/types/api";
import { EmptyState, ErrorState, LoadingLine } from "@/components/states";

export function MyRecordsPage() {
  const [rawQuery, setRawQuery] = useState("");
  const query = useDebounce(rawQuery, 300);
  const { data, isPending, isError, error, refetch, isFetching } =
    useMyReviews(query);

  const hasSearch = query.trim().length > 0;

  return (
    <div>
      <header className="flex flex-col gap-6 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow mb-3">My Records</p>
          <h1 className="text-4xl">Everything you've logged.</h1>
        </div>

        {/* Search box */}
        <label className="group flex w-full items-center gap-2 border-b border-line-strong pb-2 transition-colors focus-within:border-accent md:w-64">
          <Search className="size-4 text-faint" />
          <input
            type="search"
            value={rawQuery}
            onChange={(e) => setRawQuery(e.target.value)}
            placeholder="Search your records"
            aria-label="Search your records by title"
            className="w-full bg-transparent text-[0.95rem] text-ink placeholder:text-faint focus:outline-none"
          />
        </label>
      </header>

      <div className="mt-2">
        {isPending ? (
          <LoadingLine label="Reading your records" />
        ) : isError ? (
          <ErrorState
            message={
              error instanceof ApiError
                ? error.message
                : "We couldn't load your records."
            }
            onRetry={() => void refetch()}
          />
        ) : data.length === 0 ? (
          hasSearch ? (
            <EmptyState eyebrow="No matches" title={`Nothing matches “${query.trim()}”.`}>
              Try a different title, or clear the search to see everything.
            </EmptyState>
          ) : (
            <EmptyState eyebrow="Empty ledger" title="You haven't logged anything yet.">
              Find something on{" "}
              <Link to="/discovery" className="text-accent underline-offset-4 hover:underline">
                Discover
              </Link>{" "}
              or get a{" "}
              <Link to="/" className="text-accent underline-offset-4 hover:underline">
                recommendation
              </Link>
              , then leave your first review.
            </EmptyState>
          )
        ) : (
          <>
            <p className="meta py-4">
              {data.length} {data.length === 1 ? "record" : "records"}
              {isFetching && " · updating…"}
            </p>
            <ul>
              {data.map((review) => (
                <ReviewRow key={review.id} review={review} />
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

function ReviewRow({ review }: { review: MyReview }) {
  const rating = formatRating(review.rating);
  return (
    <li className="border-t border-line">
      <Link
        to={`/work/${review.catalog}`}
        className="group flex items-baseline gap-5 py-6 transition-colors"
      >
        {/* Rating figure — the ledger's running tally */}
        <span className="min-w-14 shrink-0 pt-1 text-right">
          {rating ? (
            <span className="font-mono text-lg tabular-nums text-ink">
              {rating}
              <span className="text-xs text-faint">/5</span>
            </span>
          ) : (
            <span className="meta">—</span>
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="meta">
            {mediaLabel(review.media_type)} · {formatDate(review.created_at)}
          </span>
          <span className="mt-1 block font-serif text-xl text-ink decoration-line-strong underline-offset-4 group-hover:underline">
            {review.title}
          </span>
          {review.review_text && (
            <span className="mt-2 block max-w-prose text-muted line-clamp-2">
              {review.review_text}
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}
