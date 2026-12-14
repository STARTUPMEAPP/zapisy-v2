// Sprawdza, czego NIE może zrobić zalogowany uczestnik B (tylko lokalny Supabase).
// Uruchomienie: node --env-file=.env.development.local sprawdz-rls-uczestnik.mjs
//
// Używa wyłącznie klucza publicznego. Konta testowe uczestników A i B
// zakłada przy pierwszym uruchomieniu, a ich losowe hasła zapisuje do
// .env.test-konta.local (plik ignorowany przez git). Haseł nie wypisuje.
import { createClient } from '@supabase/supabase-js'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const mailpitUrl = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324'
const PLIK_KONT = '.env.test-konta.local'

if (!url || !key) {
  console.error('Brak VITE_SUPABASE_URL lub VITE_SUPABASE_PUBLISHABLE_KEY w .env.development.local')
  process.exit(1)
}
const host = new URL(url).hostname
if (host !== '127.0.0.1' && host !== 'localhost') {
  console.error('Ten skrypt zakłada konta testowe, więc działa tylko z lokalnym Supabase.')
  process.exit(1)
}

// ---------------------------------------------------------------- konta testowe

function wczytajKonta() {
  if (!existsSync(PLIK_KONT)) {
    const haslo = () => randomBytes(18).toString('base64url')
    // Losowa końcówka, żeby nie trafić na konto założone wcześniej ręcznie.
    const sufiks = randomBytes(4).toString('hex')
    writeFileSync(
      PLIK_KONT,
      '# Lokalne konta testowe uczestników (tylko lokalny Supabase). Nie commitować.\n' +
        `UCZESTNIK_A_EMAIL=test-rls-a-${sufiks}@example.com\n` +
        `UCZESTNIK_A_HASLO=${haslo()}\n` +
        `UCZESTNIK_B_EMAIL=test-rls-b-${sufiks}@example.com\n` +
        `UCZESTNIK_B_HASLO=${haslo()}\n`,
    )
    console.log(`Utworzono ${PLIK_KONT} z nowymi hasłami (nie są wypisywane).`)
  }
  const wartosci = Object.fromEntries(
    readFileSync(PLIK_KONT, 'utf8')
      .split(/\r?\n/)
      .filter((l) => l && !l.startsWith('#') && l.includes('='))
      .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
  )
  return {
    A: { email: wartosci.UCZESTNIK_A_EMAIL, haslo: wartosci.UCZESTNIK_A_HASLO },
    B: { email: wartosci.UCZESTNIK_B_EMAIL, haslo: wartosci.UCZESTNIK_B_HASLO },
  }
}

// Klika link potwierdzający z lokalnej skrzynki testowej (Mailpit).
async function potwierdzEmail(email) {
  for (let proba = 0; proba < 20; proba++) {
    const szukaj = await fetch(
      `${mailpitUrl}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`,
    ).then((r) => r.json())
    const id = szukaj.messages?.[0]?.ID
    if (id) {
      const wiadomosc = await fetch(`${mailpitUrl}/api/v1/message/${id}`).then((r) => r.json())
      const link = (wiadomosc.Text ?? '').match(/https?:\/\/\S*\/auth\/v1\/verify\?[^\s)\]]+/)?.[0]
      if (!link) throw new Error(`W e-mailu do ${email} nie ma linku potwierdzającego.`)
      await fetch(link.replaceAll('&amp;', '&'), { redirect: 'manual' })
      return
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`Nie przyszedł e-mail potwierdzający do ${email}.`)
}

// Loguje; gdy trzeba, najpierw zakłada konto i potwierdza e-mail.
async function zaloguj({ email, haslo }) {
  const klient = createClient(url, key, { auth: { persistSession: false } })
  let { error } = await klient.auth.signInWithPassword({ email, password: haslo })
  if (error && /invalid login credentials/i.test(error.message)) {
    const rejestracja = await klient.auth.signUp({ email, password: haslo })
    if (rejestracja.error) throw new Error(`Rejestracja ${email}: ${rejestracja.error.message}`)
    error = { message: 'Email not confirmed' }
  }
  if (error && /not confirmed/i.test(error.message)) {
    await potwierdzEmail(email)
    ;({ error } = await klient.auth.signInWithPassword({ email, password: haslo }))
  }
  if (error) throw new Error(`Logowanie ${email}: ${error.message}`)
  return klient
}

