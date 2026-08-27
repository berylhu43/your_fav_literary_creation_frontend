import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

/** Full work detail. */
export function useWork(id: number) {
  return useQuery({
    queryKey: ["work", id],
    queryFn: () => api.work(id),
    enabled: Number.isFinite(id),
  });
}

/**
 * Reviews for a work. The response depends on auth (the token splits out
 * `my_review`), so auth state is part of the key — logging in/out refetches.
 */
export function useWorkReviews(id: number) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ["work-reviews", id, isAuthenticated],
    queryFn: () => api.workReviews(id),
    enabled: Number.isFinite(id),
  });
}
