-- Korak 1.9: saglasnost pri prvoj prijavi i brisanje naloga.

alter table public.profiles
  add column consented_at timestamptz;

-- Korisnik ne sme direktno da upiše consented_at (lažno "prihvatio sam").
-- Datum postavlja baza, preko accept_terms().
revoke update on public.profiles from authenticated;
grant update (display_name, fakultet, dorm_id, room_number, bio)
  on public.profiles to authenticated;

create or replace function public.accept_terms()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profiles
    set consented_at = now()
    where id = (select auth.uid());
$$;

revoke all on function public.accept_terms() from public, anon;
grant execute on function public.accept_terms() to authenticated;

-- Napomena o brisanju naloga: `profiles`, `ratings` i `reports` imaju
-- `on delete cascade` na `auth.users` (001_init.sql), pa brisanje auth
-- korisnika (service_role, u server akciji) automatski briše sve njegove
-- podatke. Ovde nije potrebna dodatna SQL funkcija.
