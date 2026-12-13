-- Testy zasad dostępu (RLS). Uruchomienie: npx supabase test db
-- Wszystko dzieje się w transakcji, która na końcu jest wycofywana.

begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

-- Osoby i wydarzenia do testów
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'anna@test.pl'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'bartek@test.pl'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'celina@test.pl'),
  ('aaaaaaaa-0000-0000-0000-0000000000a1', 'org1@test.pl'),
  ('aaaaaaaa-0000-0000-0000-0000000000a2', 'org2@test.pl');

-- E1: organizator 1, 2 miejsca. E2: organizator 2, 1 miejsce.
insert into public.events (id, tytul, data, limit_miejsc, organizer_id) values
  ('eeeeeeee-0000-0000-0000-000000000001', 'Wydarzenie 1', now() + interval '7 days', 2,
   'aaaaaaaa-0000-0000-0000-0000000000a1'),
  ('eeeeeeee-0000-0000-0000-000000000002', 'Wydarzenie 2', now() + interval '8 days', 1,
   'aaaaaaaa-0000-0000-0000-0000000000a2');

-- ---------------------------------------------------------------- gość
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select is((select count(*)::int from public.events where tytul like 'Wydarzenie %'), 2,
  'gość widzi opisy wydarzeń');
select throws_ok($$ select organizer_id from public.events $$, '42501', null,
  'gość nie widzi, kto jest organizatorem');
select throws_ok($$ select * from public.registrations $$, '42501', null,
  'gość nie widzi żadnych zapisów');
select throws_ok(
  $$ insert into public.registrations (event_id, imie) values ('eeeeeeee-0000-0000-0000-000000000001', 'Gość') $$,
  '42501', null, 'gość nie może się zapisać');
select is(public.wolne_miejsca('eeeeeeee-0000-0000-0000-000000000001'), 2,
  'gość widzi liczbę wolnych miejsc');
reset role;

-- ---------------------------------------------------------------- uczestnik Anna
set local role authenticated;
select set_config('request.jwt.claims',
  '{"role":"authenticated","sub":"aaaaaaaa-0000-0000-0000-000000000001"}', true);

select lives_ok(
  $$ insert into public.registrations (event_id, imie) values ('eeeeeeee-0000-0000-0000-000000000001', 'Anna') $$,
  'uczestnik zapisuje się na wydarzenie');
select throws_ok(
  $$ insert into public.registrations (event_id, imie) values ('eeeeeeee-0000-0000-0000-000000000001', 'Anna') $$,
  '23505', null, 'drugi zapis tej samej osoby jest odrzucony');
select lives_ok(
  $$ insert into public.registrations (event_id, imie) values ('eeeeeeee-0000-0000-0000-000000000002', 'Anna') $$,
  'uczestnik zapisuje się na drugie wydarzenie');
select throws_ok(
  $$ insert into public.registrations (event_id, user_id, imie)
     values ('eeeeeeee-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000002', 'Podróbka') $$,
  '42501', null, 'uczestnik nie zapisze kogoś innego');
select throws_ok($$ update public.registrations set imie = 'Zmiana' $$, '42501', null,
  'zapisu nie da się zmienić');
select throws_ok(
  $$ insert into public.events (tytul, data, limit_miejsc, organizer_id)
     values ('Moje', now(), 5, 'aaaaaaaa-0000-0000-0000-000000000001') $$,
  '42501', null, 'w aplikacji nie da się dodać wydarzenia');
select is((select count(*)::int from public.registrations), 2,
  'uczestnik widzi swoje dwa zapisy');
reset role;

-- ---------------------------------------------------------------- uczestnik Bartek
set local role authenticated;
select set_config('request.jwt.claims',
  '{"role":"authenticated","sub":"aaaaaaaa-0000-0000-0000-000000000002"}', true);

select lives_ok(
  $$ insert into public.registrations (event_id, imie) values ('eeeeeeee-0000-0000-0000-000000000001', 'Bartek') $$,
  'drugi uczestnik zapisuje się');
select is((select count(*)::int from public.registrations), 1,
  'uczestnik nie widzi cudzych zapisów');
select throws_ok(
  $$ insert into public.registrations (event_id, imie) values ('eeeeeeee-0000-0000-0000-000000000002', 'Bartek') $$,
  'P0001', 'Brak wolnych miejsc.', 'limit miejsc odrzuca nadmiarowy zapis');
-- Próba usunięcia cudzych zapisów (sprawdzamy niżej, że nic nie zniknęło).
delete from public.registrations where imie = 'Anna';
reset role;

-- ---------------------------------------------------------------- uczestniczka Celina
set local role authenticated;
select set_config('request.jwt.claims',
  '{"role":"authenticated","sub":"aaaaaaaa-0000-0000-0000-000000000003"}', true);
select throws_ok(
  $$ insert into public.registrations (event_id, imie) values ('eeeeeeee-0000-0000-0000-000000000001', 'Celina') $$,
  'P0001', 'Brak wolnych miejsc.', 'po zapełnieniu miejsc nikt więcej się nie zapisze');
reset role;

-- ---------------------------------------------------------------- organizatorzy
set local role authenticated;
select set_config('request.jwt.claims',
  '{"role":"authenticated","sub":"aaaaaaaa-0000-0000-0000-0000000000a1"}', true);
select set_eq($$ select imie from public.registrations $$, array['Anna', 'Bartek'],
  'organizator widzi wszystkie zapisy na swoje wydarzenie i tylko na nie');
reset role;

set local role authenticated;
select set_config('request.jwt.claims',
  '{"role":"authenticated","sub":"aaaaaaaa-0000-0000-0000-0000000000a2"}', true);
select set_eq($$ select imie from public.registrations $$, array['Anna'],
  'drugi organizator nie widzi zapisów na cudze wydarzenie');
reset role;

select is((select count(*)::int from public.registrations where imie = 'Anna'), 2,
  'uczestnik nie usunie cudzych zapisów');

-- ---------------------------------------------------------------- Anna się wypisuje
set local role authenticated;
select set_config('request.jwt.claims',
  '{"role":"authenticated","sub":"aaaaaaaa-0000-0000-0000-000000000001"}', true);
delete from public.registrations where event_id = 'eeeeeeee-0000-0000-0000-000000000002';
reset role;

select is((select count(*)::int from public.registrations
           where event_id = 'eeeeeeee-0000-0000-0000-000000000002'), 0,
  'uczestnik usuwa swój zapis');
select is(public.wolne_miejsca('eeeeeeee-0000-0000-0000-000000000001'), 0,
  'liczba wolnych miejsc spada do zera');

select * from finish();
rollback;