// Zapisuje uczestnika na wydarzenie albo zwraca jego istniejący zapis.
async function zapisNa(klient, eventId, imie) {
  const { data: istniejacy } = await klient
    .from('registrations')
    .select('id')
    .eq('event_id', eventId)
    .maybeSingle()
  if (istniejacy) return istniejacy.id
  const { error } = await klient.from('registrations').insert({ event_id: eventId, imie })
  if (error) throw new Error(`Zapis (${imie}): ${error.message}`)
  const { data } = await klient.from('registrations').select('id').eq('event_id', eventId).single()
  return data.id
}

// ---------------------------------------------------------------- przygotowanie

const konta = wczytajKonta()
const klientA = await zaloguj(konta.A)
const klientB = await zaloguj(konta.B)

const { data: wydarzenie, error: bladWydarzenia } = await klientB
  .from('events')
  .select('id, tytul, limit_miejsc')
  .order('data')
  .limit(1)
  .single()
if (bladWydarzenia) throw new Error(`Brak wydarzenia: ${bladWydarzenia.message}`)

const zapisA = await zapisNa(klientA, wydarzenie.id, 'Uczestnik A')
const zapisB = await zapisNa(klientB, wydarzenie.id, 'Uczestnik B')
console.log(`Wydarzenie: „${wydarzenie.tytul}” (limit miejsc: ${wydarzenie.limit_miejsc})\n`)

const wyniki = []
const wynik = (nazwa, zablokowane, szczegoly) => {
  wyniki.push(zablokowane)
  console.log(`${zablokowane ? 'ZABLOKOWANE' : 'UDAŁO SIĘ (PROBLEM!)'} – ${nazwa}`)
  console.log(`   ${szczegoly}\n`)
}

// ---------------------------------------------------------------- próba 1
{
  const { data, error } = await klientB.from('registrations').select('*').eq('id', zapisA)
  if (error) wynik('B czyta zapis A', true, `Błąd bazy: ${error.message}`)
  else
    wynik(
      'B czyta zapis A',
      data.length === 0,
      `Zwrócone wiersze: ${data.length}${data.length ? ` → ${JSON.stringify(data)}` : ''}`,
    )
}

// ---------------------------------------------------------------- próba 2
{
  const { data, error } = await klientB
    .from('registrations')
    .update({ payment_status: 'paid' })
    .eq('id', zapisB)
    .select()
  if (error) wynik('B ustawia swój zapis na opłacony', true, `Błąd bazy: ${error.message}`)
  else
    wynik(
      'B ustawia swój zapis na opłacony',
      data.length === 0,
      `Zmienione wiersze: ${data.length}`,
    )
}

// ---------------------------------------------------------------- próba 3
{
  const nowyLimit = wydarzenie.limit_miejsc + 1000
  const { data, error } = await klientB
    .from('events')
    .update({ limit_miejsc: nowyLimit })
    .eq('id', wydarzenie.id)
    .select()
  const { data: po } = await klientB
    .from('events')
    .select('limit_miejsc')
    .eq('id', wydarzenie.id)
    .single()
  const bezZmian = po.limit_miejsc === wydarzenie.limit_miejsc
  wynik(
    'B zmienia limit miejsc wydarzenia',
    (error != null || data.length === 0) && bezZmian,
    `${error ? `Błąd bazy: ${error.message}` : `Zmienione wiersze: ${data.length}`}; ` +
      `limit po próbie: ${po.limit_miejsc}`,
  )
}

const ok = wyniki.every(Boolean)
console.log(ok ? 'Wszystkie trzy próby zostały zablokowane.' : 'UWAGA: co najmniej jedna próba się udała.')
process.exit(ok ? 0 : 1)
