// Sprawdzanie formularzy przed wysłaniem do bazy.

const WZOR_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const MIN_DLUGOSC_HASLA = 6
export const MAX_DLUGOSC_IMIENIA = 100

export type BledyLogowania = {
  email?: string
  haslo?: string
}

export function sprawdzDaneLogowania(
  email: string,
  haslo: string,
): BledyLogowania {
  const bledy: BledyLogowania = {}
  const czystyEmail = email.trim()
  if (czystyEmail === '') {
    bledy.email = 'Podaj adres e-mail.'
  } else if (!WZOR_EMAIL.test(czystyEmail)) {
    bledy.email = 'Podaj poprawny adres e-mail, np. jan@example.com.'
  }
  if (haslo === '') {
    bledy.haslo = 'Podaj hasło.'
  } else if (haslo.length < MIN_DLUGOSC_HASLA) {
    bledy.haslo = `Hasło musi mieć co najmniej ${MIN_DLUGOSC_HASLA} znaków.`
  }
  return bledy
}

// Zwraca komunikat błędu albo undefined, gdy imię jest w porządku.
export function sprawdzImie(imie: string): string | undefined {
  const czyste = imie.trim()
  if (czyste === '') return 'Podaj imię.'
  if (czyste.length > MAX_DLUGOSC_IMIENIA) {
    return `Imię może mieć najwyżej ${MAX_DLUGOSC_IMIENIA} znaków.`
  }
  return undefined
}
