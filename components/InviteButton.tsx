"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { getMyInviteCode } from "@/app/groups/actions";

// "Podeli" dugme (korak 2.3): Web Share API, uz kopiranje u klipbord kao rezervu
// za browsere koji ga ne podržavaju.
export function InviteButton() {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleClick() {
    setPending(true);
    setMessage(null);
    const code = await getMyInviteCode();
    setPending(false);

    if (!code) {
      setMessage("Pozivnica trenutno ne radi. Pokušaj ponovo.");
      return;
    }

    const url = `${window.location.origin}/g/${code}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Oceni cimera",
          text: "Pridruži se na Oceni cimera",
          url,
        });
      } catch {
        // Korisnik je otkazao deljenje — to nije greška.
      }
    } else {
      await navigator.clipboard.writeText(url);
      setMessage("Link je kopiran u klipbord.");
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <Button type="button" variant="outline" onClick={handleClick} disabled={pending}>
        {pending ? "Pripremam..." : "Pozovi prijatelje"}
      </Button>
      {message && <p className="text-sm text-muted-foreground">{message}</p>}
    </div>
  );
}
