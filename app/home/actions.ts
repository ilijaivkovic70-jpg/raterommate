"use server";

import { revalidatePath } from "next/cache";
import { rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

// Pristanak na pravila (korak 1.9). Datum postavlja baza (accept_terms()).
export async function acceptTerms(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  if (!rateLimit(`accept-terms:${user.id}`, 10, 60 * 60 * 1000).ok) return;

  await supabase.rpc("accept_terms");
  revalidatePath("/home");
}
