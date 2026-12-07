import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

// Pridruživanje grupi preko pozivnog koda (korak 2.3). Ko se pridružuje
// određuje server (sesija); kod grupe sam ne otkriva ništa o nalogu.
export default async function JoinGroupPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase.rpc("join_group", { p_code: code });

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 text-center">
      <p>
        {error
          ? "Ovaj pozivni link nije važeći."
          : "Pridružio/la si se grupi! 🎉"}
      </p>
      <Link href="/home" className={buttonVariants()}>
        Nazad na početnu
      </Link>
    </main>
  );
}
