"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { deleteAccount, type DeleteAccountState } from "./actions";

export function DeleteAccountForm() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<DeleteAccountState, FormData>(
    deleteAccount,
    {}
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="destructive" />}>
        Obriši nalog
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Obriši nalog</DialogTitle>
          <DialogDescription>
            Ovo trajno briše tvoj profil, sve ocene koje si dao/la i sve tvoje
            prijave. Ne može da se vrati. Da potvrdiš, otkucaj OBRIŠI.
          </DialogDescription>
        </DialogHeader>
        <form action={action} className="flex flex-col gap-3">
          <Input
            name="potvrda"
            required
            placeholder="OBRIŠI"
            autoComplete="off"
          />
          {state.error && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <Button type="submit" variant="destructive" disabled={pending}>
            {pending ? "Brišem..." : "Trajno obriši nalog"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
