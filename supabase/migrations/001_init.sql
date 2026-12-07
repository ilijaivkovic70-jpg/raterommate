-- Korak 0.5: tabele i pravila pristupa (RLS)
-- Pogled ratings_public (anonimne ocene) dolazi u koraku 1.5.

-- ---------- Tabele ----------

create table public.dorms (
  id    bigint generated always as identity primary key,
  naziv text not null check (char_length(naziv) between 2 and 100),
  grad  text not null check (char_length(grad) between 2 and 100)
);

-- id = auth korisnik; red pravi trigger pri prvoj prijavi (korak 0.6).
-- Mejl se NE čuva ovde.
create table public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  display_name    text check (char_length(display_name) between 2 and 50),
  fakultet        text check (char_length(fakultet) <= 100),
  dorm_id         bigint references public.dorms (id) on delete set null,
  room_number     text check (char_length(room_number) <= 10),
  room_updated_at timestamptz,
  bio             text check (char_length(bio) <= 300),
  points          integer not null default 0 check (points >= 0),
  created_at      timestamptz not null default now()
);

create table public.ratings (
  id           bigint generated always as identity primary key,
  rater_id     uuid not null references public.profiles (id) on delete cascade,
  ratee_id     uuid not null references public.profiles (id) on delete cascade,
  is_anonymous boolean not null default true,
  scores       jsonb not null check (jsonb_typeof(scores) = 'object'),
  comment      text check (char_length(comment) <= 500),
  created_at   timestamptz not null default now(),
  unique (rater_id, ratee_id),
  check (rater_id <> ratee_id)
);

create table public.reports (
  id          bigint generated always as identity primary key,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  rating_id   bigint not null references public.ratings (id) on delete cascade,
  razlog      text not null check (char_length(razlog) between 3 and 300),
  status      text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  unique (reporter_id, rating_id)
);

create index ratings_ratee_id_idx on public.ratings (ratee_id);
create index profiles_dorm_id_idx on public.profiles (dorm_id);
create index reports_rating_id_idx on public.reports (rating_id);

-- ---------- RLS: uključen na svim tabelama ----------

alter table public.dorms    enable row level security;
alter table public.profiles enable row level security;
alter table public.ratings  enable row level security;
alter table public.reports  enable row level security;

-- Neprijavljeni (anon) ne smeju ništa.
revoke all on public.dorms, public.profiles, public.ratings, public.reports from anon;

-- Prijavljeni ne smeju da menjaju poene (samo server/baza) niti id/created_at.
revoke update on public.profiles from authenticated;
grant update (display_name, fakultet, dorm_id, room_number, room_updated_at, bio)
  on public.profiles to authenticated;

-- ---------- Pravila ----------

-- dorms: čitaju prijavljeni; niko ne piše iz aplikacije
create policy dorms_select on public.dorms
  for select to authenticated using (true);

-- profiles: čitaju svi prijavljeni, menja samo vlasnik (insert radi trigger)
create policy profiles_select on public.profiles
  for select to authenticated using (true);
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ratings: čitaš samo svoje date ocene; tuđe tek kroz pogled (korak 1.5)
create policy ratings_select_own on public.ratings
  for select to authenticated using (rater_id = (select auth.uid()));
create policy ratings_insert_own on public.ratings
  for insert to authenticated with check (rater_id = (select auth.uid()));
create policy ratings_delete_own on public.ratings
  for delete to authenticated using (rater_id = (select auth.uid()));

-- reports: prijavljuješ i vidiš samo svoje prijave
create policy reports_select_own on public.reports
  for select to authenticated using (reporter_id = (select auth.uid()));
create policy reports_insert_own on public.reports
  for insert to authenticated with check (reporter_id = (select auth.uid()));
