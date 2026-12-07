import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Rezervni put: ako neko ipak otvori link iz mejla, ovde se razmenjuje za sesiju.
// Uvek vodi na /home (ne prihvatamo adresu iz URL-a, da nema preusmeravanja na tuđ sajt).
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/home`);
  }
  return NextResponse.redirect(`${origin}/login`);
}
