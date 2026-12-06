"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StarRating } from "@/components/ui/StarRating";

// Samo za razvoj: ukloni ili sakrij pre objave.
export default function DevPage() {
  const [rating, setRating] = useState(3);

  return (
    <main className="mx-auto w-full max-w-3xl space-y-10 p-6">
      <header>
        <h1 className="font-heading text-4xl font-bold">Dizajn sistem</h1>
        <p className="text-muted-foreground">Prikaz komponenti (samo za razvoj).</p>
      </header>

      <section className="space-y-3">
        <h2 className="font-heading text-xl font-semibold">Boje</h2>
        <div className="flex flex-wrap gap-3 text-sm">
          {[
            ["bg-primary", "primarna"],
            ["bg-star", "akcent"],
            ["bg-success", "uspeh"],
            ["bg-destructive", "greška"],
            ["bg-muted", "pozadina 2"],
            ["bg-border", "okvir"],
          ].map(([cls, name]) => (
            <div key={name} className="flex items-center gap-2">
              <span className={`${cls} size-8 rounded-xl shadow-card`} />
              {name}
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-heading text-xl font-semibold">Dugmad</h2>
        <div className="flex flex-wrap gap-3">
          <Button>Primarno</Button>
          <Button variant="secondary">Sekundarno</Button>
          <Button variant="outline">Okvir</Button>
          <Button variant="destructive">Prijavi</Button>
          <Button variant="link">Link</Button>
          <Button disabled>Isključeno</Button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-heading text-xl font-semibold">Zvezdice</h2>
        <div className="flex flex-wrap items-center gap-6">
          <StarRating value={rating} onChange={setRating} label="Čistoća" />
          <StarRating value={4} label="Prosek" />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-heading text-xl font-semibold">Kartice i polja</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Obična kartica</CardTitle>
              <CardDescription>Senka za karticu.</CardDescription>
            </CardHeader>
            <CardContent>
              <Input placeholder="Ime i prezime" aria-label="Ime i prezime" />
            </CardContent>
          </Card>
          <Card className="shadow-raised">
            <CardHeader>
              <CardTitle>Podignuta kartica</CardTitle>
              <CardDescription>Za istaknute stvari.</CardDescription>
            </CardHeader>
            <CardContent>
              <span className="inline-block rounded-pill bg-star px-3 py-1 text-sm font-semibold text-foreground">
                120 poena
              </span>
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  );
}
