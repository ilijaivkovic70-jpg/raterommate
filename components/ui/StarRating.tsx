"use client";

import { useState } from "react";
import { cn } from "cn";

type StarRatingProps = {
  /** Trenutna ocena (0 = bez ocene). */
  value: number;
  /** Ako postoji, zvezdice su za unos; ako ne, samo prikaz. */
  onChange?: (value: number) => void;
  max?: number;
  label?: string;
  className?: string;
};

export function StarRating({
  value,
  onChange,
  max = 5,
  label = "Ocena",
  className,
}: StarRatingProps) {
  const [popped, setPopped] = useState<number | null>(null);
  const interactive = typeof onChange === "function";

  const stars = Array.from({ length: max }, (_, i) => i + 1);

  const star = (n: number) => (
    <svg
      viewBox="0 0 24 24"
      className={cn(
        "size-7",
        n <= value ? "fill-star stroke-star" : "fill-none stroke-border",
        popped === n && "animate-star-pop"
      )}
      strokeWidth={2}
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8L12 2.5z" />
    </svg>
  );

  if (!interactive) {
    return (
      <span
        role="img"
        aria-label={`${label}: ${value} od ${max}`}
        className={cn("inline-flex items-center gap-0.5", className)}
      >
        {stars.map((n) => (
          <span key={n}>{star(n)}</span>
        ))}
      </span>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("inline-flex items-center", className)}
    >
      {stars.map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={n === value}
          aria-label={`${n} od ${max}`}
          onClick={() => {
            setPopped(n);
            onChange(n);
          }}
          onAnimationEnd={() => setPopped(null)}
          className="flex size-11 items-center justify-center rounded-pill outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {star(n)}
        </button>
      ))}
    </div>
  );
}
