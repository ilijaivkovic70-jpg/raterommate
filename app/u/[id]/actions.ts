"use server";

import { revalidatePath } from "next/cache";
import { rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { reportRatingSchema } from "@/lib/validation";

export type ReportState = { error?: string; done?: boolean };

export async function reportRating(
  _prev: ReportState,
  formData: FormData
): Promise<ReportState> {
  // Ko prijavljuje određuje server (sesija), nikad id iz forme.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Moraš biti prijavljen/a." };

  const parsed = reportRatingSchema.safeParse({
    rating_id: formData.get("rating_id"),
    razlog: formData.get("razlog"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  if (!rateLimit(`report:${user.id}`, 20, 60 * 60 * 1000).ok) {
    return { error: "Previše prijava u kratkom roku. Pokušaj kasnije." };
  }

  const { error } = await supabase.from("reports").insert({
    rating_id: parsed.data.rating_id,
    reporter_id: user.id,
    razlog: parsed.data.razlog,
  });

  if (error) {
    if (error.code === "23505") return { error: "Ovaj komentar si već prijavio/la." };
    if (error.message.includes("sopstvenu")) {
      return { error: "Ne možeš da prijaviš sopstvenu ocenu." };
    }
    return { error: "Prijava nije uspela. Pokušaj ponovo." };
  }

  revalidatePath("/u/[id]", "page");
  return { done: true };
}
