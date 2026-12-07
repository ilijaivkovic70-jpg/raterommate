-- Korak 2.4: rang lista (opciono učešće). Podrazumevano isključeno; korisnik
-- sam bira da li se vidi. Rangira se SAMO po poenima (aktivnost), nikad po
-- tome ko je najbolje ocenjen — to bi vređalo.

alter table public.profiles add column show_in_leaderboard boolean not null default false;
grant update (show_in_leaderboard) on public.profiles to authenticated;

-- Profili su već javno čitljivi za prijavljene (profiles_select, 001_init.sql),
-- pa je security_invoker=true dovoljno; pogled samo filtrira i daje samo
-- kolone potrebne za listu (ne bio, ne fakultet, ne soba).
create view public.leaderboard_public
with (security_invoker = true) as
select p.id, p.display_name, p.dorm_id, p.points
from public.profiles p
where p.show_in_leaderboard and p.display_name is not null
order by p.points desc;

revoke all on public.leaderboard_public from public, anon;
grant select on public.leaderboard_public to authenticated;
