# Oceni cimera

Aplikacija za studente u domovima: svako ima profil, ocenjuje cimere kratkim klik-upitnikom (anonimno ili javno), vodi broj sobe i skuplja poene. **Bezbednost podataka je prioritet broj 1.**

Pun plan sa koracima, rutama i dizajn sistemom je u `PLAN.md`. Čitaj ga pre rada i drži se redosleda koraka (0.1, 0.2, ...). Ne preskači korake i ne radi više koraka odjednom.

## Stack
- Next.js (App Router) + TypeScript
- Supabase (PostgreSQL, Auth, RLS)
- Tailwind CSS + shadcn/ui, Recharts za grafikone
- Zod za validaciju, Resend za mejl, Cloudflare Turnstile, Sentry
- Hosting: Vercel

## Komande
- `npm run dev` pokreće aplikaciju na `localhost:3000`
- `npm run build` proverava da build prolazi
- `npm run lint` proverava kod

## Korisnik
Početnik sa malo iskustva. Komuniciraj na **srpskom (latinica)**, jednostavno, bez žargona. Kad uvedeš novi pojam, objasni ga jednom rečenicom. Pre većih izmena kratko reci šta ćeš uraditi i zašto.

## Pravila rada
- Radi **jedan korak plana po sesiji**. Na kraju navedi šta je urađeno i kako da se proveri (rezultat iz plana).
- Pravi najmanju izmenu koja rešava zadatak. Bez dodatnih biblioteka i apstrakcija koje plan ne traži.
- Pre commit-a pokreni `npm run lint` i `npm run build`. Commit samo kad korisnik to traži.
- Svaka izmena baze ide kao novi fajl u `supabase/migrations/` (nikad izmena rada „napamet" u konzoli).

## Bezbednost (obavezno)
- **RLS mora biti uključen na svakoj tabeli.** Nova tabela bez RLS pravila se ne prihvata.
- `SUPABASE_SERVICE_ROLE_KEY` koristi se samo u server kodu. Nikad sa prefiksom `NEXT_PUBLIC_`, nikad u komponenti za browser.
- `.env.local` nikad ne ide na GitHub. Ne ispisuj ključeve u odgovorima.
- Svaki unos se proverava Zod šemom **na serveru** (`lib/validation.ts`). Provera u browseru nije zaštita.
- Server akcije uvek proveravaju `auth.getUser()` i da korisnik sme da menja taj podatak. Ne veruj id-ju iz forme.
- Poeni, bedževi i admin prava dodeljuju se samo na serveru ili u bazi, nikad iz browsera.
- Ne čuvaj mejl adrese u tabelama aplikacije, ne prikazuj ih drugim korisnicima.

## Anonimnost ocena
- Ocena ima polje `is_anonymous`. Čitanje ocena drugih ide **isključivo kroz pogled `ratings_public`**, koji kod anonimnih ocena ne vraća `rater_id`.
- Nigde u API odgovoru, mejlu ili logu ne sme da se vidi ko je anonimno ocenio.
- Jedan korisnik može da oceni istu osobu samo jednom (`UNIQUE(rater_id, ratee_id)`), a ne može sam sebe.
- Korisnik može da obriše nalog i sve svoje podatke (`ON DELETE CASCADE`).

## Struktura projekta
- `app/` stranice i server akcije (`actions.ts` uz stranicu)
- `components/` deljene komponente, `components/ui/` shadcn
- `lib/supabase/` klijenti (`client.ts`, `server.ts`), `lib/validation.ts`, `lib/rate-limit.ts`, `lib/email.ts`
- `supabase/migrations/` SQL migracije

## Konvencije
- TypeScript strogo, bez `any`.
- Komponente koje koriste Recharts, datume ili browser API: `"use client"`.
- Imena fajlova i promenljivih na engleskom, tekstovi u aplikaciji na srpskom (latinica).
- Boje, fontovi i senke samo iz dizajn sistema u `PLAN.md` (Tailwind tokeni), bez nasumičnih vrednosti.
- Dugmad najmanje 44 px visine, kontrast teksta najmanje 4.5:1, poštuj `prefers-reduced-motion`.
