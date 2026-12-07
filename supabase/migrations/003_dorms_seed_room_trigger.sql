-- Korak 1.1: domovi (seed) i automatsko postavljanje room_updated_at.
-- NAPOMENA: spisak domova proveri i dopuni pravim podacima pre objave.

alter table public.dorms add constraint dorms_naziv_grad_key unique (naziv, grad);

insert into public.dorms (naziv, grad) values
  ('Studentski grad (Novi Beograd)', 'Beograd'),
  ('Studentski dom Karaburma', 'Beograd'),
  ('Studentski dom Cvetkova pijaca', 'Beograd'),
  ('Studentski dom Patrijarh Pavle', 'Beograd'),
  ('Studentski kampus', 'Novi Sad'),
  ('Studentski dom Slobodan Bajić Paja', 'Novi Sad'),
  ('Studentski dom Veljko Vlahović', 'Novi Sad'),
  ('Studentski dom Medicinar', 'Niš'),
  ('Studentski dom Niš', 'Niš')
on conflict do nothing;

-- Vreme poslednje izmene sobe postavlja baza (now()), nikad klijent.
-- Menja se samo kad se promeni broj sobe ili dom.
create or replace function public.set_room_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.room_number is distinct from old.room_number
     or new.dorm_id is distinct from old.dorm_id then
    new.room_updated_at := now();
  else
    new.room_updated_at := old.room_updated_at;
  end if;
  return new;
end;
$$;

revoke all on function public.set_room_updated_at() from public, anon, authenticated;

create trigger profiles_set_room_updated_at
  before update on public.profiles
  for each row execute function public.set_room_updated_at();
