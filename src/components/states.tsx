import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A quiet inline loading line. `label` is the mono status text. */
export function LoadingLine({ label = "Loading", className }: { label?: string; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 py-16 text-muted", className)}>
      <Loader2 className="size-4 animate-spin" />
      <span className="meta">{label}…</span>
    </div>
  );
}

/** An error state that explains what went wrong and offers a way forward. */
export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="border-l-2 border-danger/40 py-6 pl-5">
      <p className="eyebrow mb-2 text-danger">Something went wrong</p>
      <p className="max-w-prose text-ink">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 font-mono text-[0.72rem] uppercase tracking-[0.08em] text-accent underline-offset-4 hover:underline"
        >
          Try again
        </button>
      )}
    </div>
  );
}

/** An empty state framed as an invitation to act, not a dead end. */
export function EmptyState({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="border-t border-line py-20 text-center">
      <p className="eyebrow mb-3">{eyebrow}</p>
      <h2 className="mx-auto max-w-md text-2xl text-ink">{title}</h2>
      {children && (
        <div className="mx-auto mt-4 max-w-sm text-muted">{children}</div>
      )}
    </div>
  );
}
