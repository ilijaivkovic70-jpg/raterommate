-- Korak 2.1: poeni. Dodeljuju se isključivo u bazi (okidači), nikad iz browsera,
-- da ih korisnik ne bi mogao da lažira.

create table public.point_events (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  razlog     text not null check (
    razlog in ('profil_popunjen', 'ocena', 'ocena_sa_komentarom', 'potvrdjena_soba')
  ),
  poeni      integer not null check (poeni > 0),
  created_at timestamptz not null default now()
);

create index point_events_user_id_idx on public.point_events (user_id);

alter table public.point_events enable row level security;
revoke all on public.point_events from anon;
-- Korisnik samo čita svoju istoriju poena; upis ide isključivo kroz award_points
-- (security definer), nikad direktno.
revoke insert, update, delete on public.point_events from authenticated;
create policy point_events_select_own on public.point_events
  for select to authenticated using (user_id = (select auth.uid()));

-- Upisuje jedan point_event i uvećava profiles.points. Pozivaju ga samo
-- okidači ispod, nikad server akcija direktno iz forme.
create or replace function public.award_points(p_user_id uuid, p_razlog text, p_poeni integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.point_events (user_id, razlog, poeni) values (p_user_id, p_razlog, p_poeni);
  update public.profiles set points = points + p_poeni where id = p_user_id;
end;
$$;

-- Popunjen profil (ime, fakultet, dom, soba) donosi +20, tačno jednom po korisniku.
create or replace function public.award_profile_completion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.display_name is not null and new.fakultet is not null
     and new.dorm_id is not null and new.room_number is not null
     and not exists (
       select 1 from public.point_events
       where user_id = new.id and razlog = 'profil_popunjen'
     )
  then
    perform public.award_points(new.id, 'profil_popunjen', 20);
  end if;
  return new;
end;
$$;

create trigger profiles_award_completion
  after insert or update on public.profiles
  for each row execute function public.award_profile_completion();

-- Ocena +10, ili +15 ako ima komentar. Samo pri prvom slanju (insert); kasnija
-- izmena ocene (update) ne donosi nove poene, da se jedna ocena ne farmi.
create or replace function public.award_rating_points()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.comment is not null and length(trim(new.comment)) > 0 then
    perform public.award_points(new.rater_id, 'ocena_sa_komentarom', 15);
  else
    perform public.award_points(new.rater_id, 'ocena', 10);
  end if;
  return new;
end;
$$;

create trigger ratings_award_points
  after insert on public.ratings
  for each row execute function public.award_rating_points();

-- Potvrda sobe +5, ali samo kad je podatak zaista bio zastareo (room_is_stale,
-- 009_room_reminder.sql) — tako se dugme "Da, isto je" ne može farmi-ti.
create or replace function public.confirm_room()
returns void
language plpgsql
set search_path = ''
as $$
begin
  if public.room_is_stale() then
    perform public.award_points((select auth.uid()), 'potvrdjena_soba', 5);
  end if;
  perform set_config('app.confirm_room', '1', true);
  update public.profiles set bio = bio where id = (select auth.uid());
  perform set_config('app.confirm_room', '', true);
end;
$$;

revoke all on function
  public.award_points(uuid, text, integer),
  public.award_profile_completion(),
  public.award_rating_points()
from public, anon, authenticated;
