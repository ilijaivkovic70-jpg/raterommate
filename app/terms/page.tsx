export default function TermsPage() {
  return (
    <main className="flex flex-1 flex-col items-center p-4">
      <article className="flex w-full max-w-md flex-col gap-4">
        <h1 className="font-heading text-2xl">Uslovi korišćenja</h1>
        <p className="text-sm text-muted-foreground">
          NACRT — ovaj tekst mora da pregleda osoba koja poznaje relevantne
          propise pre nego što aplikacija krene u javnu upotrebu.
        </p>
        <div className="flex flex-col gap-3 text-sm">
          <p>
            Aplikacija je namenjena studentima koji žive u studentskim
            domovima, za ocenjivanje cimera na osnovu stvarnog iskustva.
          </p>
          <p>
            <strong>Zabranjeno je:</strong> pisanje uvreda, pretnji, laži ili
            otkrivanje tuđih ličnih podataka u komentarima. Neprikladan
            komentar se sa tri prijave automatski sklanja do pregleda.
          </p>
          <p>
            <strong>Odgovornost:</strong> korisnik je odgovoran za tačnost
            onoga što napiše. Ocene izražavaju lično iskustvo, a ne zvaničan
            stav doma ili fakulteta.
          </p>
          <p>
            Korišćenjem aplikacije prihvataš ova pravila i Politiku
            privatnosti.
          </p>
        </div>
      </article>
    </main>
  );
}
