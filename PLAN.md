# Plan implementacije: „Oceni cimera"

Aplikacija za studente u domovima. Svako ima profil, ocenjuje cimere kratkim klik-upitnikom (anonimno ili javno), vodi broj sobe i skuplja poene.

**Stack:** Next.js + TypeScript · Supabase (PostgreSQL + Auth + RLS) · Tailwind CSS · shadcn/ui · Recharts · Vercel · Resend · Cloudflare Turnstile · Zod · Sentry · PWA

**Odluke o privatnosti:**
- Ocenjivač bira: **anonimno** ili **javno** (sa imenom).
- Korisnik može da obriše nalog i sve svoje podatke.
- Prag „vidi se tek od 3 ocene" za sada ne radimo (vidi napomenu 1.5).

**Pravilo čitanja:** koraci idu redom. Korak sme da zavisi samo od ranijih koraka. Jedan korak = jedna sesija rada.

---

# FAZA 0 — Postavka

### 0.1 Skelet projekta
**Opis:** Pravimo prazan projekat na kome gradimo sve ostalo, i odmah ga stavljamo na GitHub.
**Zadaci:**
- `npx create-next-app@latest oceni-cimera` (TypeScript, Tailwind, App Router, ESLint).
- `npx shadcn@latest init`, pa dodati `button`, `input`, `card`, `dialog`, `toast`.
- Instalirati: `@supabase/supabase-js @supabase/ssr zod recharts`.
- Napraviti GitHub repozitorijum i prvi commit.
- Napraviti `.env.local` i dodati ga u `.gitignore`.

**Rezultat:** `npm run dev` otvara početnu stranicu na `localhost:3000`, a kod je na GitHub-u.
**Napomena:** Fajl `.env.local` nikad ne ide na GitHub. Proveri `.gitignore` pre prvog commit-a.

