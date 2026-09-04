import { useState, type KeyboardEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { ApiError } from "@/lib/api";
import { useArtist } from "@/hooks/useCatalog";
import type { ArtistDetail, SlimWork } from "@/types/api";
import { SlimWorkCard } from "@/components/SlimWorkCard";
import { ErrorState, LoadingLine } from "@/components/states";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** How many credits to reveal at a time in each filmography tab. */
const PAGE_SIZE = 20;

export function ArtistDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const artistId = Number(id);
  const { data, isPending, isError, error, refetch } = useArtist(artistId);

  if (!Number.isFinite(artistId)) {
    return <ErrorState message="That artist link looks broken." />;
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
              ? "We don't have a page for this artist."
              : error instanceof ApiError
                ? error.message
                : "We couldn't open this artist."
          }
          onRetry={() => void refetch()}
        />
      ) : (
        <ArtistView data={data} />
      )}
    </div>
  );
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  const letters = parts.slice(0, 2).map((p) => p[0] ?? "");
  return letters.join("").toUpperCase() || "?";
}

function ArtistView({ data }: { data: ArtistDetail }) {
  const { artist, cast, crew, has_filmography } = data;
  const hasImage = Boolean(artist.profile_url);

  const credits: string[] = [];
  if (cast.length) credits.push(`${cast.length} acting`);
  if (crew.length) credits.push(`${crew.length} crew`);

  return (
    <>
      {/* Portrait + name — the one place we show the artist's image */}
      <section className="flex flex-col gap-7 sm:flex-row sm:items-end">
        <div className="w-32 shrink-0 sm:w-40">
          {hasImage ? (
            <img
              src={artist.profile_url}
              alt={`Portrait of ${artist.name}`}
              className="aspect-[2/3] w-full border border-line object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex aspect-[2/3] w-full items-center justify-center border border-line bg-paper-raised">
              <span className="font-serif text-4xl text-faint">
                {initialsOf(artist.name)}
              </span>
            </div>
          )}
        </div>

        <div className="min-w-0">
          <p className="eyebrow mb-3">Artist</p>
          <h1 className="text-balance text-4xl md:text-5xl">{artist.name}</h1>
          {has_filmography && credits.length > 0 && (
            <p className="meta mt-3">{credits.join(" · ")} credits</p>
          )}
        </div>
      </section>

      {/* Filmography */}
      <div className="mt-16">
        {!has_filmography ? (
          <div className="border-t border-line py-16 text-center">
            <p className="eyebrow mb-3">Filmography</p>
            <h2 className="mx-auto max-w-md text-2xl">No filmography available.</h2>
            <p className="mx-auto mt-3 max-w-sm text-muted">
              We don't have a credits source for this artist.
            </p>
          </div>
        ) : (
          <FilmographyTabs cast={cast} crew={crew} />
        )}
      </div>
    </>
  );
}

type TabKey = "cast" | "crew";

const TAB_ORDER: TabKey[] = ["cast", "crew"];
const TAB_LABELS: Record<TabKey, string> = { cast: "Cast", crew: "Crew" };

/**
 * Cast / crew tabs. Both arrays are already in hand from the single artist
 * response, so switching tabs is pure client state — no refetch. Both panels
 * stay mounted (the inactive one hidden), so already-loaded posters are never
 * re-requested on switch; `loading="lazy"` still defers off-screen and
 * hidden-tab images until they're shown or scrolled into view.
 */
function FilmographyTabs({ cast, crew }: { cast: SlimWork[]; crew: SlimWork[] }) {
  const [active, setActive] = useState<TabKey>("cast");
  // How many credits are revealed in each tab. Independent per tab, so
  // expanding Cast survives a trip to Crew and back.
  const [visible, setVisible] = useState<Record<TabKey, number>>({
    cast: PAGE_SIZE,
    crew: PAGE_SIZE,
  });
  const items: Record<TabKey, SlimWork[]> = { cast, crew };

  function handleKey(e: KeyboardEvent) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const current = TAB_ORDER.indexOf(active);
    const delta = e.key === "ArrowRight" ? 1 : -1;
    const next = TAB_ORDER[(current + delta + TAB_ORDER.length) % TAB_ORDER.length];
    setActive(next);
    document.getElementById(`tab-${next}`)?.focus();
  }

  return (
    <>
      <div
        role="tablist"
        aria-label="Filmography"
        className="flex gap-8 border-b border-line"
      >
        {TAB_ORDER.map((key) => {
          const selected = active === key;
          return (
            <button
              key={key}
              id={`tab-${key}`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`panel-${key}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(key)}
              onKeyDown={handleKey}
              className={cn(
                "relative -mb-px flex items-baseline gap-2 border-b-2 pb-3 font-mono text-[0.72rem] uppercase tracking-[0.1em] transition-colors",
                selected
                  ? "border-accent text-ink"
                  : "border-transparent text-muted hover:text-ink",
              )}
            >
              {TAB_LABELS[key]}
              <span className="text-[0.7rem] text-faint">{items[key].length}</span>
            </button>
          );
        })}
      </div>

      {TAB_ORDER.map((key) => {
        const all = items[key];
        const shown = Math.min(visible[key], all.length);
        const remaining = all.length - shown;
        return (
          <div
            key={key}
            id={`panel-${key}`}
            role="tabpanel"
            aria-labelledby={`tab-${key}`}
            hidden={active !== key}
            className="mt-8"
          >
            {all.length === 0 ? (
              <p className="py-12 text-muted">
                No {TAB_LABELS[key].toLowerCase()} credits for this artist.
              </p>
            ) : (
              <>
                <CreditGrid items={all.slice(0, shown)} />
                {remaining > 0 && (
                  <div className="mt-12 flex flex-col items-center gap-3">
                    <p className="meta">
                      Showing {shown} of {all.length}
                    </p>
                    <Button
                      variant="outline"
                      onClick={() =>
                        setVisible((v) => ({ ...v, [key]: v[key] + PAGE_SIZE }))
                      }
                    >
                      Load {Math.min(PAGE_SIZE, remaining)} more
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        );
      })}
    </>
  );
}

function CreditGrid({ items }: { items: SlimWork[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {items.map((item, i) => (
        <SlimWorkCard key={`${item.media_type}-${item.external_id}-${i}`} item={item} />
      ))}
    </ul>
  );
}
