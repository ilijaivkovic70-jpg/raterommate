import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm } from "./profile-form";

async function EditProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: dorms }] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, fakultet, dorm_id, room_number, bio, show_in_leaderboard")
      .eq("id", user.id)
      .single(),
    supabase.from("dorms").select("id, naziv, grad").order("naziv"),
  ]);

  if (!profile) {
    return <p className="text-destructive">Profil nije pronađen.</p>;
  }

  return <ProfileForm profile={profile} dorms={dorms ?? []} />;
}

export default function EditProfilePage() {
  return (
    <main className="flex flex-1 flex-col items-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Moj profil</CardTitle>
          <CardDescription>
            Ovo vide drugi prijavljeni studenti. Mejl adresa se nikome ne
            prikazuje.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Suspense
            fallback={<p className="text-muted-foreground">Učitavam...</p>}
          >
            <EditProfile />
          </Suspense>
          <Link href="/home" className="text-sm text-primary underline">
            Nazad na početnu
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
