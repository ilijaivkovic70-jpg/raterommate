-- Domovi Studentskog centra "Beograd" (izvor: sc.rs/domovi, proveren sa planplus.rs i n1info.rs).
-- Zamenjuje probni spisak iz 003 (Cvetkova pijaca nije potvrđen, Patrijarh Pavle je dom za srednjoškolce).

delete from public.dorms
where grad = 'Beograd'
  and naziv in (
    'Studentski grad (Novi Beograd)',
    'Studentski dom Karaburma',
    'Studentski dom Cvetkova pijaca',
    'Studentski dom Patrijarh Pavle'
  );

insert into public.dorms (naziv, grad) values
  ('Studentski grad', 'Beograd'),
  ('Karaburma', 'Beograd'),
  ('Kralj Aleksandar I', 'Beograd'),
  ('4. april', 'Beograd'),
  ('Košutnjak', 'Beograd'),
  ('Patris Lumumba', 'Beograd'),
  ('Mika Mitrović', 'Beograd'),
  ('Slobodan Penezić', 'Beograd'),
  ('Rifat Burdžević', 'Beograd'),
  ('Vera Blagojević', 'Beograd'),
  ('Žarko Marinović', 'Beograd')
on conflict do nothing;
