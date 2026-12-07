-- Korak 1.8: podsetnik za sobu. Datum uvek postavlja baza (now()), nikad browser.

-- 1) Korisnik više ne sme ni da pokuša da upiše room_updated_at.
revoke update on public.profiles from authenticated;
grant update (display_name, fakultet, dorm_id, room_number, bio)
  on public.profiles to authenticated;

-- 2) Okidač: datum se osvežava kad se promeni soba/dom, ili kad ga zatraži
--    confirm_room() preko privremene oznake (važi samo u toj jednoj transakciji).
create or replace function public.set_room_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.room_number is distinct from old.room_number
     or new.dorm_id is distinct from old.dorm_id
     or current_setting('app.confirm_room', true) = '1' then
    new.room_updated_at := now();
  else
    new.room_updated_at := old.room_updated_at;
  end if;
  return new;
end;
$$;

-- 3) „Da, isto je": osvežava datum samo na SOPSTVENOM profilu (RLS ostaje na snazi).
create or replace function public.confirm_room()
returns void
language plpgsql
set search_path = ''
as $$
begin
  perform set_config('app.confirm_room', '1', true);
  -- Dodirujemo kolonu koju korisnik sme da menja (bio = bio); datum postavlja okidač.
  update public.profiles
    set bio = bio
    where id = (select auth.uid());
  perform set_config('app.confirm_room', '', true);
end;
$$;

-- 4) Da li je podatak o sobi stariji od 90 dana? Računa baza.
create or replace function public.room_is_stale()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (select p.room_number is not null
            and (p.room_updated_at is null
                 or p.room_updated_at < now() - interval '90 days')
     from public.profiles p
     where p.id = (select auth.uid())),
    false);
$$;

revoke all on function public.confirm_room(), public.room_is_stale() from public, anon;
grant execute on function public.confirm_room(), public.room_is_stale() to authenticated;
