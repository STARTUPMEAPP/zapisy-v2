// Sprzątanie lokalnej bazy przed testem i po nim – bez klikania w stronę,
// więc działa także wtedy, gdy test padł w połowie.
//
// Używa tylko klucza publicznego i loguje się kontem testowym, więc
// (dzięki RLS) może usunąć wyłącznie zapisy tego konta. Cudzych nie rusza.
import { createClient } from '@supabase/supabase-js'

export async function usunZapisyKontaTestowego(email: string, haslo: string) {
  const url = process.env.VITE_SUPABASE_URL
  const klucz = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !klucz) {
    throw new Error('Brak VITE_SUPABASE_URL lub VITE_SUPABASE_PUBLISHABLE_KEY.')
  }
  const host = new URL(url).hostname
  if (host !== '127.0.0.1' && host !== 'localhost') {
    throw new Error('Sprzątanie po teście działa tylko z lokalnym Supabase.')
  }

  const klient = createClient(url, klucz, { auth: { persistSession: false } })
  const { data, error: bladLogowania } = await klient.auth.signInWithPassword({
    email,
    password: haslo,
  })
  if (bladLogowania || !data.user) {
    throw new Error(`Nie udało się zalogować kontem testowym: ${bladLogowania?.message}`)
  }

  const { error: bladUsuwania } = await klient
    .from('registrations')
    .delete()
    .eq('user_id', data.user.id)
  if (bladUsuwania) {
    throw new Error(`Nie udało się usunąć zapisów konta testowego: ${bladUsuwania.message}`)
  }

  // Upewniamy się, że naprawdę nic nie zostało.
  const { count, error: bladLiczenia } = await klient
    .from('registrations')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', data.user.id)
  if (bladLiczenia || count !== 0) {
    throw new Error(`Po sprzątaniu konto testowe nadal ma zapisy (${count}).`)
  }
  // Bez signOut: wylogowanie unieważniłoby też sesję w przeglądarce testu.
}
