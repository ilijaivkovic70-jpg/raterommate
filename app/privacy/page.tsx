export default function PrivacyPage() {
  return (
    <main className="flex flex-1 flex-col items-center p-4">
      <article className="flex w-full max-w-md flex-col gap-4">
        <h1 className="font-heading text-2xl">Politika privatnosti</h1>
        <p className="text-sm text-muted-foreground">
          NACRT — ovaj tekst mora da pregleda osoba koja poznaje Zakon o
          zaštiti podataka o ličnosti pre nego što aplikacija krene u javnu
          upotrebu.
        </p>
        <div className="flex flex-col gap-3 text-sm">
          <p>
            <strong>Koje podatke čuvamo:</strong> ime koje uneseš, fakultet,
            dom, broj sobe, kratak opis (bio), ocene koje daš i primiš, i
            komentari uz ocene. Mejl adresu čuva samo Supabase (naš
            dobavljač usluge prijave), ne i naša aplikacija, i drugim
            korisnicima se nikad ne prikazuje.
          </p>
          <p>
            <strong>Anonimne ocene:</strong> kad izabereš &bdquo;Anonimno&ldquo;, tvoj
            identitet se ne čuva uz tu ocenu na način koji drugi korisnici
            mogu da vide — ni u prikazu profila, ni u odgovoru aplikacije.
          </p>
          <p>
            <strong>Brisanje:</strong> u svakom trenutku možeš da obrišeš
            nalog u delu &bdquo;Podešavanja&ldquo;. Brišu se tvoj profil, ocene koje si dao/la
            i tvoje prijave, trajno i odmah.
          </p>
          <p>
            <strong>Kome se obratiti:</strong> [ovde ide kontakt osobe
            odgovorne za zaštitu podataka, pre javnog pokretanja].
          </p>
        </div>
      </article>
    </main>
  );
}
