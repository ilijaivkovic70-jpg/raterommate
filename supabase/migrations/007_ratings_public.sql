-- Korak 1.5: anonimno ili javno ocenjivanje.
--
-- Pogled ratings_public je JEDINI način da se čitaju tuđe ocene.
-- Radi sa pravima vlasnika (security_invoker = false) NAMERNO: RLS na `ratings`
-- dozvoljava da vidiš samo svoje ocene, a ovde treba da se vide i tuđe.
-- Zato pogled sam krije identitet: kod anonimne ocene su rater_id i rater_name
-- uvek NULL. Nikad ne dodavati kolonu koja otkriva ocenjivača (npr. created_at
-- precizniji od datuma ili bilo šta iz auth.users).
-- security_barrier sprečava da korisnički filter "provuče" sirove podatke.

create view public.ratings_public
with (security_invoker = false, security_barrier = true) as
select
  r.id,
  r.ratee_id,
  r.is_anonymous,
  case when r.is_anonymous then null else r.rater_id end as rater_id,
  case when r.is_anonymous then null else p.display_name end as rater_name,
  r.scores,
  r.comment,
  r.created_at
from public.ratings r
join public.profiles p on p.id = r.rater_id;

revoke all on public.ratings_public from public, anon, authenticated;
grant select on public.ratings_public to authenticated;

-- Ocenjivač sme da promeni i prekidač anonimno/javno na svojoj oceni.
grant update (is_anonymous) on public.ratings to authenticated;
