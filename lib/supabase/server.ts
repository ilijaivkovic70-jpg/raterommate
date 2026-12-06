import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Klijent za server (server komponente, server akcije, route handlers).
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Poziv iz server komponente ne sme da upisuje kolacice; ignorisemo.
            // Sesiju ce osveziti middleware (korak 0.6).
          }
        },
      },
    }
  );
}
