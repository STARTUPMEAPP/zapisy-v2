// Pilnuje ustawień bezpieczeństwa w supabase/config.jsonc.
import tekstKonfiguracji from '../supabase/config.jsonc?raw'

// Zamienia JSONC (JSON z komentarzami i przecinkami na końcu) na zwykły JSON.
// Omija treść w cudzysłowach, bo np. "http://..." zawiera "//".
function naJson(jsonc: string): string {
  let wynik = ''
  let i = 0
  while (i < jsonc.length) {
    const znak = jsonc[i]
    if (znak === '"') {
      let koniec = i + 1
      while (koniec < jsonc.length && jsonc[koniec] !== '"') {
        koniec += jsonc[koniec] === '\\' ? 2 : 1
      }
      wynik += jsonc.slice(i, koniec + 1)
      i = koniec + 1
    } else if (jsonc.startsWith('//', i)) {
      while (i < jsonc.length && jsonc[i] !== '\n') i++
    } else if (jsonc.startsWith('/*', i)) {
      const koniec = jsonc.indexOf('*/', i + 2)
      i = koniec === -1 ? jsonc.length : koniec + 2
    } else {
      wynik += znak
      i++
    }
  }
  return wynik.replace(/,(\s*[}\]])/g, '$1')
}

const konfiguracja = JSON.parse(naJson(tekstKonfiguracji))

describe('Konfiguracja Supabase (supabase/config.jsonc)', () => {
  it('wymaga potwierdzenia adresu e-mail przed zalogowaniem', () => {
    // Bez tego można założyć konto na cudzy e-mail i zapisać się jako ta osoba.
    expect(konfiguracja.auth.email.enable_confirmations).toBe(true)
  })
})
