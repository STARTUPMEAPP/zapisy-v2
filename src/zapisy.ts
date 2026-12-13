// Zapisy są przechowywane w przeglądarce (localStorage).

export type Zapis = {
  imie: string
  email: string
}

const KLUCZ = 'zapisy'

export function wczytajZapisy(): Zapis[] {
  try {
    const tekst = localStorage.getItem(KLUCZ)
    if (!tekst) return []
    const dane: unknown = JSON.parse(tekst)
    return Array.isArray(dane) ? (dane as Zapis[]) : []
  } catch {
    // Uszkodzone dane traktujemy jak brak zapisów.
    return []
  }
}

export function zapiszZapisy(zapisy: Zapis[]): void {
  localStorage.setItem(KLUCZ, JSON.stringify(zapisy))
}

export type BledyFormularza = {
  imie?: string
  email?: string
}

const WZOR_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function sprawdzFormularz(
  imie: string,
  email: string,
  zapisy: Zapis[],
): BledyFormularza {
  const bledy: BledyFormularza = {}
  if (imie.trim() === '') {
    bledy.imie = 'Podaj imię.'
  }
  const czystyEmail = email.trim()
  if (czystyEmail === '') {
    bledy.email = 'Podaj adres e-mail.'
  } else if (!WZOR_EMAIL.test(czystyEmail)) {
    bledy.email = 'Podaj poprawny adres e-mail, np. jan@example.com.'
  } else if (
    zapisy.some((z) => z.email.toLowerCase() === czystyEmail.toLowerCase())
  ) {
    bledy.email = 'Ten adres e-mail jest już zapisany.'
  }
  return bledy
}
