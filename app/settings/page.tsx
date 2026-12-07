import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { DeleteAccountForm } from "./delete-account-form";

async function Settings() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Podešavanja</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1 text-sm">
          <Link href="/privacy" className="text-primary underline underline-offset-4">
            Politika privatnosti
          </Link>
          <Link href="/terms" className="text-primary underline underline-offset-4">
            Uslovi korišćenja
          </Link>
        </div>
        <DeleteAccountForm />
      </CardContent>
    </Card>
  );
}

export default function SettingsPage() {
  return (
    <main className="flex flex-1 flex-col items-center p-4">
      <Suspense fallback={<p className="text-muted-foreground">Učitavam...</p>}>
        <Settings />
      </Suspense>
    </main>
  );
}
