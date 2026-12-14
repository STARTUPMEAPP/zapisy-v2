# Zapisy na wydarzenie

Prosta aplikacja internetowa do zapisów na jedno wydarzenie, np. warsztaty w bibliotece.

- **Strona wydarzenia** (`/`): nazwa, data, godzina, miejsce i opis wydarzenia oraz liczba wolnych miejsc. Jest tu też formularz zapisu: imię i adres e-mail.
- **Panel organizatora** (`/organizator`): liczba zapisanych osób, liczba wolnych miejsc i lista zapisanych.

Formularz sprawdza, czy imię i adres e-mail są wpisane, czy adres e-mail ma poprawną postać i czy nie jest już zapisany. Gdy skończą się miejsca, zapisy są zamknięte.

## Jak zmienić wydarzenie

Wszystkie dane wydarzenia (nazwa, data, godzina, miejsce, opis, liczba miejsc) są w pliku `src/wydarzenie.ts`. Wystarczy zmienić wartości w tym pliku.

## Jak uruchomić aplikację u siebie

Potrzebny jest [Node.js](https://nodejs.org/) (wersja LTS).

1. Pobierz projekt i wejdź do jego folderu w terminalu.
2. Zainstaluj potrzebne biblioteki (wystarczy raz):

   ```
   npm install
   ```

3. Uruchom aplikację:

   ```
   npm run dev
   ```

4. Otwórz w przeglądarce adres wyświetlony w terminalu (zwykle `http://localhost:5173`). Panel organizatora jest pod adresem `http://localhost:5173/organizator`.

Aby zatrzymać aplikację, wciśnij w terminalu `Ctrl+C`.

## Struktura projektu

`src/` zawiera kod i testy.

- `main.tsx` uruchamia aplikację i wyświetla widok wybrany na podstawie adresu strony przez funkcję z `widok.ts`.
- `App.tsx` wyświetla szczegóły wydarzenia i formularz zapisu.
- `Organizator.tsx` wyświetla panel organizatora z listą uczestników i liczbą wolnych miejsc.
- `wydarzenie.ts` zawiera dane wydarzenia i limit miejsc.
- `zapisy.ts` sprawdza dane z formularza oraz zapisuje i odczytuje listę uczestników w `localStorage`.
- `App.css` określa wygląd aplikacji.
- Pliki `*.test.ts` i `*.test.tsx` zawierają testy, a `test/setup.ts` przygotowuje środowisko do ich uruchomienia.

## Jak uruchomić testy

```
npm test
```

Testy sprawdzają m.in. formularz zapisu, poprawność adresu e-mail, limit miejsc i panel organizatora.

Wersję do publikacji można sprawdzić i zbudować poleceniem:

```
npm run build
```

Gotowe pliki trafiają do folderu `dist`. Aplikację można opublikować np. na Vercel bez dodatkowej konfiguracji.

## Uproszczenia: dane w przeglądarce

To wersja demonstracyjna. Aplikacja nie ma serwera ani bazy danych: zapisy są przechowywane tylko w przeglądarce (w mechanizmie `localStorage`). Z tego wynika kilka ważnych ograniczeń:

- **Każda przeglądarka ma własną listę zapisów.** Jeśli ktoś zapisze się na swoim telefonie, organizator nie zobaczy tego zapisu na swoim komputerze. Panel organizatora pokazuje tylko zapisy zrobione w tej samej przeglądarce na tym samym urządzeniu.
- **Limit miejsc działa tylko w obrębie jednej przeglądarki.** Na różnych urządzeniach może zapisać się w sumie więcej osób, niż jest miejsc.
- **Zapisy łatwo stracić.** Wyczyszczenie danych przeglądarki, tryb prywatny albo zmiana przeglądarki usuwa listę.
- **Panel organizatora nie ma hasła.** Każdy, kto zna adres `/organizator`, może go otworzyć (zobaczy jednak tylko zapisy ze swojej przeglądarki).
- **Nie ma potwierdzeń e-mail** ani możliwości wypisania się.

Aby używać aplikacji naprawdę, z zapisami od wielu osób, trzeba dodać serwer z bazą danych i zabezpieczyć panel organizatora logowaniem.
