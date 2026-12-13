import { useState, type FormEvent } from 'react'
import { wyloguj, zaloguj, zarejestruj, type Uzytkownik } from './konto'
import { sprawdzDaneLogowania, type BledyLogowania } from './walidacja'

type Tryb = 'logowanie' | 'rejestracja'

export function Logowanie() {
  const [tryb, setTryb] = useState<Tryb>('logowanie')
  const [email, setEmail] = useState('')
  const [haslo, setHaslo] = useState('')
  const [bledy, setBledy] = useState<BledyLogowania>({})
  const [bladSerwera, setBladSerwera] = useState('')
  const [komunikat, setKomunikat] = useState('')
  const [wysylanie, setWysylanie] = useState(false)

  const rejestracja = tryb === 'rejestracja'

  function zmienTryb() {
    setTryb(rejestracja ? 'logowanie' : 'rejestracja')
    setBledy({})
    setBladSerwera('')
    setKomunikat('')
  }

  async function wyslij(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const noweBledy = sprawdzDaneLogowania(email, haslo)
    setBledy(noweBledy)
    setBladSerwera('')
    setKomunikat('')
    if (noweBledy.email || noweBledy.haslo) return

    setWysylanie(true)
    try {
      if (rejestracja) {
        const wynik = await zarejestruj(email, haslo)
        if (wynik.blad !== null) {
          setBladSerwera(wynik.blad)
        } else if (wynik.potwierdzEmail) {
          setKomunikat(
            'Konto założone. Sprawdź skrzynkę e-mail i kliknij link, aby potwierdzić adres, a potem zaloguj się.',
          )
          setTryb('logowanie')
          setHaslo('')
        }
      } else {
        const blad = await zaloguj(email, haslo)
        if (blad) setBladSerwera(blad)
      }
    } catch {
      setBladSerwera('Brak połączenia. Sprawdź internet i spróbuj ponownie.')
    } finally {
      setWysylanie(false)
    }
  }

  return (
    <section aria-labelledby="logowanie-naglowek">
      <h2 id="logowanie-naglowek">
        {rejestracja ? 'Załóż konto' : 'Zaloguj się'}
      </h2>
      <p>Zaloguj się albo załóż konto, aby się zapisać.</p>
      {komunikat && (
        <p className="komunikat" role="status">
          {komunikat}
        </p>
      )}
      {bladSerwera && (
        <p className="blad" role="alert">
          {bladSerwera}
        </p>
      )}
      <form className="formularz" onSubmit={wyslij} noValidate>
        <fieldset disabled={wysylanie}>
          <div className="pole">
            <label htmlFor="login-email">Adres e-mail</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={bledy.email ? true : undefined}
              aria-describedby={bledy.email ? 'login-email-blad' : undefined}
            />
            {bledy.email && (
              <p id="login-email-blad" className="blad">
                {bledy.email}
              </p>
            )}
          </div>
          <div className="pole">
            <label htmlFor="login-haslo">Hasło</label>
            <input
              id="login-haslo"
              type="password"
              autoComplete={rejestracja ? 'new-password' : 'current-password'}
              value={haslo}
              onChange={(e) => setHaslo(e.target.value)}
              aria-invalid={bledy.haslo ? true : undefined}
              aria-describedby={bledy.haslo ? 'login-haslo-blad' : undefined}
            />
            {bledy.haslo && (
              <p id="login-haslo-blad" className="blad">
                {bledy.haslo}
              </p>
            )}
          </div>
          <button type="submit">
            {rejestracja ? 'Załóż konto' : 'Zaloguj się'}
          </button>
        </fieldset>
      </form>
      <p>
        <button type="button" className="link" onClick={zmienTryb}>
          {rejestracja
            ? 'Masz już konto? Zaloguj się'
            : 'Nie masz konta? Załóż je'}
        </button>
      </p>
    </section>
  )
}

export function PasekKonta({ uzytkownik }: { uzytkownik: Uzytkownik }) {
  return (
    <p className="pasek-konta">
      Zalogowano jako <strong>{uzytkownik.email}</strong>{' '}
      <button type="button" onClick={() => void wyloguj()}>
        Wyloguj się
      </button>
    </p>
  )
}
