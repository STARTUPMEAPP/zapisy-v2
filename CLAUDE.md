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
- `npm run build` – sprawdzenie typów i zbudowanie wersji do publikacji

## Zasady pracy
- Pracuj małymi krokami: jedna zmiana naraz.
- Po każdej działającej zmianie zrób commit. Działająca zmiana to taka, przy której `npm test` i `npm run build` przechodzą.
- Wszystkie teksty widoczne w aplikacji piszemy po polsku.
- Nigdy nie umieszczaj w kodzie kluczy, haseł ani tokenów. Nie dodawaj ich też do repozytorium.
