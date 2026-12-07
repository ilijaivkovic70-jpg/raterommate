"use server";

import { revalidatePath } from "next/cache";
import { rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { moderateReportSchema } from "@/lib/validation";

export type ModerateState = { error?: string };

// "remove" sakriva komentar prijavljene ocene (hidden_by_admin) i zatvara
// prijavu kao pregledanu; "dismiss" odbacuje prijavu, komentar ostaje.
// Da li je korisnik admin provera se OVDE, na serveru — RLS (011_admin.sql)
// ovo isto proveri i u bazi, pa čak i izmenjen zahtev ne može da prođe.
export async function moderateReport(
  _prev: ModerateState,
  formData: FormData
): Promise<ModerateState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Moraš biti prijavljen/a." };

  if (!rateLimit(`moderate:${user.id}`, 60, 60 * 60 * 1000).ok) {
    return { error: "Previše radnji. Pokušaj ponovo kasnije." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .single();
  if (!profile?.is_admin) return { error: "Nemaš pravo pristupa." };

  const parsed = moderateReportSchema.safeParse({
    report_id: formData.get("report_id"),
    rating_id: formData.get("rating_id"),
    action: formData.get("action"),
  });
  if (!parsed.success) return { error: "Nevažeći zahtev." };

  const { report_id, rating_id, action } = parsed.data;

  if (action === "remove") {
    const { error } = await supabase
      .from("ratings")
      .update({ hidden_by_admin: true })
      .eq("id", rating_id);
    if (error) return { error: "Uklanjanje komentara nije uspelo." };

    const { error: reportError } = await supabase
      .from("reports")
      .update({ status: "reviewed" })
      .eq("id", report_id);
    if (reportError) return { error: "Izmena prijave nije uspela." };
  } else {
    const { error } = await supabase
      .from("reports")
      .update({ status: "dismissed" })
      .eq("id", report_id);
    if (error) return { error: "Odbacivanje prijave nije uspelo." };
  }

  revalidatePath("/admin");
  return {};
}
