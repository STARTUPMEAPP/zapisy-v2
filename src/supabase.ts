// Jedno połączenie z Supabase dla całej aplikacji.
//
// Używamy wyłącznie klucza PUBLICZNEGO. Bezpieczeństwo danych zapewniają
// zasady RLS w bazie (supabase/migrations), a nie ukrywanie klucza.
// Klucza tajnego (secret / service_role) nie wolno używać w tym kodzie.

import { createClient } from '@supabase/supabase-js'

const adres = import.meta.env.VITE_SUPABASE_URL
const kluczPubliczny = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!adres || !kluczPubliczny) {
  throw new Error(
    'Brak ustawień Supabase. Uzupełnij VITE_SUPABASE_URL i VITE_SUPABASE_PUBLISHABLE_KEY w pliku .env.local (wzór: .env.example).',
  )
}

export const supabase = createClient(adres, kluczPubliczny)
