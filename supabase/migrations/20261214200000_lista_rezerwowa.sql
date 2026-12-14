-- Lista rezerwowa zamiast odmowy.
--
-- Po zapełnieniu miejsc zapis nadal się udaje – osoba trafia na listę
-- rezerwową. Kto jest na której liście, wynika z kolejności zapisów:
-- pierwsze `limit_miejsc` osób to lista główna, pozostałe to rezerwa.
-- Gdy ktoś z listy głównej się wypisze, pierwsza osoba z rezerwy
-- automatycznie wchodzi na jego miejsce (nic nie trzeba przepisywać).

-- ---------------------------------------------------------------------------
-- Wyzwalacz: zamiast odmawiać, ustala kolejność zapisu
-- ---------------------------------------------------------------------------
-- Blokujemy wiersz wydarzenia, więc jednoczesne zapisy idą po kolei,
-- a godzina zapisu brana jest dopiero po blokadzie (clock_timestamp).
-- Dzięki temu kolejność na liście zgadza się z kolejnością zapisów.

create or replace function public.sprawdz_limit_miejsc()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1
  from public.events e
  where e.id = new.event_id
  for update;

  if not found then
    raise exception 'Nie ma takiego wydarzenia.' using errcode = 'P0002';
  end if;

  new.created_at := clock_timestamp();
  return new;
end;
$$;

revoke all on function public.sprawdz_limit_miejsc() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Moje miejsce w kolejce (bez danych innych osób)
-- ---------------------------------------------------------------------------
-- Uczestnik nie widzi cudzych zapisów, więc sam nie sprawdzi, czy jest
-- na liście głównej. Funkcja zwraca tylko liczbę:
--   null – nie jestem zapisany/a,
--   0    – jestem na liście głównej,
--   n    – jestem n-ty/a na liście rezerwowej.

create function public.moja_pozycja_rezerwowa(p_event_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  with kolejka as (
    select r.user_id,
           row_number() over (order by r.created_at, r.id) as nr
    from public.registrations r
    where r.event_id = p_event_id
  )
  select greatest(k.nr - e.limit_miejsc, 0)::integer
  from kolejka k
  join public.events e on e.id = p_event_id
  where k.user_id = (select auth.uid());
$$;

revoke all on function public.moja_pozycja_rezerwowa(uuid) from public;
grant execute on function public.moja_pozycja_rezerwowa(uuid) to authenticated;
