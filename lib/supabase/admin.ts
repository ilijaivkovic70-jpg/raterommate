import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// Klijent sa service_role ključem. SME da se koristi SAMO ovde (server),
// nikad u klijentskoj komponenti. "server-only" baca grešku pri build-u
// ako bi ovaj fajl greškom završio u kodu za browser.
// Koristi se isključivo za brisanje naloga iz auth.users (RLS to ne dozvoljava).
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
