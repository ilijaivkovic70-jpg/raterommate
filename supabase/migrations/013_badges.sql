-- Korak 2.2: bedževi. Nivoi se računaju iz profiles.points u kodu (lib/levels.ts),
-- nema potrebe za posebnom tabelom/kolonom.

create table public.badges (
  id    bigint generated always as identity primary key,
  code  text not null unique,
  naziv text not null,
  opis  text not null
);

insert into public.badges (code, naziv, opis) values
  ('prvi_utisak', 'Prvi utisak', 'Ostavio/la si svoju prvu ocenu.'),
  ('domacin', 'Domaćin', 'Popunio/la si ceo profil.'),
  ('posten_ocenjivac', 'Pošten ocenjivač', 'Ostavio/la si 10 ocena.'),
  ('svez_podatak', 'Svež podatak', 'Potvrdio/la si da je podatak o sobi tačan.');

create table public.user_badges (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  badge_id   bigint not null references public.badges (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, badge_id)
);

create index user_badges_user_id_idx on public.user_badges (user_id);

alter table public.badges      enable row level security;
alter table public.user_badges enable row level security;

revoke all on public.badges, public.user_badges from anon;
revoke insert, update, delete on public.user_badges from authenticated;

-- Bedževi su javni (vide se na profilu), kao i same ocene.
create policy badges_select on public.badges
  for select to authenticated using (true);
create policy user_badges_select on public.user_badges
  for select to authenticated using (true);

-- Dodeljuje bedž tačno jednom; svaki sledeći pokušaj se tiho ignoriše (UNIQUE).
create or replace function public.award_badge(p_user_id uuid, p_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_badges (user_id, badge_id)
  select p_user_id, id from public.badges where code = p_code
  on conflict (user_id, badge_id) do nothing;
end;
$$;

-- "Domaćin": profil popunjen 100% (isti uslov kao poeni za profil, 012_points.sql).
create or replace function public.award_profile_badges()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.display_name is not null and new.fakultet is not null
     and new.dorm_id is not null and new.room_number is not null
  then
    perform public.award_badge(new.id, 'domacin');
  end if;
  return new;
end;
$$;

create trigger profiles_award_badges
  after insert or update on public.profiles
  for each row execute function public.award_profile_badges();

-- "Prvi utisak" (1. data ocena) i "Pošten ocenjivač" (10. data ocena).
create or replace function public.award_rating_badges()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  select count(*) into v_count from public.ratings where rater_id = new.rater_id;
  if v_count = 1 then
    perform public.award_badge(new.rater_id, 'prvi_utisak');
  elsif v_count = 10 then
    perform public.award_badge(new.rater_id, 'posten_ocenjivac');
  end if;
  return new;
end;
$$;

create trigger ratings_award_badges
  after insert on public.ratings
  for each row execute function public.award_rating_badges();

-- "Svež podatak": potvrda sobe kad je zaista bila zastarela (isti uslov kao
-- poeni za sobu, 012_points.sql) — dopuna postojeće confirm_room() funkcije.
create or replace function public.confirm_room()
returns void
language plpgsql
set search_path = ''
as $$
begin
  if public.room_is_stale() then
    perform public.award_points((select auth.uid()), 'potvrdjena_soba', 5);
    perform public.award_badge((select auth.uid()), 'svez_podatak');
  end if;
  perform set_config('app.confirm_room', '1', true);
  update public.profiles set bio = bio where id = (select auth.uid());
  perform set_config('app.confirm_room', '', true);
end;
$$;

revoke all on function
  public.award_badge(uuid, text),
  public.award_profile_badges(),
  public.award_rating_badges()
from public, anon, authenticated;
