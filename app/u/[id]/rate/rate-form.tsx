"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { StarRating } from "@/components/ui/StarRating";
import { RATING_CATEGORIES, type RatingCategoryKey } from "@/lib/rating-categories";
import { submitRating, type RatingState } from "./actions";

type Scores = Record<RatingCategoryKey, number>;

export function RateForm({
  rateeId,
  initialScores,
  initialComment,
  initialAnonymous,
  isEdit,
}: {
  rateeId: string;
  initialScores: Scores;
  initialComment: string;
  initialAnonymous: boolean;
  isEdit: boolean;
}) {
  const [state, action, pending] = useActionState<RatingState, FormData>(
    submitRating,
    {}
  );
  const [scores, setScores] = useState<Scores>(initialScores);
  const [anonymous, setAnonymous] = useState(initialAnonymous);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="ratee_id" value={rateeId} />

      <ul className="flex flex-col gap-3">
        {RATING_CATEGORIES.map((c) => (
          <li key={c.key} className="flex flex-col gap-1">
            <span className="text-sm font-medium">{c.label}</span>
            <StarRating
              value={scores[c.key]}
              label={c.label}
              onChange={(v) => setScores((s) => ({ ...s, [c.key]: v }))}
            />
            <input type="hidden" name={`score_${c.key}`} value={scores[c.key] || ""} />
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="comment" className="text-sm font-medium">
          Komentar (nije obavezan, do 500 znakova)
        </label>
        <textarea
          id="comment"
          name="comment"
          defaultValue={initialComment}
          maxLength={500}
          rows={4}
          className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Kako se prikazuje tvoja ocena?</legend>
        {[
          { value: true, label: "Anonimno", hint: "Niko ne vidi da si ti ocenio/la." },
          { value: false, label: "Pod mojim imenom", hint: "Na profilu se vidi tvoje ime." },
        ].map((o) => (
          <label
            key={o.label}
            className="flex min-h-11 cursor-pointer items-start gap-2 rounded-lg border border-input px-3 py-2"
          >
            <input
              type="radio"
              name="is_anonymous"
              value={String(o.value)}
              checked={anonymous === o.value}
              onChange={() => setAnonymous(o.value)}
              className="mt-1"
            />
            <span className="flex flex-col text-sm">
              <span className="font-medium">{o.label}</span>
              <span className="text-muted-foreground">{o.hint}</span>
            </span>
          </label>
        ))}
        {anonymous && (
          <p className="text-sm text-muted-foreground">
            Pažnja: ako u sobi imaš samo jednog cimera, anonimna ocena ga
            praktično otkriva da si to ti.
          </p>
        )}
      </fieldset>

      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={pending}>
        {pending ? "Čuvam..." : isEdit ? "Sačuvaj izmenu" : "Pošalji ocenu"}
      </Button>
    </form>
  );
}
