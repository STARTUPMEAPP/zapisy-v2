# Zapisy na wydarzenie

Prosta aplikacja internetowa do zapisów na wydarzenia, np. warsztaty w bibliotece. Dane są w bazie [Supabase](https://supabase.com), a do zapisu trzeba się zalogować (e-mail i hasło).

## Kto co widzi

- **Osoba niezalogowana** (`/`): tytuł, data z godziną, miejsce, opis i liczba wolnych miejsc najbliższego wydarzenia oraz formularz logowania / zakładania konta. Nie widzi żadnych zapisów.
- **Uczestnik** (zalogowany, `/`): to samo, a do tego formularz zapisu (imię). Po zapisie widzi swój zapis i może się wypisać. Widzi tylko swoje zapisy.
- **Organizator** (zalogowany, `/organizator`): dla każdego swojego wydarzenia liczba zapisanych, wolne miejsca i lista zapisanych (imię i data zapisu). Nie widzi zapisów na cudze wydarzenia.

Tych zasad pilnuje sama baza (tzw. zasady RLS w `supabase/migrations`), a nie kod w przeglądarce. Limit miejsc też pilnuje baza, więc nie da się go przekroczyć, nawet gdy kilka osób zapisuje się jednocześnie.

## Konfiguracja Supabase (raz)

1. Załóż projekt na [supabase.com](https://supabase.com).
2. Skopiuj plik `.env.example` jako `.env.local` i wpisz w nim adres projektu oraz **klucz publiczny** (Project Settings → API Keys, klucz „publishable”).

   > **Klucz tajny** („secret” / „service_role”) nigdy nie trafia do `.env.local`, do kodu ani do repozytorium. Wszystko, co zaczyna się od `VITE_`, jest widoczne w przeglądarce. Aplikacja klucza tajnego w ogóle nie potrzebuje.

3. Wgraj tabele i zasady dostępu do bazy – jeden z dwóch sposobów:
   - **Terminal:**
     ```
     npx supabase login
     npx supabase link --project-ref TWOJ_IDENTYFIKATOR_PROJEKTU
     npx supabase db push
     ```
     Identyfikator to fragment adresu projektu: `https://TWOJ_IDENTYFIKATOR_PROJEKTU.supabase.co`.
   - **Przeglądarka:** w panelu Supabase otwórz SQL Editor, wklej całą zawartość pliku z folderu `supabase/migrations` i kliknij „Run”.

4. W panelu Supabase w Authentication → URL Configuration ustaw „Site URL” na adres aplikacji (np. adres z Vercela). Tam prowadzi link w e-mailu potwierdzającym konto.

## Jak dodać wydarzenie

Wydarzenia dodaje się w panelu Supabase, nie w aplikacji. Organizator musi najpierw założyć konto w aplikacji i potwierdzić e-mail. Potem w SQL Editor uruchom (zmień wartości na swoje):

```sql
insert into public.events (tytul, opis, miejsce, data, limit_miejsc, organizer_id)
select
  'Warsztaty z vibecodingu',
  'Praktyczne warsztaty, na których zbudujesz prostą aplikację z pomocą AI.',
  'Biblioteka Miejska',
  '2027-03-14 18:00 Europe/Warsaw',
  20,
  id
from auth.users
where email = 'adres-organizatora@example.com';
```

Strona główna pokazuje najbliższe wydarzenie (od dzisiaj). Panel organizatora pokazuje wszystkie wydarzenia zalogowanego organizatora.

## Jak uruchomić aplikację u siebie

Potrzebny jest [Node.js](https://nodejs.org/) (wersja LTS) i skonfigurowany plik `.env.local` (wyżej).

1. Zainstaluj potrzebne biblioteki (wystarczy raz):

   ```
   npm install
   ```

2. Uruchom aplikację:

   ```
   npm run dev
   ```

3. Otwórz w przeglądarce adres wyświetlony w terminalu (zwykle `http://localhost:5173`). Panel organizatora jest pod adresem `http://localhost:5173/organizator`.

Aby zatrzymać aplikację, wciśnij w terminalu `Ctrl+C`.

## Jak uruchomić testy

```
npm test
```

Testy sprawdzają ekrany aplikacji: logowanie, zapis i wypisanie, limit miejsc, panel organizatora. Nie łączą się z bazą.

### Testy zasad dostępu w bazie (opcjonalnie)

Potrzebny jest [Docker](https://www.docker.com/). Polecenia uruchamiają **lokalną** kopię bazy na Twoim komputerze – baza w chmurze nie jest zmieniana.

```
npx supabase start
npx supabase test db
npx supabase stop
```

Testy (`supabase/tests`) sprawdzają, że gość nie widzi zapisów, uczestnik widzi i usuwa tylko swoje, organizator widzi zapisy tylko na swoje wydarzenia, a limit miejsc działa. Lokalna baza ma przykładowe wydarzenie i konto organizatora `organizator@example.com` z hasłem `haslo-testowe` (`supabase/seed.sql`) – tylko do testów lokalnych.

## Publikacja

```
npm run build
```

Gotowe pliki trafiają do folderu `dist`. Aplikację można opublikować np. na Vercelu bez dodatkowej konfiguracji – trzeba tylko w ustawieniach projektu na Vercelu (Settings → Environment Variables) dodać te same dwie zmienne co w `.env.local`: `VITE_SUPABASE_URL` i `VITE_SUPABASE_PUBLISHABLE_KEY`.

## Ograniczenia

- Wydarzenia dodaje się ręcznie w panelu Supabase (poleceniem wyżej); w aplikacji nie ma formularza wydarzenia.
- Organizator widzi imię i datę zapisu, ale nie adres e-mail uczestnika.
- Nie ma przypomnienia hasła w aplikacji.
