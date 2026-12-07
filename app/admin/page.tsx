import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { ModerateButtons } from "./moderate-buttons";

// Samo admin vidi ovu stranicu; svi ostali dobijaju 404 (ne 403, da ne
// otkrivamo da ruta postoji). Provera ide kroz profiles.is_admin na serveru.
export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) notFound();

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .single();
  if (!profile?.is_admin) notFound();

  const { data: reports } = await supabase
    .from("reports")
    .select("id, razlog, rating_id")
    .eq("status", "open")
    .order("id");

  const ratingIds = [...new Set((reports ?? []).map((r) => r.rating_id))];
  const { data: ratings } = ratingIds.length
    ? await supabase.from("ratings").select("id, comment, ratee_id").in("id", ratingIds)
    : { data: [] as { id: number; comment: string | null; ratee_id: string }[] };

  const rateeIds = [...new Set((ratings ?? []).map((r) => r.ratee_id))];
  const { data: profiles } = rateeIds.length
    ? await supabase.from("profiles").select("id, display_name").in("id", rateeIds)
    : { data: [] as { id: string; display_name: string | null }[] };

  const items = (reports ?? []).map((report) => {
    const rating = ratings?.find((r) => r.id === report.rating_id);
    const ratee = profiles?.find((p) => p.id === rating?.ratee_id);
    return { report, rating, rateeName: ratee?.display_name ?? "Nepoznato" };
  });

  return (
    <main className="flex flex-1 flex-col items-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>Moderacija prijava</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {items.length === 0 && (
            <p className="text-muted-foreground">Nema otvorenih prijava.</p>
          )}
          {items.map(({ report, rating, rateeName }) => (
            <div key={report.id} className="rounded-xl border p-4 shadow-sm">
              <p className="text-sm text-muted-foreground">
                Prijava na ocenu korisnika <strong>{rateeName}</strong>
              </p>
              <p className="mt-1">
                „{rating?.comment ?? "(komentar je već uklonjen)"}&rdquo;
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                Razlog prijave: {report.razlog}
              </p>
              <ModerateButtons reportId={report.id} ratingId={report.rating_id} />
            </div>
          ))}
        </CardContent>
      </Card>
    </main>
  );
}
