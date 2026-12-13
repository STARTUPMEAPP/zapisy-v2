// Logowanie, rejestracja i wylogowanie (Supabase Auth, e-mail + hasło).

import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'

export type Uzytkownik = {
  id: string
  email: string
}

function naUzytkownika(sesja: Session | null): Uzytkownik | null {
  if (!sesja) return null
  return { id: sesja.user.id, email: sesja.user.email ?? '' }
}

// Wywołuje funkcję od razu z bieżącym stanem, a potem przy każdym
// zalogowaniu i wylogowaniu. Zwraca funkcję, która kończy obserwowanie.
export function obserwujUzytkownika(
  powiadom: (uzytkownik: Uzytkownik | null) => void,
): () => void {
  const { data } = supabase.auth.onAuthStateChange((_zdarzenie, sesja) => {
    powiadom(naUzytkownika(sesja))
  })
  return () => data.subscription.unsubscribe()
}

export function komunikatBleduLogowania(kod: string | undefined): string {
  switch (kod) {
    case 'invalid_credentials':
      return 'Nieprawidłowy adres e-mail lub hasło.'
    case 'email_not_confirmed':
      return 'Najpierw potwierdź adres e-mail – kliknij link w wiadomości od nas.'
    case 'user_already_exists':
    case 'email_exists':
      return 'Konto z tym adresem e-mail już istnieje. Zaloguj się.'
    case 'weak_password':
      return 'Hasło jest za słabe. Użyj co najmniej 6 znaków.'
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Za dużo prób. Spróbuj ponownie za kilka minut.'
    default:
      return 'Coś poszło nie tak. Spróbuj ponownie.'
  }
}

// Zwraca komunikat błędu albo null, gdy się udało.
export async function zaloguj(
  email: string,
  haslo: string,
): Promise<string | null> {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password: haslo,
  })
  return error ? komunikatBleduLogowania(error.code) : null
}

export type WynikRejestracji =
  | { blad: string }
  | { blad: null; potwierdzEmail: boolean }

export async function zarejestruj(
  email: string,
  haslo: string,
): Promise<WynikRejestracji> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password: haslo,
    options: { emailRedirectTo: window.location.origin },
  })
  if (error) return { blad: komunikatBleduLogowania(error.code) }
  // Bez sesji = Supabase wysłał e-mail z linkiem potwierdzającym.
  return { blad: null, potwierdzEmail: data.session === null }
}

export async function wyloguj(): Promise<void> {
  await supabase.auth.signOut()
}
