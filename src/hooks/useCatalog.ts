import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { MediaType } from "@/types/api";

/** Genre options for a browsable media type (movie/tv only). */
export function useGenres(type: MediaType | null) {
  const browsable = type === "movie" || type === "tv";
  return useQuery({
    queryKey: ["genres", type],
    queryFn: () => api.genres(type as "movie" | "tv"),
    enabled: browsable,
    staleTime: 1000 * 60 * 60, // genres rarely change
  });
}

/** Popular works for a media type, optionally filtered by genre. */
export function usePopular(type: MediaType | null, genreId: string | null) {
  const browsable = type === "movie" || type === "tv";
  return useQuery({
    queryKey: ["popular", type, genreId],
    queryFn: () =>
      api.popular(type as "movie" | "tv", genreId ? Number(genreId) : undefined),
    enabled: browsable,
  });
}

/** Artist detail with full filmography (cast + crew). */
export function useArtist(id: number) {
  return useQuery({
    queryKey: ["artist", id],
    queryFn: () => api.artist(id),
    enabled: Number.isFinite(id),
  });
}

/** Search within a media type. Disabled until there's a query and a type. */
export function useSearch(q: string, type: MediaType | null) {
  const query = q.trim();
  return useQuery({
    queryKey: ["search", type, query],
    queryFn: () => api.search(query, type as MediaType),
    enabled: query.length > 0 && !!type,
  });
}
