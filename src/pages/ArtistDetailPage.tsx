import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { ApiError } from "@/lib/api";
import { useArtist } from "@/hooks/useCatalog";
import type { ArtistDetail, SlimWork } from "@/types/api";
import { SlimWorkCard } from "@/components/SlimWorkCard";
import { ErrorState, LoadingLine } from "@/components/states";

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
              src={artist.profile_url!}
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
          <>
            <FilmographySection title="Acting" items={cast} />
            <FilmographySection title="Crew" items={crew} />
          </>
        )}
      </div>
    </>
  );
}

function FilmographySection({ title, items }: { title: string; items: SlimWork[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mb-14">
      <div className="mb-6 flex items-baseline justify-between border-t border-line pt-6">
        <h2 className="font-serif text-2xl text-ink">{title}</h2>
        <span className="meta">{items.length}</span>
      </div>
      <ul className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {items.map((item, i) => (
          <SlimWorkCard key={`${item.media_type}-${item.external_id}-${i}`} item={item} />
        ))}
      </ul>
    </section>
  );
}
