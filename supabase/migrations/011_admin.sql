-- Korak 1.10: minimalna admin stranica za moderaciju prijava.

alter table public.profiles add column is_admin boolean not null default false;
-- is_admin NIJE u listi kolona koje korisnik sme da menja (001_init.sql
-- ograničava update na display_name/fakultet/dorm_id/room_number/room_updated_at/bio),
-- pa se ne može izmeniti kroz običan upit korisnika.

-- Admin "uklanja" komentar bez brisanja cele ocene, da bi ostale kategorije
-- (zvezdice) i dalje ulazile u prosek na profilu.
alter table public.ratings add column hidden_by_admin boolean not null default false;

-- Dopuna pogleda iz 007_ratings_public.sql / 008_reports.sql: sakrij komentar
-- i kad ga je admin ručno uklonio.
create or replace view public.ratings_public
with (security_invoker = false, security_barrier = true) as
select
  r.id,
  r.ratee_id,
  r.is_anonymous,
  case when r.is_anonymous then null else r.rater_id end as rater_id,
  case when r.is_anonymous then null else p.display_name end as rater_name,
  r.scores,
  case when r.hidden_by_admin
         or (select count(*) from public.reports rp
             where rp.rating_id = r.id and rp.status in ('open', 'reviewed')) >= 3
       then null else r.comment end as comment,
  r.created_at
from public.ratings r
join public.profiles p on p.id = r.rater_id;

-- Admin čita sve prijave (ne samo svoje) da bi mogao da ih pregleda.
create policy reports_select_admin on public.reports
  for select to authenticated
  using (exists (
    select 1 from public.profiles where id = (select auth.uid()) and is_admin
  ));

-- Admin sme da promeni samo status prijave ("Ukloni" -> reviewed, "Odbaci" -> dismissed).
revoke update on public.reports from authenticated;
grant update (status) on public.reports to authenticated;
create policy reports_update_admin on public.reports
  for update to authenticated
  using (exists (
    select 1 from public.profiles where id = (select auth.uid()) and is_admin
  ))
  with check (exists (
    select 1 from public.profiles where id = (select auth.uid()) and is_admin
  ));

-- Admin čita ocene (da bi vide tekst prijavljenog komentara, i kad je
-- već sakriven) i sme da promeni samo hidden_by_admin.
create policy ratings_select_admin on public.ratings
  for select to authenticated
  using (exists (
    select 1 from public.profiles where id = (select auth.uid()) and is_admin
  ));

revoke update on public.ratings from authenticated;
grant update (hidden_by_admin) on public.ratings to authenticated;
create policy ratings_update_admin on public.ratings
  for update to authenticated
  using (exists (
    select 1 from public.profiles where id = (select auth.uid()) and is_admin
  ))
  with check (exists (
    select 1 from public.profiles where id = (select auth.uid()) and is_admin
  ));
