import { useState, type FormEvent } from 'react'
import './App.css'
import { wydarzenie as domyslneWydarzenie, type Wydarzenie } from './wydarzenie'
import {
  sprawdzFormularz,
  wczytajZapisy,
  zapiszZapisy,
  type BledyFormularza,
  type Zapis,
} from './zapisy'

function formatujDate(data: string): string {
  const [rok, miesiac, dzien] = data.split('-').map(Number)
  return new Date(rok, miesiac - 1, dzien).toLocaleDateString('pl-PL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export default function App({
  wydarzenie = domyslneWydarzenie,
}: {
  wydarzenie?: Wydarzenie
}) {
  const [zapisy, setZapisy] = useState<Zapis[]>(wczytajZapisy)
  const [imie, setImie] = useState('')
  const [email, setEmail] = useState('')
  const [bledy, setBledy] = useState<BledyFormularza>({})
  const [komunikat, setKomunikat] = useState('')

  const wolneMiejsca = Math.max(wydarzenie.liczbaMiejsc - zapisy.length, 0)
  const brakMiejsc = wolneMiejsca === 0

  function wyslij(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (brakMiejsc) return
    const noweBledy = sprawdzFormularz(imie, email, zapisy)
    setBledy(noweBledy)
    if (noweBledy.imie || noweBledy.email) {
      setKomunikat('')
      return
    }
    const noweZapisy = [...zapisy, { imie: imie.trim(), email: email.trim() }]
    zapiszZapisy(noweZapisy)
    setZapisy(noweZapisy)
    setKomunikat(`Dziękujemy, ${imie.trim()}! Twoje miejsce jest zarezerwowane.`)
    setImie('')
    setEmail('')
  }

  return (
    <main>
      <h1>Zapisy: {wydarzenie.nazwa}</h1>
      <dl className="szczegoly">
        <div>
          <dt>Kiedy</dt>
          <dd>
            {formatujDate(wydarzenie.data)}, godz. {wydarzenie.godzina}
          </dd>
        </div>
        <div>
          <dt>Gdzie</dt>
          <dd>{wydarzenie.miejsce}</dd>
        </div>
        <div>
          <dt>Wolne miejsca</dt>
          <dd>
            {wolneMiejsca} z {wydarzenie.liczbaMiejsc}
          </dd>
        </div>
      </dl>
      <p>{wydarzenie.opis}</p>

      <h2>Zapisz się</h2>
      {komunikat && (
        <p className="komunikat" role="status">
          {komunikat}
        </p>
      )}
      <form className="formularz" onSubmit={wyslij} noValidate>
        <fieldset disabled={brakMiejsc}>
          <div className="pole">
            <label htmlFor="imie">Imię</label>
            <input
              id="imie"
              value={imie}
              onChange={(e) => setImie(e.target.value)}
              aria-invalid={bledy.imie ? true : undefined}
              aria-describedby={bledy.imie ? 'imie-blad' : undefined}
            />
            {bledy.imie && (
              <p id="imie-blad" className="blad">
                {bledy.imie}
              </p>
            )}
          </div>
          <div className="pole">
            <label htmlFor="email">Adres e-mail</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={bledy.email ? true : undefined}
              aria-describedby={bledy.email ? 'email-blad' : undefined}
            />
            {bledy.email && (
              <p id="email-blad" className="blad">
                {bledy.email}
              </p>
            )}
          </div>
        </fieldset>
        {brakMiejsc ? (
          <p className="brak-miejsc">Brak miejsc</p>
        ) : (
          <button type="submit">Zapisz się</button>
        )}
      </form>
    </main>
  )
}
