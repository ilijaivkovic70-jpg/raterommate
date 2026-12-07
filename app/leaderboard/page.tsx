import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

type Dorm = { id: number; naziv: string; grad: string };
type Entry = {
  id: string;
  display_name: string;
  dorm_id: number | null;
  points: number;
};

const selectClass =
  "h-11 w-full rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";

async function Leaderboard({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const raw = await searchParams;
  const dormParam = typeof raw.dorm === "string" ? raw.dorm : "";
  const dorm = /^\d+$/.test(dormParam) ? Number(dormParam) : null;

  const { data: dorms } = await supabase
    .from("dorms")
    .select("id, naziv, grad")
    .order("grad")
    .order("naziv")
    .returns<Dorm[]>();

  // Pogled leaderboard_public (015_leaderboard.sql) već filtrira samo one
  // koji su se sami uključili i sortira po poenima (nikad po oceni).
  let query = supabase.from("leaderboard_public").select("id, display_name, dorm_id, points");
  if (dorm) query = query.eq("dorm_id", dorm);
  const { data: entries } = await query.limit(20).returns<Entry[]>();

  const cities = Array.from(new Set((dorms ?? []).map((d) => d.grad)));
  const dormName = (id: number | null) => (dorms ?? []).find((d) => d.id === id)?.naziv;

  return (
    <>
      <form method="get" className="flex flex-col gap-1.5">
        <label htmlFor="dorm" className="text-sm font-medium">
          Dom
        </label>
        <select id="dorm" name="dorm" defaultValue={dorm ?? ""} className={selectClass}>
          <option value="">Svi domovi</option>
          {cities.map((grad) => (
            <optgroup key={grad} label={grad}>
              {(dorms ?? [])
                .filter((d) => d.grad === grad)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.naziv}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <Button type="submit" variant="outline">
          Filtriraj
        </Button>
      </form>

      {(entries ?? []).length === 0 ? (
        <p className="text-muted-foreground">
          Niko sa uključenom opcijom još nije na listi.
        </p>
      ) : (
        <ol className="flex flex-col gap-2">
          {(entries ?? []).map((e, i) => (
            <li key={e.id}>
              <Card size="sm">
                <CardContent className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <span className="w-6 text-right text-muted-foreground">
                      {i + 1}.
                    </span>
                    <Link
                      href={`/u/${e.id}`}
                      className="font-medium text-primary underline underline-offset-4"
                    >
                      {e.display_name}
                    </Link>
                    {dormName(e.dorm_id) && (
                      <span className="text-sm text-muted-foreground">
                        {dormName(e.dorm_id)}
                      </span>
                    )}
                  </span>
                  <span className="font-medium">{e.points} poena</span>
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

export default function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="flex flex-1 flex-col items-center p-4">
      <div className="flex w-full max-w-md flex-col gap-4">
        <h1 className="font-heading text-2xl">Rang lista</h1>
        <Suspense fallback={<p className="text-muted-foreground">Učitavam...</p>}>
          <Leaderboard searchParams={searchParams} />
        </Suspense>
        <Link href="/home" className="text-sm text-primary underline">
          Nazad na početnu
        </Link>
      </div>
    </main>
  );
}
