"use server";

import { revalidatePath } from "next/cache";
import { rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { profileSchema } from "@/lib/validation";

export type ProfileState = {
  ok?: boolean;
  error?: string;
};

export async function updateProfile(
  _prev: ProfileState,
  formData: FormData
): Promise<ProfileState> {
  // Ko je korisnik određuje server (sesija), nikad id iz forme.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Moraš biti prijavljen/a." };

  if (!rateLimit(`profile:${user.id}`, 20, 60 * 60 * 1000).ok) {
    return { error: "Previše izmena. Pokušaj ponovo kasnije." };
  }

  const parsed = profileSchema.safeParse({
    display_name: formData.get("display_name"),
    fakultet: formData.get("fakultet"),
    dorm_id: formData.get("dorm_id"),
    room_number: formData.get("room_number"),
    bio: formData.get("bio"),
    show_in_leaderboard: formData.get("show_in_leaderboard"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  // RLS dozvoljava izmenu samo sopstvenog reda; .eq("id", user.id) je dodatna provera.
  // room_updated_at postavlja baza (okidač), ne šaljemo ga.
  const { error } = await supabase
    .from("profiles")
    .update(parsed.data)
    .eq("id", user.id);

  if (error) return { error: "Čuvanje nije uspelo. Pokušaj ponovo." };

  revalidatePath("/profile/edit");
  return { ok: true };
}

// "Da, isto je": datum osvežava baza (confirm_room), ne browser.
export async function confirmRoom(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  if (!rateLimit(`confirm-room:${user.id}`, 10, 60 * 60 * 1000).ok) return;

  await supabase.rpc("confirm_room");
  revalidatePath("/home");
  revalidatePath("/u/[id]", "page");
}
