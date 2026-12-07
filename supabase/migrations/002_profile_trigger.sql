-- Korak 0.6: pri prvoj prijavi automatski pravi red u profiles.
-- Mejl se NE kopira u profiles.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

-- Funkciju sme da pokrene samo baza (trigger), ne korisnici preko API-ja.
revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
