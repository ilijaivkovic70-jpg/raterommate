-- Korak 1.4: tvrda pravila za ocene u bazi (važe i ako neko zaobiđe aplikaciju).

-- 1) scores mora imati tačno 6 poznatih kategorija, svaka ceo broj 1-5.
create or replace function public.valid_scores(s jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(s) = 'object'
    and (select count(*) from jsonb_object_keys(s)) = 6
    and s ?& array['cistoca','higijena','komunikacija','tisina','postovanje','gosti']
    and not exists (
      select 1 from jsonb_each(s) e
      where jsonb_typeof(e.value) <> 'number'
         or (e.value #>> '{}') !~ '^[1-5]$'
    );
$$;

alter table public.ratings
  add constraint ratings_scores_valid check (public.valid_scores(scores));

-- 2) Najviše 10 novih ocena na sat po korisniku (tvrdo ograničenje u bazi).
create or replace function public.limit_ratings_per_hour()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.ratings
      where rater_id = new.rater_id
        and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Previše ocena u kratkom roku.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on function public.limit_ratings_per_hour() from public, anon, authenticated;

create trigger ratings_limit_per_hour
  before insert on public.ratings
  for each row execute function public.limit_ratings_per_hour();

-- 3) Izmena sopstvene ocene: samo scores i comment (ne rater_id, ratee_id, datum).
revoke update on public.ratings from authenticated;
grant update (scores, comment) on public.ratings to authenticated;

create policy ratings_update_own on public.ratings
  for update to authenticated
  using (rater_id = (select auth.uid()))
  with check (rater_id = (select auth.uid()));

-- 4) Prijavljeni ne treba da imaju TRUNCATE/REFERENCES/TRIGGER na tabelama aplikacije
--    (TRUNCATE zaobilazi RLS).
revoke truncate, references, trigger
  on public.dorms, public.profiles, public.ratings, public.reports
  from authenticated;
