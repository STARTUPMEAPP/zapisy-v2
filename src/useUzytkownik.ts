import { useEffect, useState } from 'react'
import { obserwujUzytkownika, type Uzytkownik } from './konto'

// undefined = jeszcze sprawdzamy, null = niezalogowany.
export function useUzytkownik(): Uzytkownik | null | undefined {
  const [uzytkownik, setUzytkownik] = useState<Uzytkownik | null | undefined>(
    undefined,
  )
  useEffect(() => obserwujUzytkownika(setUzytkownik), [])
  return uzytkownik
}