### 0.2 Supabase projekat i veza sa aplikacijom
**Opis:** Pravimo bazu u oblaku i povezujemo je sa aplikacijom.
**Zadaci:**
- Napraviti projekat na supabase.com (region: Frankfurt, najbliži Srbiji).
- U `.env.local` upisati `NEXT_PUBLIC_SUPABASE_URL` i `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Napraviti `lib/supabase/client.ts` (za browser) i `lib/supabase/server.ts` (za server).

**Rezultat:** Aplikacija uspešno čita iz Supabase-a (probni upit ne daje grešku).
**Napomena:** `service_role` ključ je „glavni ključ" baze. Nikad ga ne stavljaj u kod koji ide u browser.

### 0.3 Dizajn sistem (osnova)
**Opis:** Određujemo boje, slova i izgled komponenti jednom, da kasnije sve izgleda ujednačeno.
**Zadaci:**
- U `tailwind.config.ts` i `app/globals.css` upisati boje, fontove i senke iz sekcije „Dizajn sistem".
- Napraviti `components/ui/StarRating.tsx` (zvezdice za prikaz i unos).
- Napraviti `app/dev/page.tsx` sa prikazom svih komponenti (samo za razvoj).

**Rezultat:** Na `/dev` se vide dugmad, kartice i zvezdice u konačnom izgledu.
**Napomena:** Stranicu `/dev` ukloni ili sakrij pre objave.

### 0.4 Rani deploy na Vercel
**Opis:** Objavljujemo prazan projekat odmah, da greške u objavi otkrijemo na početku, a ne na kraju.
**Zadaci:**
- Uvezati GitHub repozitorijum na vercel.com.
- U Vercel podešavanja uneti iste promenljive kao u `.env.local`.
- U Supabase (`Authentication → URL Configuration`) dodati Vercel adresu kao dozvoljenu.

**Rezultat:** Aplikacija radi na javnoj `*.vercel.app` adresi, a svaki `git push` je automatski objavljuje.
**Napomena:** Ako zaboraviš da dodaš Vercel adresu u Supabase, prijava na živoj stranici neće raditi, a lokalno hoće.

### 0.5 Baza: tabele i pravila pristupa
**Opis:** Pravimo tabele za profile, domove, ocene i prijave, i odmah uključujemo pravila ko šta sme da vidi (RLS).
**Zadaci:** U Supabase SQL editoru napraviti i sačuvati u `supabase/migrations/001_init.sql`:
- `dorms` (id, naziv, grad).
- `profiles` (id = auth korisnik, display_name, fakultet, dorm_id, room_number, room_updated_at, bio, points, created_at).
- `ratings` (id, rater_id, ratee_id, is_anonymous, scores jsonb, comment, created_at, `UNIQUE(rater_id, ratee_id)`, `CHECK(rater_id <> ratee_id)`).
- `reports` (id, reporter_id, rating_id, razlog, status).
- `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` na svim tabelama, plus pravila: profil čita svako prijavljeno, piše samo vlasnik.

**Rezultat:** Tabele postoje, RLS je uključen, a nepriavljen korisnik ne može da pročita ništa.
**Napomena:** Tabela bez uključenog RLS-a je otvorena svima. Proveri `Security Advisor` u Supabase-u posle migracije.

### 0.6 Prijava mejlom (bez lozinke)
**Opis:** Korisnik unese mejl, dobije 6-cifreni kod, unese ga i prijavljen je.
**Zadaci:**
- `app/login/page.tsx` (unos mejla, pa unos koda).
- `app/auth/callback/route.ts` i `middleware.ts` za čuvanje sesije i zaštitu ruta.
- Trigger u bazi koji pri prvoj prijavi pravi red u `profiles`.
- U Supabase Auth podesiti mejl šablon tako da šalje kod (`{{ .Token }}`), ne link.
- Povezati Resend kao SMTP u Supabase (`Authentication → SMTP`).

**Rezultat:** Novi korisnik se prijavi kodom sa mejla i vidi zaštićenu stranicu `/home`; odjavljen korisnik se preusmerava na `/login`.
**Napomena 1:** Ugrađeni Supabase mejl šalje samo par poruka na sat. Resend SMTP podesi odmah, inače testiranje staje posle par pokušaja.
**Napomena 2:** Linkovi iz mejla se često otvaraju u pogrešnom browseru (npr. u Instagram-u). Zato kod, a ne link.

### 0.7 Osnovna zaštita
**Opis:** Postavljamo štitove pre prve prave funkcije: protiv botova, spama i loših unosa.
**Zadaci:**
- Cloudflare Turnstile na `/login`.
- `lib/validation.ts` sa Zod šemama (ime, soba, ocena, komentar).
- `lib/rate-limit.ts` (npr. maks. 10 ocena na sat po korisniku).
- Sentry (`npx @sentry/wizard@latest -i nextjs`).
- Zaglavlja bezbednosti u `next.config.ts` (CSP, X-Frame-Options).

**Rezultat:** Prijava traži Turnstile proveru, a nevažeći unos vraća jasnu grešku umesto da stigne do baze.
**Napomena:** Proveru unosa radi i na serveru. Provera samo u browseru nije zaštita, jer je svako može zaobići.

---

# FAZA 1 — MVP (srž)

### 1.1 Moj profil
**Opis:** Korisnik popunjava svoj profil: ime, fakultet, dom, broj sobe.
**Zadaci:**
- `app/profile/edit/page.tsx` (forma sa Zod proverom).
- Padajuća lista domova iz tabele `dorms` (ubaciti seed podatke za domove u Beogradu, Novom Sadu, Nišu).
- Server akcija `updateProfile` u `app/profile/actions.ts`.
- Postavljanje `room_updated_at = now()` pri svakoj promeni sobe.

**Rezultat:** Korisnik sačuva profil i vidi svoje podatke posle ponovnog učitavanja.
**Napomena:** Server akcija mora da proveri da je `user.id` isti kao id profila koji se menja. Ne veruj id-u koji dolazi iz forme.

### 1.2 Pretraga studenata
**Opis:** Student koji je dobio sobu pronalazi cimera po imenu, domu i broju sobe.
**Zadaci:**
- `app/search/page.tsx` sa poljima: ime, dom, soba.
- Upit sa `ilike` i ograničenjem na 20 rezultata, uz paginaciju.
- Kartica rezultata: ime, dom, soba, prosečna ocena.

**Rezultat:** Pretraga „Marko" + dom „Studentski grad" vraća listu sa karticama.
**Napomena:** Ne prikazuj mejl adrese nikome. U `profiles` mejl ni ne čuvaj (ostaje u Supabase Auth).

### 1.3 Javni profil cimera
**Opis:** Stranica jedne osobe: ime, dom, soba, broj ocena i prosek.
**Zadaci:**
- `app/u/[id]/page.tsx`.
- SQL pogled `profile_stats` (broj ocena, prosek po kategoriji).
- Dugme „Oceni" i prazno stanje („Još nema ocena").

**Rezultat:** Otvaranje `/u/<id>` prikazuje profil i statistiku (i kad nema ocena).
**Napomena:** Prosek računaj u bazi (pogled), ne u browseru, da ne preuzimaš sve ocene.

### 1.4 Upitnik za ocenjivanje
**Opis:** Ocenjivanje je kratak klik-upitnik: zvezdice po kategorijama plus opcioni tekst.
**Zadaci:**
- `app/u/[id]/rate/page.tsx`.
- Kategorije (1–5 zvezdica): Čistoća, Higijena, Komunikacija, Tišina/noćni mir, Poštovanje tuđih stvari, Gosti i žurke.
- Opciono polje za komentar (do 500 znakova).
- Server akcija `submitRating` sa Zod proverom i ograničenjem broja zahteva.
- Zabrana ocenjivanja samog sebe i duple ocene (zasniva se na `UNIQUE` u bazi).

**Rezultat:** Korisnik oceni cimera u manje od 30 sekundi, a ocena se pojavljuje u bazi.
**Napomena:** Ako korisnik oceni istu osobu ponovo, prikaži „Izmeni ocenu" umesto greške.

### 1.5 Anonimno ili javno ocenjivanje
**Opis:** Pri ocenjivanju korisnik bira prekidač „Anonimno / Pod mojim imenom".
**Zadaci:**
- Polje `is_anonymous` u formi (podrazumevano: anonimno).
- Pogled `ratings_public` koji za anonimne ocene **ne vraća** `rater_id`.
- RLS na `ratings`: čitati sme samo `rater_id = auth.uid()` (svoje ocene); svi ostali čitaju isključivo kroz pogled.
- Na profilu: kod javne ocene prikaži ime ocenjivača, kod anonimne „Anonimni student".

**Rezultat:** Anonimna ocena nigde u odgovoru API-ja ne sadrži identitet ocenjivača, što proveravamo ručno u mrežnom tabu browsera.
**Napomena 1:** Ako je u sobi samo jedan cimer, anonimna ocena ga zapravo otkriva. Pokaži upozorenje u formi.
**Napomena 2:** Pogledi u Postgres-u po zadatku zaobilaze RLS. Napravi ih sa `security_invoker`/pažljivo, i testiraj kao drugi korisnik.
**Napomena 3:** Prag „vidi se tek od 3 ocene" ćemo kasnije lako dodati u pogled ako zatreba.

### 1.6 Prijava neprikladnog sadržaja
**Opis:** Svako može da prijavi komentar koji je uvreda, pretnja ili laž.
**Zadaci:**
- Dugme „Prijavi" uz svaki komentar i dijalog sa razlogom.
- Server akcija `reportRating` (upis u `reports`).
- Komentar sa 3 ili više prijava automatski se skriva do pregleda.

**Rezultat:** Prijava se upisuje u `reports`, a komentar posle 3 prijave nestaje sa profila.
**Napomena:** Ograniči prijave na jednu po korisniku i oceni, inače jedan korisnik može da „obori" tuđ komentar.

### 1.7 Prikaz ocena i grafikon
**Opis:** Profil prikazuje „pauk" dijagram ocena po kategorijama i listu komentara.
**Zadaci:**
- `components/RatingRadar.tsx` (Recharts `RadarChart`).
- Lista komentara sa datumom, bez čitanja `rater_id` kad je anonimno.
- Prikaz „Na osnovu N ocena".

**Rezultat:** Profil sa ocenama prikazuje dijagram i komentare, a prazan profil prikazuje poruku.
**Napomena:** Recharts crta samo u browseru. Označi komponentu sa `"use client"`.

### 1.8 Broj sobe i podsetnik za ažuriranje
**Opis:** Sobe se često menjaju, pa se podatak o sobi vidi sa datumom ažuriranja, a korisnik dobija podsetnik.
**Zadaci:**
- Prikaz „Soba 214 · ažurirano pre 2 meseca" na profilu.
- Baner u aplikaciji „Da li si još u sobi 214?" ako je `room_updated_at` starije od 90 dana.
- Dugmad „Da, isto je" (osvežava datum) i „Promeni".

**Rezultat:** Posle 90 dana korisnik vidi baner, a klik na „Da, isto je" osvežava datum.
**Napomena:** Datum računaj na serveru (`now()` u bazi), ne po satu korisnikovog telefona.

### 1.9 Brisanje naloga i saglasnost
**Opis:** Korisnik može potpuno da obriše nalog i podatke, a pre prve upotrebe prihvata pravila.
**Zadaci:**
- `app/settings/page.tsx` sa dugmetom „Obriši nalog" i potvrdom unosom reči `OBRIŠI`.
- Server akcija `deleteAccount` (briše auth korisnika; `ON DELETE CASCADE` briše profil i ocene koje je dao).
- `app/privacy/page.tsx` i `app/terms/page.tsx` (politika privatnosti i uslovi).
- Kvačica pristanka pri prvoj prijavi, sa upisom datuma u `profiles.consented_at`.

**Rezultat:** Posle brisanja korisnik ne postoji u Supabase Auth ni u tabelama, a ponovna prijava pravi novi prazan nalog.
**Napomena:** Brisanje auth korisnika traži `service_role` ključ, pa ide isključivo u server akciju. Pravne tekstove pregleda osoba koja poznaje Zakon o zaštiti podataka o ličnosti.

### 1.10 Minimalna admin stranica
**Opis:** Moderator pregleda prijave i briše ili vraća komentare.
**Zadaci:**
- Polje `is_admin` u `profiles`.
- `app/admin/page.tsx` (lista prijava, dugmad „Ukloni" i „Odbaci").
- Zaštita rute: samo `is_admin = true`, provera na serveru.

**Rezultat:** Admin vidi prijave i može da ukloni komentar, a običan korisnik na `/admin` dobija 404.
**Napomena:** `is_admin` ne sme moći da se menja kroz običan upit korisnika. RLS pravilo za `profiles` mora da isključi to polje.

---

# FAZA 2 — Proširenja i poliranje

### 2.1 Poeni
**Opis:** Korisnik skuplja poene za korisne radnje: tako ocene postaju zabavne.
**Zadaci:**
- Tabela `point_events` (user_id, razlog, poeni, created_at).
- Pravila: popunjen profil +20, ocena +10, ocena sa komentarom +15, potvrđena soba +5.
- Upis poena u bazi preko funkcije (ne iz browsera).
- Prikaz poena u zaglavlju.

**Rezultat:** Posle ocenjivanja korisnik vidi uvećan broj poena.
**Napomena:** Poeni se dodeljuju na serveru. Ako ih računa browser, svako ih može lažirati. Jedna radnja = jedan poen (spreči „farmu" ocena).

### 2.2 Bedževi i nivoi
**Opis:** Nagrade za dostignuća daju osećaj igre.
**Zadaci:**
- Tabela `badges` i `user_badges`.
- Bedževi: „Prvi utisak", „Domaćin" (profil 100%), „Pošten ocenjivač" (10 ocena), „Svež podatak".
- Nivoi po poenima (1–5).
- Animacija pri dobijanju bedža.

**Rezultat:** Posle 10 ocena korisnik dobija bedž i vidi ga na profilu.
**Napomena:** Bedž dodeljuj jednom (`UNIQUE(user_id, badge_id)`), da se ne dupliraju.

### 2.3 Grupe (soba / dom) i pozivnice
**Opis:** Studenti se pridružuju grupama (npr. svoj dom) i pozivaju prijatelje linkom.
**Zadaci:**
- Tabele `groups` i `group_members`.
- `app/g/[code]/page.tsx` (pridruživanje preko koda).
- Dugme „Podeli" (Web Share API) sa pozivnim linkom.
- Poeni za uspešno pozvanog prijatelja.

**Rezultat:** Korisnik podeli link, prijatelj ga otvori, prijavi se i ulazi u istu grupu.
**Napomena:** Kod grupe mora biti nasumičan i dugačak. Poeni za pozivnicu tek kad pozvani završi profil, ne samo kad klikne.

### 2.4 Rang lista (opciono učešće)
**Opis:** Lista najaktivnijih po domu, ali samo za one koji to žele.
**Zadaci:**
- Polje `show_in_leaderboard` (podrazumevano isključeno).
- `app/leaderboard/page.tsx` sa filterom po domu.
- Pogled sa top 20.

**Rezultat:** Samo korisnici sa uključenom opcijom vide se na listi.
**Napomena:** Rangiraj po aktivnosti (poeni), nikad po tome ko je „najbolje ocenjen", to može da vređa.

### 2.5 Obaveštenja mejlom
**Opis:** Mejl kad neko ostavi ocenu, i podsetnik za sobu.
**Zadaci:**
- `lib/email.ts` (Resend).
- Šabloni: „Dobio si novu ocenu" (bez otkrivanja ko je ocenio), „Da li si još u sobi?".
- Planirani posao (Vercel Cron) jednom dnevno.
- Opcija „Ne šalji mi mejlove" u podešavanjima.

**Rezultat:** Posle nove ocene stiže mejl, a odjava iz obaveštenja radi.
**Napomena:** Obaveštenje ne sme da otkrije identitet anonimnog ocenjivača, ni u naslovu ni u tekstu.

### 2.6 PWA (instalacija na telefon)
**Opis:** Aplikacija se instalira na početni ekran telefona.
**Zadaci:**
- `app/manifest.ts` sa imenom i ikonama.
- Ikone 192×192 i 512×512 u `public/icons/`.
- Provera u Lighthouse (PWA, pristupačnost).

**Rezultat:** Na telefonu se pojavljuje „Dodaj na početni ekran", a aplikacija se otvara bez trake browsera.
**Napomena:** Na iPhone-u instalacija ide ručno preko „Share → Add to Home Screen". Dodaj kratko uputstvo u aplikaciju.

### 2.7 Beta test, poliranje i objava
**Opis:** Pre javne objave proveravamo bezbednost i testiramo sa pravim studentima.
**Zadaci:**
- Test sa 10–20 studenata iz jednog doma, pa lista ispravki.
- Pregled `Security Advisor` u Supabase-u i ponovna provera svih RLS pravila.
- Provera brzine na telefonu (Lighthouse ≥ 90).
- Kupovina domena i povezivanje sa Vercel-om.
- Osnovna analitika (Plausible, bez kolačića).

**Rezultat:** Aplikacija je javno dostupna na sopstvenom domenu, bez poznatih bezbednosnih propusta.
**Napomena:** Pre objave probaj da „napadneš" sopstvenu aplikaciju: prijavi se kao drugi korisnik i pokušaj da pročitaš tuđe anonimne ocene.

---

# Definicija gotovog po fazama

| Faza | Gotovo je kad... |
|---|---|
| **Faza 0** | Prazna aplikacija je živa na Vercel-u, korisnik se prijavljuje mejl kodom, a baza ima RLS pravila. |
| **Faza 1** | Student napravi profil, nađe cimera, oceni ga anonimno ili javno, vidi ocene i grafikon, i može da obriše nalog. |
| **Faza 2** | Postoje poeni, bedževi i grupe, stižu mejlovi, aplikacija se instalira na telefon i prošla je beta test. |

---

# Mapa stranica i ruta

### Stranice
| Putanja | Šta je | Pristup |
|---|---|---|
| `/` | Početna / opis aplikacije | svi |
| `/login` | Prijava mejlom | svi |
| `/home` | Početni ekran (baner, poeni, prečice) | prijavljeni |
| `/profile/edit` | Moj profil | prijavljeni |
| `/search` | Pretraga studenata | prijavljeni |
| `/u/[id]` | Profil studenta | prijavljeni |
| `/u/[id]/rate` | Upitnik za ocenjivanje | prijavljeni |
| `/settings` | Podešavanja, brisanje naloga | prijavljeni |
| `/g/[code]` | Pridruživanje grupi | prijavljeni |
| `/leaderboard` | Rang lista | prijavljeni |
| `/admin` | Moderacija | samo admin |
| `/privacy`, `/terms` | Pravni tekstovi | svi |

### API rute i server akcije
| Ruta / akcija | Metoda | Svrha |
|---|---|---|
| `/auth/callback` | GET | Završetak prijave |
| `updateProfile` | akcija | Izmena profila i sobe |
| `confirmRoom` | akcija | „Da, isto je", osvežava datum |
| `submitRating` | akcija | Slanje ocene (anonimna/javna) |
| `reportRating` | akcija | Prijava komentara |
| `deleteAccount` | akcija | Brisanje naloga |
| `joinGroup` | akcija | Pridruživanje grupi |
| `/api/cron/reminders` | GET | Dnevni mejl podsetnici |
| `/api/admin/moderate` | POST | Uklanjanje/odbacivanje prijava (admin) |

---

# Dizajn sistem

**Utisak:** prijateljski, mladalački, ali ozbiljan kad su u pitanju podaci. Malo igre, bez preterivanja.

### Boje
| Uloga | Boja |
|---|---|
| Primarna (dugmad, linkovi) | `#4F46E5` (indigo) |
| Akcent (zvezdice, poeni) | `#F59E0B` (jantar) |
| Uspeh | `#16A34A` |
| Greška / prijava | `#DC2626` |
| Pozadina | `#FAFAF9` |
| Kartice | `#FFFFFF` |
| Tekst | `#1C1917`, sekundarni `#78716C` |
| Okviri | `#E7E5E4` |

