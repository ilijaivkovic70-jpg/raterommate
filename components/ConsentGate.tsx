import Link from "next/link";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { acceptTerms } from "@/app/home/actions";

// Pre prve upotrebe korisnik mora da prihvati pravila. Datum pristanka
// (consented_at) postavlja baza (accept_terms()), ne browser.
export async function ConsentGate({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return <>{children}</>;

  const { data: profile } = await supabase
    .from("profiles")
    .select("consented_at")
    .eq("id", user.id)
    .maybeSingle<{ consented_at: string | null }>();

  if (profile?.consented_at) return <>{children}</>;

  return (
    <div className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-border p-4">
      <h1 className="font-heading text-xl">Pre nego što počneš</h1>
      <p className="text-sm text-muted-foreground">
        Pročitaj{" "}
        <Link href="/privacy" className="text-primary underline">
          Politiku privatnosti
        </Link>{" "}
        i{" "}
        <Link href="/terms" className="text-primary underline">
          Uslove korišćenja
        </Link>
        . Nastavkom ih prihvataš.
      </p>
      <form action={acceptTerms}>
        <Button type="submit">Prihvatam, nastavi</Button>
      </form>
    </div>
  );
}
