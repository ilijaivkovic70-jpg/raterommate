-- Korak 1.3: pogled profile_stats (broj ocena i proseci po kategoriji).
--
-- Pogled radi sa pravima vlasnika (security_invoker = false) NAMERNO: obične
-- korisnike RLS na `ratings` sprečava da čitaju tuđe ocene, a ovde treba da se
-- izračuna prosek preko svih ocena. Zato pogled vraća SAMO zbirne brojeve,
-- nikad rater_id, komentar ili pojedinačnu ocenu.
-- Ključevi u scores: cistoca, higijena, komunikacija, tisina, postovanje, gosti.

create view public.profile_stats
with (security_invoker = false) as
select
  r.ratee_id,
  count(*)::int as rating_count,
  round(avg((r.scores ->> 'cistoca')::numeric), 2)      as avg_cistoca,
  round(avg((r.scores ->> 'higijena')::numeric), 2)     as avg_higijena,
  round(avg((r.scores ->> 'komunikacija')::numeric), 2) as avg_komunikacija,
  round(avg((r.scores ->> 'tisina')::numeric), 2)       as avg_tisina,
  round(avg((r.scores ->> 'postovanje')::numeric), 2)   as avg_postovanje,
  round(avg((r.scores ->> 'gosti')::numeric), 2)        as avg_gosti,
  round(avg((
    select avg(e.value::numeric)
    from jsonb_each_text(r.scores) e
    where e.key in ('cistoca','higijena','komunikacija','tisina','postovanje','gosti')
      and e.value ~ '^[1-5]$'
  )), 2) as avg_overall
from public.ratings r
group by r.ratee_id;

revoke all on public.profile_stats from public, anon, authenticated;
grant select on public.profile_stats to authenticated;
