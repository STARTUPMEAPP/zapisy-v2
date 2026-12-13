-- Wydarzenia i zapisy na nie, z zasadami dostępu (RLS).
--
-- Kto co widzi:
--   * osoba niezalogowana (anon): tylko opis wydarzeń, bez zapisów i bez organizer_id;
--   * uczestnik: widzi, dodaje i usuwa tylko własne zapisy;
--   * organizator: widzi wszystkie zapisy na swoje wydarzenia.
-- Wydarzenia dodaje się ręcznie (edytor SQL w Supabase), nie z aplikacji.

-- ---------------------------------------------------------------------------
-- Tabele
-- ---------------------------------------------------------------------------

create table public.events (
  id uuid primary key default gen_random_uuid(),
  tytul text not null check (length(trim(tytul)) > 0),
  opis text not null default '',
  miejsce text not null default '',
  data timestamptz not null,
  limit_miejsc integer not null check (limit_miejsc > 0),
  organizer_id uuid not null references auth.users (id) on delete cascade
);

create index events_organizer_id_idx on public.events (organizer_id);

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  imie text not null check (length(trim(imie)) between 1 and 100),
  created_at timestamptz not null default now(),
  -- Jedna osoba może zapisać się na dane wydarzenie tylko raz.
  constraint registrations_event_user_unique unique (event_id, user_id)
);

create index registrations_user_id_idx on public.registrations (user_id);

alter table public.events enable row level security;
alter table public.registrations enable row level security;

-- ---------------------------------------------------------------------------
-- Uprawnienia do tabel i kolumn (pierwsza linia obrony, przed RLS)
-- ---------------------------------------------------------------------------

revoke all on public.events from anon, authenticated;
revoke all on public.registrations from anon, authenticated;

-- Niezalogowani: tylko kolumny opisu, bez organizer_id.
grant select (id, tytul, opis, miejsce, data, limit_miejsc) on public.events to anon;
-- Zalogowani: także organizer_id (panel organizatora po nim filtruje).
grant select on public.events to authenticated;

-- Zapisy: tylko zalogowani. Przy dodawaniu klient podaje wyłącznie event_id
-- i imie; user_id i created_at ustawia baza, więc nie da się ich podrobić.
grant select, delete on public.registrations to authenticated;
grant insert (event_id, imie) on public.registrations to authenticated;

-- ---------------------------------------------------------------------------
-- Zasady RLS
-- ---------------------------------------------------------------------------

create policy "Każdy widzi wydarzenia"
  on public.events for select
  to anon, authenticated
  using (true);

create policy "Uczestnik widzi swoje zapisy"
  on public.registrations for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Organizator widzi zapisy na swoje wydarzenia"
  on public.registrations for select
  to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = registrations.event_id
        and e.organizer_id = (select auth.uid())
    )
  );

create policy "Uczestnik zapisuje tylko siebie"
  on public.registrations for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Uczestnik usuwa tylko swoje zapisy"
  on public.registrations for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Liczba wolnych miejsc (bez danych osobowych)
-- ---------------------------------------------------------------------------
-- Gość i uczestnik nie widzą cudzych zapisów, więc nie mogą ich policzyć.
-- Ta funkcja działa z uprawnieniami właściciela i zwraca tylko liczbę.

create function public.wolne_miejsca(p_event_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select greatest(
    e.limit_miejsc - (select count(*) from public.registrations r where r.event_id = e.id),
    0
  )::integer
  from public.events e
  where e.id = p_event_id;
$$;

revoke all on function public.wolne_miejsca(uuid) from public;
grant execute on function public.wolne_miejsca(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Limit miejsc pilnowany przez bazę
-- ---------------------------------------------------------------------------
-- Blokujemy wiersz wydarzenia, więc dwa jednoczesne zapisy liczą się po kolei
-- i nie przekroczą limitu.

create function public.sprawdz_limit_miejsc()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit integer;
  v_zajete integer;
begin
  select e.limit_miejsc into v_limit
  from public.events e
  where e.id = new.event_id
  for update;

  if v_limit is null then
    raise exception 'Nie ma takiego wydarzenia.' using errcode = 'P0002';
  end if;

  select count(*) into v_zajete
  from public.registrations r
  where r.event_id = new.event_id;

  if v_zajete >= v_limit then
    raise exception 'Brak wolnych miejsc.' using errcode = 'P0001', hint = 'brak_miejsc';
  end if;

  return new;
end;
$$;

revoke all on function public.sprawdz_limit_miejsc() from public, anon, authenticated;

create trigger registrations_limit_miejsc
  before insert on public.registrations
  for each row execute function public.sprawdz_limit_miejsc();
