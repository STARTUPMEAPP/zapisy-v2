// Sprawdza, co widzi niezalogowany użytkownik w tabeli registrations.
// Uruchomienie: node --env-file=.env.development.local sprawdz-rls.mjs
import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  console.error('Brak VITE_SUPABASE_URL lub VITE_SUPABASE_PUBLISHABLE_KEY w .env.development.local')
  process.exit(1)
}

const supabase = createClient(url, key)
const { data, error } = await supabase.from('registrations').select('*')

if (error) {
  console.log('Błąd:', error.message)
} else {
  console.log(`Liczba wierszy widocznych bez logowania: ${data.length}`)
  console.log(data)
}
