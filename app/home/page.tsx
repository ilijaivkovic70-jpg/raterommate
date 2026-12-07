import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ConsentGate } from "@/components/ConsentGate";
import { RoomReminder } from "@/components/RoomReminder";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../login/actions";

async function Welcome() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("points")
    .eq("id", user.id)
    .maybeSingle<{ points: number }>();

  return (
    <ConsentGate>
      <h1 className="font-heading text-2xl">Dobrodošao/la!</h1>
      <p className="text-muted-foreground">
        Prijavljen/a si. Ovo je zaštićena stranica.
      </p>
      <p className="font-medium text-accent-foreground" aria-label="Tvoji poeni">
        ⭐ {profile?.points ?? 0} poena
      </p>
      <RoomReminder />
      <Link
        href="/profile/edit"
        className="text-primary underline underline-offset-4"
      >
        Moj profil
      </Link>
      <Link
        href="/search"
        className="text-primary underline underline-offset-4"
      >
        Pretraga studenata
      </Link>
      <Link
        href="/settings"
        className="text-primary underline underline-offset-4"
      >
        Podešavanja
      </Link>
      <form action={signOut}>
        <Button type="submit" variant="outline">
          Odjavi me
        </Button>
      </form>
    </ConsentGate>
  );
}

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4">
      <Suspense fallback={<p className="text-muted-foreground">Učitavam...</p>}>
        <Welcome />
      </Suspense>
    </main>
  );
}
