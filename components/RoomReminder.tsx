import Link from "next/link";
import { buttonVariants, Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { confirmRoom } from "@/app/profile/actions";

// Baner "Da li si još u sobi X?" ako je podatak o sobi stariji od 90 dana.
// Da li je "staro" računa baza (room_is_stale), ne sat telefona.
export async function RoomReminder() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: stale } = await supabase.rpc("room_is_stale");
  if (!stale) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("room_number")
    .eq("id", user.id)
    .maybeSingle<{ room_number: string | null }>();
  if (!profile?.room_number) return null;

  return (
    <Card role="region" aria-label="Podsetnik za sobu" className="w-full max-w-md">
      <CardContent className="flex flex-col gap-3">
        <p className="font-medium">Da li si još u sobi {profile.room_number}?</p>
        <div className="flex gap-2">
          <form action={confirmRoom}>
            <Button type="submit">Da, isto je</Button>
          </form>
          <Link href="/profile/edit" className={buttonVariants({ variant: "outline" })}>
            Promeni
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
