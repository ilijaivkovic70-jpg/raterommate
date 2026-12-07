"use server";

import { redirect } from "next/navigation";
import { rateLimit } from "@/lib/rate-limit";
import { RATING_CATEGORIES } from "@/lib/rating-categories";
import { createClient } from "@/lib/supabase/server";
import { submitRatingSchema } from "@/lib/validation";

export type RatingState = { error?: string };

export async function submitRating(
  _prev: RatingState,
  formData: FormData
): Promise<RatingState> {
  // Ko ocenjuje određuje server (sesija), nikad id iz forme.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Moraš biti prijavljen/a." };

  const scores = Object.fromEntries(
    RATING_CATEGORIES.map((c) => [c.key, formData.get(`score_${c.key}`)])
  );
  const parsed = submitRatingSchema.safeParse({
    ratee_id: formData.get("ratee_id"),
    scores,
    comment: formData.get("comment"),
    is_anonymous: formData.get("is_anonymous"),
  });
  if (!parsed.success) {
    const missing = parsed.error.issues.some((i) => i.path[0] === "scores");
    return {
      error: missing
        ? "Oceni sve kategorije (1 do 5 zvezdica)."
        : parsed.error.issues[0].message,
    };
  }
  const { ratee_id, scores: checked, comment, is_anonymous } = parsed.data;

  if (ratee_id === user.id) {
    return { error: "Ne možeš da oceniš sam/a sebe." };
  }
  if (!rateLimit(`rate:${user.id}`, 10, 60 * 60 * 1000).ok) {
    return { error: "Previše ocena u kratkom roku. Pokušaj ponovo kasnije." };
  }

  // Osoba mora da postoji i da ima popunjen profil.
  const { data: ratee } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", ratee_id)
    .not("display_name", "is", null)
    .maybeSingle();
  if (!ratee) return { error: "Ta osoba ne postoji." };

  // Već ocenjeno? Onda menjamo postojeću ocenu (RLS vidi samo tvoje ocene).
  const { data: existing } = await supabase
    .from("ratings")
    .select("id")
    .eq("rater_id", user.id)
    .eq("ratee_id", ratee_id)
    .maybeSingle();

  const { error } = existing
    ? await supabase
        .from("ratings")
        .update({ scores: checked, comment, is_anonymous })
        .eq("id", existing.id)
        .eq("rater_id", user.id)
    : await supabase.from("ratings").insert({
        rater_id: user.id,
        ratee_id,
        scores: checked,
        comment,
        is_anonymous,
      });

  if (error) {
    return { error: "Čuvanje ocene nije uspelo. Pokušaj ponovo." };
  }
  redirect(`/u/${ratee_id}`);
}
