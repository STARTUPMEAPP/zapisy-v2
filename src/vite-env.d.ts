/// <reference types="vite/client" />

// Zmienne z przedrostkiem VITE_ trafiają do przeglądarki.
// Dlatego są tu tylko adres i klucz publiczny – nigdy klucz tajny.
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
