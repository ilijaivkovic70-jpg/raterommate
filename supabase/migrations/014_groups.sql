-- Korak 2.3: grupe i pozivnice. Kod grupe generiše baza (nasumičan, dugačak),
-- a ulazak/izlazak iz grupe ide isključivo preko funkcija ispod (RLS ne dozvoljava
-- direktan upis u ove tabele).

create table public.groups (
  id         bigint generated always as identity primary key,
  code       text not null unique,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.group_members (
  id            bigint generated always as identity primary key,
  group_id      bigint not null references public.groups (id) on delete cascade,
  user_id       uuid not null references public.profiles (id) on delete cascade,
  bonus_awarded boolean not null default false,
  created_at    timestamptz not null default now(),
  unique (group_id, user_id)
);

create index groups_created_by_idx on public.groups (created_by);
create index group_members_user_id_idx on public.group_members (user_id);

alter table public.groups        enable row level security;
alter table public.group_members enable row level security;

revoke all on public.groups, public.group_members from anon;

-- Čitaš grupe koje si napravio/la, i članstva gde si ili ti sam/a ili tvorac grupe.
create policy groups_select_own on public.groups
  for select to authenticated using (created_by = (select auth.uid()));

create policy group_members_select_own on public.group_members
  for select to authenticated using (
    user_id = (select auth.uid())
    or group_id in (select id from public.groups where created_by = (select auth.uid()))
  );

-- Pravi novu grupu i vraća njen kod (64 heksadecimalna znaka — nemoguće pogoditi).
create or replace function public.create_group()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
begin
  v_code := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into public.groups (code, created_by) values (v_code, (select auth.uid()));
  return v_code;
end;
$$;

revoke all on function public.create_group() from public, anon;
grant execute on function public.create_group() to authenticated;

-- Pridruživanje preko koda. Tvorac ne mora (i ne treba) da se pridružuje sebi.
create or replace function public.join_group(p_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group_id   bigint;
  v_created_by uuid;
begin
  select id, created_by into v_group_id, v_created_by
    from public.groups where code = p_code;

  if v_group_id is null then
    raise exception 'Nepostojeći kod grupe.' using errcode = 'P0001';
  end if;
  if v_created_by = (select auth.uid()) then
    return;
  end if;

  insert into public.group_members (group_id, user_id)
  values (v_group_id, (select auth.uid()))
  on conflict (group_id, user_id) do nothing;
end;
$$;

revoke all on function public.join_group(text) from public, anon;
grant execute on function public.join_group(text) to authenticated;

-- Dopuna razloga dodele poena (012_points.sql): poen za uspešno pozvanog prijatelja.
alter table public.point_events drop constraint point_events_razlog_check;
alter table public.point_events add constraint point_events_razlog_check
  check (razlog in (
    'profil_popunjen', 'ocena', 'ocena_sa_komentarom', 'potvrdjena_soba', 'pozvan_prijatelj'
  ));

-- Dopuna okidača za popunjen profil (012_points.sql): tvorac grupe dobija +20
-- kad pozvani ZAVRŠI profil (ne samo kad klikne na link) — tačno jednom po pozvanom.
create or replace function public.award_profile_completion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member record;
begin
  if new.display_name is not null and new.fakultet is not null
     and new.dorm_id is not null and new.room_number is not null
  then
    if not exists (
      select 1 from public.point_events
      where user_id = new.id and razlog = 'profil_popunjen'
    ) then
      perform public.award_points(new.id, 'profil_popunjen', 20);
    end if;

    for v_member in
      select gm.id, g.created_by
      from public.group_members gm
      join public.groups g on g.id = gm.group_id
      where gm.user_id = new.id and gm.bonus_awarded = false
    loop
      perform public.award_points(v_member.created_by, 'pozvan_prijatelj', 20);
      update public.group_members set bonus_awarded = true where id = v_member.id;
    end loop;
  end if;
  return new;
end;
$$;

revoke all on function public.award_profile_completion() from public, anon, authenticated;
