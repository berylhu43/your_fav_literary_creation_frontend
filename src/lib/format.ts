import type { MediaType } from "@/types/api";

/** Editorial labels for the three media types. */
const MEDIA_LABELS: Record<MediaType, string> = {
  movie: "Film",
  tv: "Series",
  book: "Book",
};

export function mediaLabel(type: MediaType): string {
  return MEDIA_LABELS[type] ?? type;
}

/** "2026-08-23T04:59:18Z" → "23 Aug 2026". Empty string if unparseable. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Ratings arrive as decimal strings ("4.5"). Render one decimal place;
 * return null when there's nothing to show.
 */
export function formatRating(rating: string | number | null | undefined): string | null {
  if (rating === null || rating === undefined || rating === "") return null;
  const value = typeof rating === "string" ? Number.parseFloat(rating) : rating;
  if (Number.isNaN(value)) return null;
  return value.toFixed(1);
}
