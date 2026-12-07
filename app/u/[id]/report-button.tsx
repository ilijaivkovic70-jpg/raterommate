"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { reportRating, type ReportState } from "./actions";

export function ReportButton({
  ratingId,
  alreadyReported,
}: {
  ratingId: number;
  alreadyReported: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<ReportState, FormData>(
    reportRating,
    {}
  );

  if (alreadyReported || state.done) {
    return <span className="text-sm text-muted-foreground">Prijavljeno</span>;
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="sm" />}>
        Prijavi
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Prijavi komentar</DialogTitle>
          <DialogDescription>
            Reci nam zašto je komentar neprikladan (uvreda, pretnja, laž).
          </DialogDescription>
        </DialogHeader>
        <form action={action} className="flex flex-col gap-3">
          <input type="hidden" name="rating_id" value={ratingId} />
          <label htmlFor={`razlog-${ratingId}`} className="text-sm font-medium">
            Razlog (3 do 300 znakova)
          </label>
          <textarea
            id={`razlog-${ratingId}`}
            name="razlog"
            required
            minLength={3}
            maxLength={300}
            rows={3}
            className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
          />
          {state.error && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <Button type="submit" disabled={pending}>
            {pending ? "Šaljem..." : "Pošalji prijavu"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
