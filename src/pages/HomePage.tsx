import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import type { MediaType } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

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

/**
 * Canonical (stable-order) type list so the same selection always produces the
 * same URL/query key regardless of the order boxes were checked.
 */
function canonicalTypes(set: Set<MediaType>): MediaType[] {
  return MEDIA_OPTIONS.map((o) => o.value).filter((v) => set.has(v));
}

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const initial = loadDraft();

  const [query, setQuery] = useState(initial.query);
  const [types, setTypes] = useState<Set<MediaType>>(new Set(initial.types));

  function persistDraft(nextQuery: string, nextTypes: Set<MediaType>) {
    try {
      sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ query: nextQuery, types: [...nextTypes] }),
      );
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

  // Submitting hands off to the results page, which owns the LLM call. The
  // intent travels in the URL so the results page is shareable and restorable.
  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    const params = new URLSearchParams({
      q: query.trim(),
      types: canonicalTypes(types).join(","),
    });
    navigate(`/recommendations?${params.toString()}`);
  }

  return (
    <div className="mx-auto max-w-2xl">
      {/* Hero — the prompt is the thesis */}
      <section>
        <p className="eyebrow mb-4">Recommendations</p>
        <h1 className="text-balance text-5xl leading-[1.02] md:text-6xl">
          What are you in the mood for?
        </h1>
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
          rows={1}
          autoFocus
          placeholder="We'll suggest something just for you."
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
            <Button type="submit" size="lg" disabled={!canSubmit}>
              Get recommendations
              <ArrowRight />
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
    </div>
  );
}