### Tipografija
- Naslovi: **Sora** (600/700), tekst i dugmad: **Inter** (400/500/600).
- Skala: 14 / 16 / 20 / 28 / 36 px; razmak između redova 1.5 za tekst.

### Senke i oblici
- Kartica: `0 1px 3px rgba(0,0,0,.08)`; podignuta kartica: `0 8px 24px rgba(79,70,229,.12)`.
- Zaobljenje: 12 px (kartice), 999 px (bedževi, dugmad za izbor).

### Animacije
- Zvezdica: kratki „pop" (scale 1 → 1.2 → 1, 150 ms) pri izboru.
- Poeni: brojač „odbrojava" do nove vrednosti (500 ms).
- Bedž: pojavljuje se uz malo konfeta (1 s), samo jednom.
- Prelazi stranica: fade 150 ms. Poštuj `prefers-reduced-motion` (isključi animacije).

### Pristupačnost
- Kontrast teksta najmanje 4.5:1; dugmad najmanje 44 px visine (prsti na telefonu).

---

# Česte greške i rešenja

| Problem | Rešenje |
|---|---|
| Tabela je napravljena ali svako može da čita sve | Uključi RLS (`ENABLE ROW LEVEL SECURITY`) i dodaj pravila za svaku tabelu. |
| Anonimna ocena otkriva ocenjivača | Čitaj ocene samo preko pogleda bez `rater_id`; proveri mrežni tab kao drugi korisnik. |
| Prijava radi lokalno, a na Vercel-u ne | Dodaj Vercel adresu u Supabase `URL Configuration` i promenljive u Vercel podešavanja. |
| Mejl sa kodom ne stiže ili stiže retko | Podesi Resend SMTP u Supabase; proveri spam folder i ograničenje mejlova. |
| `service_role` ključ procurio u browser | Koristi ga samo u server kodu; nikad sa prefiksom `NEXT_PUBLIC_`. |
| Greška „hydration mismatch" | Komponente sa datumima i Recharts označi `"use client"` i prikaži ih tek posle učitavanja. |
| Poeni se lažiraju | Dodeljuj ih samo na serveru ili u bazi, uz `UNIQUE` ograničenja. |
| Jedan korisnik pravi mnogo naloga | Turnstile, ograničenje broja zahteva i (kasnije) provera studentskog mejl domena. |
| Skriveni komentari ostaju vidljivi | Filtriraj skrivene komentare u pogledu, ne u kodu stranice. |
| Promenljive okruženja se ne učitavaju | Restartuj `npm run dev` posle izmene `.env.local`. |
| Migracije se „izgube" | Svaku izmenu baze čuvaj kao fajl u `supabase/migrations/` i commit-uj. |

---

# Napomene o zavisnostima

| Korak | Zavisi od |
|---|---|
| 0.2 | 0.1 |
| 0.3 | 0.1 |
| 0.4 | 0.1, 0.2 |
| 0.5 | 0.2 |
| 0.6 | 0.4, 0.5 |
| 0.7 | 0.6 |
| 1.1 | 0.3, 0.5, 0.6 |
| 1.2 | 1.1 |
| 1.3 | 1.2 |
| 1.4 | 1.3, 0.7 |
| 1.5 | 1.4 |
| 1.6 | 1.5 |
| 1.7 | 1.5, 0.3 |
| 1.8 | 1.1 |
| 1.9 | 1.1, 1.4 |
| 1.10 | 1.6 |
| 2.1 | 1.4, 1.1 |
| 2.2 | 2.1 |
| 2.3 | 2.1, 1.1 |
| 2.4 | 2.1, 2.3 |
| 2.5 | 1.5, 1.8, 0.6 |
| 2.6 | 1.7 |
| 2.7 | sve prethodno |

**Preporučeni redosled kad ti nešto zapne:** 0.5 (baza) i 1.5 (anonimnost) su dva najbitnija koraka za bezbednost. Ne žuri kroz njih.
