import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useWork, useWorkReviews } from "@/hooks/useWork";
import { formatDate, formatRating, mediaLabel } from "@/lib/format";
import type { Artist, PublicReview, Work } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { RatingInput } from "@/components/RatingInput";
import { ErrorState, LoadingLine } from "@/components/states";

export function WorkDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const workId = Number(id);
  const { data: work, isPending, isError, error, refetch } = useWork(workId);

  if (!Number.isFinite(workId)) {
    return <ErrorState message="That work link looks broken." />;
  }

  return (
    <div>
      <button
        onClick={() => navigate(-1)}
        className="mb-10 inline-flex items-center gap-2 font-mono text-[0.72rem] uppercase tracking-[0.1em] text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-3.5" />
        Back
      </button>

      {isPending ? (
        <LoadingLine label="Opening" />
      ) : isError ? (
        <ErrorState
          message={
            error instanceof ApiError && error.status === 404
              ? "This isn't in the catalog."
              : error instanceof ApiError
                ? error.message
                : "We couldn't open this one."
          }
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <WorkHero work={work} />
          <ReviewsSection work={work} />
        </>
      )}
    </div>
  );
}

function WorkHero({ work }: { work: Work }) {
  const rating = formatRating(work.average_rating);

  const facts: string[] = [];
  if (work.runtime) facts.push(`${work.runtime} min`);
  if (work.episodes) facts.push(`${work.episodes} episodes`);
  if (work.pages) facts.push(`${work.pages} pages`);

  const creditGroups: { label: string; people: Artist[] }[] = [
    { label: "Directed by", people: work.credits.directors },
    { label: "Written by", people: work.credits.authors },
    { label: "Cast", people: work.credits.actors },
  ].filter((g) => g.people.length > 0);

  return (
    <section className="grid gap-10 md:grid-cols-[minmax(0,220px)_1fr]">
      {/* Poster */}
      <div>
        {work.cover_url ? (
          <img
            src={work.cover_url}
            alt={`Cover of ${work.title}`}
            className="w-full max-w-[220px] border border-line bg-paper-raised object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex aspect-[2/3] w-full max-w-[220px] items-center justify-center border border-line bg-paper-raised">
            <span className="meta">No cover</span>
          </div>
        )}
      </div>

      {/* Facts */}
      <div className="min-w-0">
        <p className="eyebrow mb-3">
          {mediaLabel(work.media_type)}
          {work.release_year ? ` · ${work.release_year}` : ""}
        </p>
        <h1 className="text-balance text-4xl md:text-5xl">{work.title}</h1>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
          {rating ? (
            <span className="font-mono text-base text-ink">
              {rating}
              <span className="text-xs text-faint">/5</span>
              <span className="meta ml-2">average</span>
            </span>
          ) : (
            <span className="meta">No ratings yet</span>
          )}
          {facts.length > 0 && <span className="meta">{facts.join(" · ")}</span>}
        </div>

        {work.genres.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {work.genres.map((genre) => (
              <span
                key={genre}
                className="border border-line px-2.5 py-1 font-mono text-[0.7rem] uppercase tracking-[0.08em] text-muted"
              >
                {genre}
              </span>
            ))}
          </div>
        )}

        {work.description && (
          <p className="mt-6 max-w-prose text-[1.02rem] leading-relaxed text-ink/85">
            {work.description}
          </p>
        )}

        {creditGroups.length > 0 && (
          <dl className="mt-8 space-y-4">
            {creditGroups.map((group) => (
              <div key={group.label} className="flex flex-col gap-1.5 sm:flex-row sm:gap-6">
                <dt className="eyebrow shrink-0 pt-0.5 sm:w-28">{group.label}</dt>
                <dd className="flex flex-wrap gap-x-4 gap-y-1">
                  {group.people.map((person, i) => (
                    <span key={person.id} className="text-ink">
                      <Link
                        to={`/artist/${person.id}`}
                        className="underline-offset-4 hover:text-accent hover:underline"
                      >
                        {person.name}
                      </Link>
                      {i < group.people.length - 1 && (
                        <span className="text-faint">,</span>
                      )}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}

function ReviewsSection({ work }: { work: Work }) {
  const { data, isPending, isError, error, refetch } = useWorkReviews(work.id);

  return (
    <section className="mt-16 border-t border-line pt-10">
      <h2 className="text-2xl">Reviews</h2>

      {isPending ? (
        <LoadingLine label="Loading reviews" />
      ) : isError ? (
        <ErrorState
          message={error instanceof ApiError ? error.message : "We couldn't load reviews."}
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <YourReview work={work} myReview={data.my_review} />

          <div className="mt-12">
            <p className="eyebrow mb-2">
              {data.other_reviews.length > 0
                ? "From other readers"
                : "Everyone else"}
            </p>
            {data.other_reviews.length === 0 ? (
              <p className="text-muted">No one else has weighed in yet.</p>
            ) : (
              <ul>
                {data.other_reviews.map((review) => (
                  <OtherReview key={review.id} review={review} />
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function YourReview({ work, myReview }: { work: Work; myReview: PublicReview | null }) {
  const { isAuthenticated } = useAuth();
  const [editing, setEditing] = useState(false);

  if (!isAuthenticated) {
    return (
      <div className="rounded-[var(--radius)] border border-line bg-paper-raised/50 px-5 py-6">
        <p className="text-ink">
          <Link
            to="/login"
            state={{ from: { pathname: `/work/${work.id}` } }}
            className="text-accent underline-offset-4 hover:underline"
          >
            Log in
          </Link>{" "}
          to add this to your ledger and leave a review.
        </p>
      </div>
    );
  }

  if (myReview && !editing) {
    return (
      <YourReviewCard
        work={work}
        myReview={myReview}
        onEdit={() => setEditing(true)}
      />
    );
  }

  return (
    <ReviewComposer
      work={work}
      myReview={myReview}
      onDone={() => setEditing(false)}
      onCancel={myReview ? () => setEditing(false) : undefined}
    />
  );
}

function YourReviewCard({
  work,
  myReview,
  onEdit,
}: {
  work: Work;
  myReview: PublicReview;
  onEdit: () => void;
}) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const rating = formatRating(myReview.rating);

  const remove = useMutation({
    mutationFn: () => api.deleteReview(myReview.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["work-reviews", work.id] });
      queryClient.invalidateQueries({ queryKey: ["work", work.id] });
      queryClient.invalidateQueries({ queryKey: ["my-reviews"] });
    },
  });

  return (
    <div className="rounded-[var(--radius)] border border-line-strong px-5 py-5">
      <div className="flex items-baseline justify-between gap-4">
        <p className="eyebrow">Your review</p>
        <div className="flex items-center gap-4">
          <button
            onClick={onEdit}
            className="font-mono text-[0.72rem] uppercase tracking-[0.08em] text-muted hover:text-ink"
          >
            Edit
          </button>
          {confirming ? (
            <span className="flex items-center gap-3">
              <span className="meta">Delete?</span>
              <button
                onClick={() => remove.mutate()}
                disabled={remove.isPending}
                className="font-mono text-[0.72rem] uppercase tracking-[0.08em] text-danger hover:underline"
              >
                {remove.isPending ? "Deleting" : "Yes"}
              </button>
              <button
                onClick={() => setConfirming(false)}
                className="font-mono text-[0.72rem] uppercase tracking-[0.08em] text-muted hover:text-ink"
              >
                No
              </button>
            </span>
          ) : (
            <button
              onClick={() => setConfirming(true)}
              className="font-mono text-[0.72rem] uppercase tracking-[0.08em] text-muted hover:text-danger"
            >
              Delete
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-baseline gap-4">
        <span className="font-mono text-lg tabular-nums text-ink">
          {rating ?? "—"}
          <span className="text-xs text-faint">/5</span>
        </span>
        <span className="meta">{formatDate(myReview.created_at)}</span>
      </div>
      {myReview.review_text && (
        <p className="mt-3 max-w-prose text-ink/85">{myReview.review_text}</p>
      )}
      {remove.isError && (
        <p className="mt-3 text-sm text-danger">
          {remove.error instanceof ApiError
            ? remove.error.message
            : "Couldn't delete that review."}
        </p>
      )}
    </div>
  );
}

function ReviewComposer({
  work,
  myReview,
  onDone,
  onCancel,
}: {
  work: Work;
  myReview: PublicReview | null;
  onDone: () => void;
  onCancel?: () => void;
}) {
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(
    myReview ? Number.parseFloat(myReview.rating) || 0 : 0,
  );
  const [text, setText] = useState(myReview?.review_text ?? "");

  const save = useMutation({
    mutationFn: () => api.upsertReview(work.id, rating, text.trim()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["work-reviews", work.id] });
      queryClient.invalidateQueries({ queryKey: ["work", work.id] });
      queryClient.invalidateQueries({ queryKey: ["my-reviews"] });
      onDone();
    },
  });

  const canSave = rating >= 0.5 && !save.isPending;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canSave) save.mutate();
      }}
      className="rounded-[var(--radius)] border border-line-strong px-5 py-5"
    >
      <p className="eyebrow mb-4">{myReview ? "Edit your review" : "Add your review"}</p>

      <div className="mb-5">
        <RatingInput value={rating} onChange={setRating} disabled={save.isPending} />
      </div>

      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="What did you make of it? (optional)"
        aria-label="Your review"
        disabled={save.isPending}
      />

      {save.isError && (
        <p className="mt-3 text-sm text-danger">
          {save.error instanceof ApiError
            ? save.error.message
            : "Couldn't save your review."}
        </p>
      )}

      <div className="mt-5 flex items-center gap-3">
        <Button type="submit" disabled={!canSave}>
          {save.isPending ? "Saving" : myReview ? "Update review" : "Save review"}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={save.isPending}>
            Cancel
          </Button>
        )}
        {rating < 0.5 && <span className="meta">Pick a rating to save.</span>}
      </div>
    </form>
  );
}

function OtherReview({ review }: { review: PublicReview }) {
  const rating = formatRating(review.rating);
  return (
    <li className="flex items-start gap-5 border-t border-line py-5">
      <span className="min-w-14 shrink-0 pt-1 text-right font-mono text-base tabular-nums text-ink">
        {rating ?? "—"}
        <span className="text-xs text-faint">/5</span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="meta">
          {review.user} · {formatDate(review.created_at)}
        </p>
        {review.review_text ? (
          <p className="mt-1.5 max-w-prose text-ink/85">{review.review_text}</p>
        ) : (
          <p className="mt-1.5 text-faint">Rated, no note.</p>
        )}
      </div>
    </li>
  );
}
