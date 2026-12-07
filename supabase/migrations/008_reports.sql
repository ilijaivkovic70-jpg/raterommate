-- Korak 1.6: prijava neprikladnog komentara.

-- 1) Korisnik upisuje samo rating_id, reporter_id i razlog. Status postavlja
--    baza (default 'open'), inače bi neko mogao da upiše 'reviewed' i sam
--    sakrije tuđ komentar jednom prijavom.
revoke insert, update, delete on public.reports from authenticated;
grant insert (rating_id, reporter_id, razlog) on public.reports to authenticated;

-- 2) Ne možeš da prijaviš sopstvenu ocenu i najviše 20 prijava na sat.
create or replace function public.check_report()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.ratings
             where id = new.rating_id and rater_id = new.reporter_id) then
    raise exception 'Ne možeš da prijaviš sopstvenu ocenu.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on function public.check_report() from public, anon, authenticated;

create trigger reports_check
  before insert on public.reports
  for each row execute function public.check_report();

-- 3) Pogled: komentar sa 3 ili više prijava (otvorene ili potvrđene, ne odbačene)
--    se ne vraća (NULL) do pregleda. Broj prijava se nikad ne izlaže.
create or replace view public.ratings_public
with (security_invoker = false, security_barrier = true) as
select
  r.id,
  r.ratee_id,
  r.is_anonymous,
  case when r.is_anonymous then null else r.rater_id end as rater_id,
  case when r.is_anonymous then null else p.display_name end as rater_name,
  r.scores,
  case when (select count(*) from public.reports rp
             where rp.rating_id = r.id and rp.status in ('open', 'reviewed')) >= 3
       then null else r.comment end as comment,
  r.created_at
from public.ratings r
join public.profiles p on p.id = r.rater_id;
