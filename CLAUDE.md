# Zapisy na wydarzenie

Prosta aplikacja do zapisów na jedno wydarzenie (np. warsztaty w bibliotece). Bez logowania i bez bazy danych – zapisy są przechowywane w przeglądarce (localStorage).

## Technologia
- Vite + React + TypeScript
- Testy: Vitest + React Testing Library (środowisko jsdom)
- Publikacja: Vercel, bez dodatkowej konfiguracji (wynik budowania trafia do `dist`)

## Polecenia
- `npm install` – instalacja zależności
- `npm run dev` – uruchomienie aplikacji. Uruchamia ją użytkownik w osobnym oknie terminala, nie Claude.
- `npm test` – testy automatyczne
- `npm run test:e2e` – test end-to-end (Playwright, pliki `tests/*.e2e.ts`). Wymaga uruchomionej aplikacji, lokalnego Supabase oraz `E2E_EMAIL` i `E2E_HASLO` w `.env.local`.
- `npm run build` – sprawdzenie typów i zbudowanie wersji do publikacji

## Zasady pracy
- Pracuj małymi krokami: jedna zmiana naraz.
- Po każdej działającej zmianie zrób commit. Działająca zmiana to taka, przy której `npm test` i `npm run build` przechodzą.
- Wszystkie teksty widoczne w aplikacji piszemy po polsku.
- Nigdy nie umieszczaj w kodzie kluczy, haseł ani tokenów. Nie dodawaj ich też do repozytorium.

## Testy
- Przed każdym commitem uruchom testy: `npm test` oraz `npm run test:e2e`. Test end-to-end wymaga aplikacji uruchomionej przez użytkownika – jeśli nie działa, poproś o jej uruchomienie zamiast pomijać ten test.
- Commit tylko wtedy, gdy wszystkie testy przechodzą. Jeśli któryś nie przechodzi, nie rób commitu – napraw problem albo powiedz użytkownikowi, co się stało.
- Nie usuwaj, nie wyłączaj i nie pomijaj testów (np. `test.skip`, `test.only`, `.todo`, zakomentowanie) bez decyzji użytkownika. Dotyczy to także osłabiania sprawdzeń w istniejącym teście i testów bazy w `supabase/tests`. Jeśli zmiana zasad w aplikacji wymaga zmiany lub usunięcia testu, najpierw zapytaj.

## Zasady bezpieczeństwa
- Sekrety tylko na serwerze. Do przeglądarki (zmienne `VITE_`) trafia wyłącznie adres Supabase i klucz publiczny. Klucz tajny (`service_role` / `sb_secret`) nigdy nie trafia do kodu ani do repozytorium.
- RLS na każdej tabeli. Nowa tabela dostaje w migracji `enable row level security`, zasady dostępu, uprawnienia tylko tam, gdzie trzeba (zaczynamy od `revoke all`), i testy w `supabase/tests`.
- Walidacja i role na serwerze. Sprawdzenia w przeglądarce są tylko dla wygody. O tym, co wolno, decyduje baza (RLS, ograniczenia, wyzwalacze). Role nie mogą zależeć od danych, które użytkownik sam zmienia (np. `user_metadata`).
- Podpis webhooka. Każdy webhook najpierw sprawdza podpis nadawcy, a dopiero potem cokolwiek robi.
- Limity. Limity (miejsca, długość pól) pilnuje serwer. Ograniczenia liczby prób logowania i rejestracji ustawiamy w Supabase.
- Zależności. Dodajemy tylko potrzebne, sprawdzone pakiety. Przed publikacją uruchamiamy `npm audit`.
- Nagłówki bezpieczeństwa. Utrzymujemy je w `vercel.json` (CSP, `X-Frame-Options`, `nosniff`). Każdy nowy adres zewnętrzny dopisujemy do CSP świadomie.
- Przed każdą większą publikacją uruchamiamy `/security-review`.
