import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

/** The current user's reviews, optionally filtered by work title (`q`). */
export function useMyReviews(q: string) {
  const trimmed = q.trim();
  return useQuery({
    queryKey: ["my-reviews", trimmed],
    queryFn: () => api.myReviews(trimmed || undefined),
  });
}
