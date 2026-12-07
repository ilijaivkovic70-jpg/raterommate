"use server";

import { redirect } from "next/navigation";
import { rateLimit } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { deleteAccountSchema } from "@/lib/validation";

export type DeleteAccountState = { error?: string };

// Briše nalog i SVE korisnikove podatke (profil, ocene koje je dao, prijave).
// `profiles`, `ratings`, `reports` imaju ON DELETE CASCADE na auth.users (001_init.sql),
// pa jedno brisanje u auth.users briše sve ostalo u bazi.
export async function deleteAccount(
  _prev: DeleteAccountState,
  formData: FormData
): Promise<DeleteAccountState> {
  // Ko se briše određuje server (sesija), nikad id iz forme.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Moraš biti prijavljen/a." };

  if (!rateLimit(`delete-account:${user.id}`, 5, 60 * 60 * 1000).ok) {
    return { error: "Previše pokušaja. Pokušaj ponovo kasnije." };
  }

  const parsed = deleteAccountSchema.safeParse({
    potvrda: formData.get("potvrda"),
  });
  if (!parsed.success) {
    return { error: "Otkucaj tačno OBRIŠI, velikim slovima." };
  }

  // Brisanje auth korisnika traži service_role ključ (RLS ga ne dozvoljava
  // običnom korisniku), zato ide isključivo ovde, na serveru.
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { error: "Brisanje naloga nije uspelo. Pokušaj ponovo." };

  await supabase.auth.signOut();
  redirect("/login");
}
