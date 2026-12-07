import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { searchSchema } from "@/lib/validation";

const PAGE_SIZE = 20;

type Dorm = { id: number; naziv: string; grad: string };
type Result = {
  id: string;
  display_name: string;
  room_number: string | null;
  dorms: { naziv: string; grad: string } | null;
};

type Stat = { ratee_id: string; avg_overall: number | null; rating_count: number };

// Znakovi % i _ imaju posebno značenje u ilike; tretiramo ih kao obična slova.
const escapeLike = (s: string) => s.replace(/[\\%_]/g, "\\$&");

const selectClass =
  "h-11 w-full rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";

async function Search({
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
  const params = searchSchema.safeParse({
    q: raw.q,
    dorm: raw.dorm,
    room: raw.room,
    page: raw.page,
  });
  const { q, dorm, room, page } = params.success
    ? params.data
    : { q: null, dorm: null, room: null, page: 1 };

  const { data: dorms } = await supabase
    .from("dorms")
    .select("id, naziv, grad")
    .order("grad")
    .order("naziv")
    .returns<Dorm[]>();

  const searched = q !== null || dorm !== null || room !== null;
  let results: Result[] = [];
  let hasNext = false;
  let limited = false;
  const statsById = new Map<string, Stat>();

  if (searched) {
    if (!rateLimit(`search:${user.id}`, 60, 60 * 1000).ok) {
      limited = true;
    } else {
      let query = supabase
        .from("profiles")
        .select("id, display_name, room_number, dorms(naziv, grad)")
        .not("display_name", "is", null) // samo popunjeni profili
        .neq("id", user.id) // ne tražiš sebe
        .order("display_name")
        .order("id");
      if (q) query = query.ilike("display_name", `%${escapeLike(q)}%`);
      if (dorm) query = query.eq("dorm_id", dorm);
      if (room) query = query.ilike("room_number", `${escapeLike(room)}%`);

      const from = (page - 1) * PAGE_SIZE;
      // Tražimo jedan red viška da znamo da li postoji sledeća strana.
      const { data } = await query
        .range(from, from + PAGE_SIZE)
        .returns<Result[]>();
      const rows = data ?? [];
      hasNext = rows.length > PAGE_SIZE;
      results = rows.slice(0, PAGE_SIZE);

      // Proseci iz pogleda profile_stats (računa baza).
      if (results.length > 0) {
        const { data: stats } = await supabase
          .from("profile_stats")
          .select("ratee_id, avg_overall, rating_count")
          .in(
            "ratee_id",
            results.map((r) => r.id)
          )
          .returns<Stat[]>();
        for (const s of stats ?? []) statsById.set(s.ratee_id, s);
      }
    }
  }

  const pageHref = (p: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (dorm) sp.set("dorm", String(dorm));
    if (room) sp.set("room", room);
    sp.set("page", String(p));
    return `/search?${sp.toString()}`;
  };

  const cities = Array.from(new Set((dorms ?? []).map((d) => d.grad)));

  return (
    <>
      <form method="get" className="flex flex-col gap-3">
        <label htmlFor="q" className="text-sm font-medium">
          Ime
        </label>
        <Input id="q" name="q" defaultValue={q ?? ""} maxLength={50} />

        <label htmlFor="dorm" className="text-sm font-medium">
          Dom
        </label>
        <select
          id="dorm"
          name="dorm"
          defaultValue={dorm ?? ""}
          className={selectClass}
        >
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

        <label htmlFor="room" className="text-sm font-medium">
          Broj sobe
        </label>
        <Input id="room" name="room" defaultValue={room ?? ""} maxLength={10} />

        <Button type="submit">Pretraži</Button>
      </form>

      {limited && (
        <p role="alert" className="text-sm text-destructive">
          Previše pretraga. Sačekaj minut pa pokušaj ponovo.
        </p>
      )}
      {searched && !limited && results.length === 0 && (
        <p className="text-muted-foreground">
          Nema rezultata. Probaj sa manje podataka.
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {results.map((r) => (
          <li key={r.id}>
            <Card size="sm">
              <CardContent className="flex flex-col gap-1">
                <Link
                  href={`/u/${r.id}`}
                  className="font-heading text-base text-primary underline underline-offset-4"
                >
                  {r.display_name}
                </Link>
                <p className="text-muted-foreground">
                  {r.dorms
                    ? `${r.dorms.naziv}, ${r.dorms.grad}`
                    : "Dom nije unet"}
                  {r.room_number ? ` · soba ${r.room_number}` : ""}
                </p>
                <p className="text-sm text-muted-foreground">
                  {statsById.get(r.id)?.avg_overall
                    ? `Prosečna ocena: ${statsById.get(r.id)?.avg_overall} (${statsById.get(r.id)?.rating_count})`
                    : "Još nema ocena"}
                </p>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      {(page > 1 || hasNext) && (
        <nav className="flex justify-between text-sm" aria-label="Strane">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className="text-primary underline">
              ← Prethodna
            </Link>
          ) : (
            <span />
          )}
          {hasNext && (
            <Link href={pageHref(page + 1)} className="text-primary underline">
              Sledeća →
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="flex flex-1 flex-col items-center p-4">
      <div className="flex w-full max-w-md flex-col gap-4">
        <h1 className="font-heading text-2xl">Pretraga studenata</h1>
        <Suspense
          fallback={<p className="text-muted-foreground">Učitavam...</p>}
        >
          <Search searchParams={searchParams} />
        </Suspense>
        <Link href="/home" className="text-sm text-primary underline">
          Nazad na početnu
        </Link>
      </div>
    </main>
  );
}
