"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { moderateReport, type ModerateState } from "./actions";

export function ModerateButtons({
  reportId,
  ratingId,
}: {
  reportId: number;
  ratingId: number;
}) {
  const [state, action, pending] = useActionState<ModerateState, FormData>(
    moderateReport,
    {}
  );

  return (
    <form action={action} className="mt-3 flex flex-col gap-2">
      <input type="hidden" name="report_id" value={reportId} />
      <input type="hidden" name="rating_id" value={ratingId} />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <div className="flex gap-2">
        <Button
          type="submit"
          name="action"
          value="remove"
          variant="destructive"
          disabled={pending}
        >
          Ukloni komentar
        </Button>
        <Button
          type="submit"
          name="action"
          value="dismiss"
          variant="outline"
          disabled={pending}
        >
          Odbaci prijavu
        </Button>
      </div>
    </form>
  );
}
