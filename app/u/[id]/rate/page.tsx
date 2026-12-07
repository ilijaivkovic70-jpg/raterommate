import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RATING_CATEGORIES, type RatingCategoryKey } from "@/lib/rating-categories";
import { createClient } from "@/lib/supabase/server";
import { uuidSchema } from "@/lib/validation";
import { RateForm } from "./rate-form";

type ExistingRating = {
  scores: Partial<Record<RatingCategoryKey, number>>;
  comment: string | null;
  is_anonymous: boolean;
};

async function RateContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (user.id === id) redirect(`/u/${id}`); // sebe ne ocenjuješ

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", id)
    .maybeSingle<{ display_name: string | null }>();
  if (!profile || !profile.display_name) notFound();

  // Ako si već ocenio/la ovu osobu, forma se popunjava tvojom ocenom (izmena).
  const { data: existing } = await supabase
    .from("ratings")
    .select("scores, comment, is_anonymous")
    .eq("rater_id", user.id)
    .eq("ratee_id", id)
    .maybeSingle<ExistingRating>();

  const initialScores = Object.fromEntries(
    RATING_CATEGORIES.map((c) => [c.key, existing?.scores?.[c.key] ?? 0])
  ) as Record<RatingCategoryKey, number>;

  return (
    <>
    <Card>
      <CardHeader>
        <CardTitle>
          {existing ? "Izmeni ocenu: " : "Oceni: "}
          {profile.display_name}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <RateForm
          rateeId={id}
          initialScores={initialScores}
          initialComment={existing?.comment ?? ""}
          initialAnonymous={existing?.is_anonymous ?? true}
          isEdit={!!existing}
        />
      </CardContent>
    </Card>
    <Link href={`/u/${id}`} className="text-sm text-primary underline">
      Nazad na profil
    </Link>
    </>
  );
}

export default function RatePage({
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
          <RateContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}
