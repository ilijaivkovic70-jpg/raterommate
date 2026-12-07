import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StarRating } from "@/components/ui/StarRating";
import { RatingRadar } from "@/components/RatingRadar";
import { RATING_CATEGORIES, type RatingCategoryKey } from "@/lib/rating-categories";
import { formatAgo } from "@/lib/time";
import { getLevel } from "@/lib/levels";
import { createClient } from "@/lib/supabase/server";
import { uuidSchema } from "@/lib/validation";
import { ReportButton } from "./report-button";

type Profile = {
  id: string;
  display_name: string | null;
  fakultet: string | null;
  room_number: string | null;
  room_updated_at: string | null;
  bio: string | null;
  points: number;
  dorms: { naziv: string; grad: string } | null;
};

type Badge = { naziv: string; opis: string };

// Kratke oznake da stanu oko dijagrama.
const SHORT_LABELS: Record<RatingCategoryKey, string> = {
  cistoca: "Čistoća",
  higijena: "Higijena",
  komunikacija: "Komunikacija",
  tisina: "Tišina",
  postovanje: "Poštovanje",
  gosti: "Gosti",
};

type PublicRating = {
  id: number;
  rater_id: string | null;
  rater_name: string | null;
  comment: string | null;
  created_at: string;
};

type Stats = {
  rating_count: number;
  avg_overall: number | null;
} & Record<`avg_${string}`, number | null>;

async function PublicProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "id, display_name, fakultet, room_number, room_updated_at, bio, points, dorms(naziv, grad)"
    )
    .eq("id", id)
    .maybeSingle<Profile>();
  // Nepopunjen profil se ne prikazuje (isto kao u pretrazi).
  if (!profile || !profile.display_name) notFound();

  // Bedževi su javni (kao i same ocene); dodeljuje ih isključivo baza (013_badges.sql).
  const { data: userBadges } = await supabase
    .from("user_badges")
    .select("badges(naziv, opis)")
    .eq("user_id", id)
    .returns<{ badges: Badge | null }[]>();
  const badges = (userBadges ?? []).map((b) => b.badges).filter((b): b is Badge => b !== null);

  // Prosek računa baza (pogled), ne browser.
  const { data: stats } = await supabase
    .from("profile_stats")
    .select("*")
    .eq("ratee_id", id)
    .maybeSingle<Stats>();

  const isMe = user.id === profile.id;

  // RLS dozvoljava da vidiš samo svoje ocene, pa ovo pokazuje da li si već ocenio/la.
  const { data: mine } = await supabase
    .from("ratings")
    .select("id")
    .eq("rater_id", user.id)
    .eq("ratee_id", id)
    .maybeSingle();
  const count = stats?.rating_count ?? 0;

  // Tuđe ocene se čitaju samo kroz pogled; kod anonimnih je rater_name prazan.
  const { data: entries } = await supabase
    .from("ratings_public")
    .select("id, rater_id, rater_name, comment, created_at")
    .eq("ratee_id", id)
    .not("comment", "is", null)
    .order("created_at", { ascending: false })
    .limit(20)
    .returns<PublicRating[]>();

  // RLS: vidiš samo svoje prijave, pa znamo za koje komentare je dugme već iskorišćeno.
  const { data: myReports } = await supabase
    .from("reports")
    .select("rating_id")
    .eq("reporter_id", user.id);
  const reportedIds = new Set((myReports ?? []).map((r) => r.rating_id as number));

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl">{profile.display_name}</h1>
        <p className="text-muted-foreground">
          {profile.dorms
            ? `${profile.dorms.naziv}, ${profile.dorms.grad}`
            : "Dom nije unet"}
          {profile.room_number ? ` · soba ${profile.room_number}` : ""}
          {profile.room_number && profile.room_updated_at
            ? ` · ažurirano ${formatAgo(profile.room_updated_at)}`
            : ""}
        </p>
        {profile.fakultet && (
          <p className="text-muted-foreground">{profile.fakultet}</p>
        )}
        {profile.bio && <p className="mt-2">{profile.bio}</p>}
        <p className="text-sm text-muted-foreground">
          Nivo {getLevel(profile.points)} · {profile.points} poena
        </p>
        {badges.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Bedževi">
            {badges.map((b) => (
              <li
                key={b.naziv}
                title={b.opis}
                className="animate-badge-in rounded-pill bg-accent px-3 py-1 text-sm font-medium text-accent-foreground"
              >
                🏅 {b.naziv}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ocene</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {count === 0 || !stats ? (
            <p className="text-muted-foreground">Još nema ocena.</p>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                Na osnovu {count} {count === 1 ? "ocene" : "ocena"} · prosek{" "}
                {stats.avg_overall}
              </p>
              <RatingRadar
                data={RATING_CATEGORIES.map((c) => ({
                  label: SHORT_LABELS[c.key],
                  value: Number(stats[`avg_${c.key}`] ?? 0),
                }))}
              />
              <ul className="flex flex-col gap-2">
                {RATING_CATEGORIES.map((c) => {
                  const avg = stats[`avg_${c.key}`];
                  return (
                    <li
                      key={c.key}
                      className="flex items-center justify-between gap-2"
                    >
                      <span>{c.label}</span>
                      <span className="flex items-center gap-2">
                        <StarRating
                          value={Math.round(avg ?? 0)}
                          label={c.label}
                        />
                        <span className="w-8 text-right text-sm">
                          {avg ?? "—"}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </CardContent>
      </Card>

      {entries && entries.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Komentari</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-3">
              {entries.map((e) => (
                <li key={e.id} className="flex flex-col gap-0.5">
                  <span className="text-sm text-muted-foreground">
                    {e.rater_id && e.rater_name ? (
                      <Link href={`/u/${e.rater_id}`} className="underline">
                        {e.rater_name}
                      </Link>
                    ) : (
                      "Anonimni student"
                    )}
                    {" · "}
                    {new Date(e.created_at).toLocaleDateString("sr-Latn-RS")}
                  </span>
                  <p>{e.comment}</p>
                  {e.id !== mine?.id && (
                    <div>
                      <ReportButton
                        ratingId={e.id}
                        alreadyReported={reportedIds.has(e.id)}
                      />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {isMe ? (
        <Link
          href="/profile/edit"
          className={buttonVariants({ variant: "outline" })}
        >
          Uredi moj profil
        </Link>
      ) : (
        <Link href={`/u/${profile.id}/rate`} className={buttonVariants()}>
          {mine ? "Izmeni ocenu" : "Oceni"}
        </Link>
      )}
    </>
  );
}

export default function ProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="flex flex-1 flex-col items-center p-4">
      <div className="flex w-full max-w-md flex-col gap-4">
        <Suspense
          fallback={<p className="text-muted-foreground">Učitavam...</p>}
        >
          <PublicProfile params={params} />
        </Suspense>
        <Link href="/search" className="text-sm text-primary underline">
          Nazad na pretragu
        </Link>
      </div>
    </main>
  );
}
