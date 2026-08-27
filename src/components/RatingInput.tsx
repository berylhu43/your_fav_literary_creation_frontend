import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const STEP = 0.5;
const MAX = 5;

function clamp(v: number) {
  return Math.max(0, Math.min(MAX, Math.round(v / STEP) * STEP));
}

/**
 * An accessible half-step star rating. Stars are the affordance for *setting*
 * a rating; the ledger records the value back as a mono numeral elsewhere.
 * Click either half of a star for .5 / .0; arrow keys adjust by half a point.
 */
export function RatingInput({
  value,
  onChange,
  disabled = false,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  function handleKey(e: React.KeyboardEvent) {
    if (disabled) return;
    let next: number | null = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = value - STEP;
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") next = value + STEP;
    else if (e.key === "Home") next = STEP;
    else if (e.key === "End") next = MAX;
    if (next !== null) {
      e.preventDefault();
      onChange(clamp(next));
    }
  }

  return (
    <div className="flex items-center gap-3">
      <div
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label="Your rating"
        aria-valuemin={0}
        aria-valuemax={MAX}
        aria-valuenow={value}
        aria-valuetext={value ? `${value} out of ${MAX}` : "No rating"}
        aria-disabled={disabled || undefined}
        onKeyDown={handleKey}
        className="inline-flex items-center gap-1 rounded-[2px]"
      >
        {[1, 2, 3, 4, 5].map((i) => {
          const pct = Math.max(0, Math.min(1, value - (i - 1))) * 100;
          return (
            <button
              key={i}
              type="button"
              tabIndex={-1}
              aria-hidden
              disabled={disabled}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const isLeftHalf = e.clientX - rect.left < rect.width / 2;
                onChange(clamp(i - (isLeftHalf ? STEP : 0)));
              }}
              className={cn(
                "relative block size-7",
                disabled ? "cursor-default" : "cursor-pointer",
              )}
            >
              <Star className="size-7 fill-transparent text-line-strong" strokeWidth={1.5} />
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${pct}%` }}
              >
                <Star className="size-7 fill-ink text-ink" strokeWidth={1.5} />
              </span>
            </button>
          );
        })}
      </div>
      <span className="meta tabular-nums">
        {value ? value.toFixed(1) : "—"}
      </span>
    </div>
  );
}
