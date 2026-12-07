"use server";

import { createClient } from "@/lib/supabase/server";

// Vraća kod moje pozivnice: postojeći ako već imam grupu, inače pravi novu
// (create_group u bazi generiše nasumičan, dugačak kod — korak 2.3).
export async function getMyInviteCode(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: existing } = await supabase
    .from("groups")
    .select("code")
    .eq("created_by", user.id)
    .limit(1)
    .maybeSingle<{ code: string }>();
  if (existing) return existing.code;

  const { data: code } = await supabase.rpc("create_group");
  return (code as string | null) ?? null;
}
