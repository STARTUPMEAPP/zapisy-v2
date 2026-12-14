// Odczyt i zapis danych w bazie Supabase.
// To, kto co może zobaczyć i zmienić, pilnują zasady RLS w bazie
// (supabase/migrations) – te funkcje tylko o dane proszą.

import type { PostgrestError } from '@supabase/supabase-js'
import { supabase } from './supabase'

export type Wydarzenie = {
  id: string
  tytul: string
  opis: string
  miejsce: string
  data: string
  limitMiejsc: number
}

export type Zapis = {
  id: string
  imie: string
  utworzono: string
}

// Własny zapis uczestnika: 0 = lista główna, n = n-te miejsce na liście rezerwowej.
export type MojZapis = Zapis & { pozycjaRezerwowa: number }

export type WydarzenieZZapisami = Wydarzenie & { zapisy: Zapis[] }

// Bez organizer_id – osoba niezalogowana nie ma do niego dostępu.
const KOLUMNY_WYDARZENIA = 'id, tytul, opis, miejsce, data, limit_miejsc'
const KOLUMNY_ZAPISU = 'id, imie, created_at'

type WierszWydarzenia = {
  id: string
  tytul: string
  opis: string
  miejsce: string
  data: string
  limit_miejsc: number
}

type WierszZapisu = { id: string; imie: string; created_at: string }

function naWydarzenie(w: WierszWydarzenia): Wydarzenie {
  return {
    id: w.id,
    tytul: w.tytul,
    opis: w.opis,
    miejsce: w.miejsce,
    data: w.data,
    limitMiejsc: w.limit_miejsc,
  }
}

function naZapis(w: WierszZapisu): Zapis {
  return { id: w.id, imie: w.imie, utworzono: w.created_at }
}

export function komunikatBleduBazy(
  blad: Pick<PostgrestError, 'code' | 'message'>,
): string {
  if (blad.code === '23505') return 'Jesteś już zapisany/a na to wydarzenie.'
  if (blad.code === '42501') return 'Nie masz uprawnień do tej operacji.'
  return 'Coś poszło nie tak. Spróbuj ponownie.'
}

function rzucBlad(blad: PostgrestError): never {
  throw new Error(komunikatBleduBazy(blad))
}

// Najbliższe wydarzenie od dzisiaj (dzisiejsze też się liczy).
export async function pobierzNajblizszeWydarzenie(): Promise<Wydarzenie | null> {
  const dzisiaj = new Date()
  dzisiaj.setHours(0, 0, 0, 0)
  const { data, error } = await supabase
    .from('events')
    .select(KOLUMNY_WYDARZENIA)
    .gte('data', dzisiaj.toISOString())
    .order('data')
    .limit(1)
    .maybeSingle<WierszWydarzenia>()
  if (error) rzucBlad(error)
  return data ? naWydarzenie(data) : null
}

export async function pobierzWolneMiejsca(wydarzenieId: string): Promise<number> {
  const { data, error } = await supabase.rpc('wolne_miejsca', {
    p_event_id: wydarzenieId,
  })
  if (error) rzucBlad(error)
  return typeof data === 'number' ? data : 0
}

// Czy jestem na liście głównej (0), czy na rezerwowej (1, 2, …).
// Liczy baza – uczestnik nie widzi cudzych zapisów.
async function pobierzMojaPozycjeRezerwowa(wydarzenieId: string): Promise<number> {
  const { data, error } = await supabase.rpc('moja_pozycja_rezerwowa', {
    p_event_id: wydarzenieId,
  })
  if (error) rzucBlad(error)
  return typeof data === 'number' ? data : 0
}

// Zapis zalogowanej osoby na dane wydarzenie (albo null).
// Filtrujemy po user_id, bo organizator widzi też cudze zapisy.
export async function pobierzMojZapis(
  wydarzenieId: string,
  uzytkownikId: string,
): Promise<MojZapis | null> {
  const { data, error } = await supabase
    .from('registrations')
    .select(KOLUMNY_ZAPISU)
    .eq('event_id', wydarzenieId)
    .eq('user_id', uzytkownikId)
    .maybeSingle<WierszZapisu>()
  if (error) rzucBlad(error)
  if (!data) return null
  return {
    ...naZapis(data),
    pozycjaRezerwowa: await pobierzMojaPozycjeRezerwowa(wydarzenieId),
  }
}

// user_id i datę zapisu ustawia baza – wysyłamy tylko wydarzenie i imię.
// Gdy miejsca są zajęte, baza i tak przyjmuje zapis – na listę rezerwową.
export async function zapiszSie(wydarzenieId: string, imie: string): Promise<MojZapis> {
  const { data, error } = await supabase
    .from('registrations')
    .insert({ event_id: wydarzenieId, imie: imie.trim() })
    .select(KOLUMNY_ZAPISU)
    .single<WierszZapisu>()
  if (error) rzucBlad(error)
  return {
    ...naZapis(data),
    pozycjaRezerwowa: await pobierzMojaPozycjeRezerwowa(wydarzenieId),
  }
}

export async function wypiszSie(zapisId: string): Promise<void> {
  const { error } = await supabase.from('registrations').delete().eq('id', zapisId)
  if (error) rzucBlad(error)
}

// Wydarzenia organizatora razem z zapisami (w kolejności zapisu).
export async function pobierzMojeWydarzeniaZZapisami(
  organizatorId: string,
): Promise<WydarzenieZZapisami[]> {
  const { data, error } = await supabase
    .from('events')
    .select(`${KOLUMNY_WYDARZENIA}, registrations(${KOLUMNY_ZAPISU})`)
    .eq('organizer_id', organizatorId)
    .order('data')
    // Ta sama kolejność co w bazie (moja_pozycja_rezerwowa): data, potem id.
    .order('created_at', { referencedTable: 'registrations' })
    .order('id', { referencedTable: 'registrations' })
    .returns<(WierszWydarzenia & { registrations: WierszZapisu[] })[]>()
  if (error) rzucBlad(error)
  return (data ?? []).map((w) => ({
    ...naWydarzenie(w),
    zapisy: w.registrations.map(naZapis),
  }))
}
