import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { mediaLabel } from "@/lib/format";
import type { SlimWork } from "@/types/api";
import { cn } from "@/lib/utils";

/**
 * A poster tile for a SlimWork (search result / popular / filmography item).
 * These carry only an `external_id`, so clicking persists the work via
 * `select` and then opens Work Detail by the returned `id`.
 */
export function SlimWorkCard({ item }: { item: SlimWork }) {
  const navigate = useNavigate();
  const select = useMutation({
    mutationFn: () => api.selectWork(item.external_id, item.media_type),
    onSuccess: (work) => navigate(`/work/${work.id}`),
  });

  // Filmography items may carry a role note.
  const note =
    item.character ??
    (item.jobs && item.jobs.length > 0 ? item.jobs.join(", ") : null);

  return (
    <li>
      <button
        type="button"
        onClick={() => select.mutate()}
        disabled={select.isPending}
        className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
      >
        <div className="relative aspect-[2/3] overflow-hidden border border-line bg-paper-raised">
          {item.poster_url ? (
            <img
              src={item.poster_url}
              alt=""
              loading="lazy"
              className={cn(
                "size-full object-cover transition-opacity duration-300",
                select.isPending && "opacity-40",
              )}
            />
          ) : (
            <div className="flex size-full items-center justify-center p-3 text-center">
              <span className="font-serif text-base leading-tight text-muted">
                {item.title}
              </span>
            </div>
          )}
          {select.isPending && (
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader2 className="size-5 animate-spin text-ink" />
            </div>
          )}
        </div>

        <p className="meta mt-2.5">
          {mediaLabel(item.media_type)}
          {item.year ? ` · ${item.year}` : ""}
        </p>
        <p className="mt-0.5 font-serif text-[1.05rem] leading-snug text-ink group-hover:underline group-hover:decoration-line-strong group-hover:underline-offset-4">
          {item.title}
        </p>
        {note && <p className="mt-0.5 text-sm text-muted">{note}</p>}
      </button>

      {select.isError && (
        <p className="mt-1.5 text-sm text-danger">
          {select.error instanceof ApiError && select.error.status === 404
            ? "Couldn't open that one."
            : select.error instanceof ApiError
              ? select.error.message
              : "Something went wrong."}
        </p>
      )}
    </li>
  );
}

/** A poster-shaped skeleton for loading grids. */
export function SlimWorkSkeleton() {
  return (
    <li>
      <div className="aspect-[2/3] w-full animate-pulse border border-line bg-paper-raised" />
      <div className="mt-2.5 h-3 w-16 animate-pulse bg-paper-raised" />
      <div className="mt-2 h-4 w-3/4 animate-pulse bg-paper-raised" />
    </li>
  );
}
