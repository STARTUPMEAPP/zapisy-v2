import { useEffect, useState, type FormEvent } from 'react'
import './App.css'
import {
  pobierzMojZapis,
  pobierzNajblizszeWydarzenie,
  pobierzWolneMiejsca,
  wypiszSie,
  zapiszSie,
  type MojZapis,
  type Wydarzenie,
} from './dane'
import { formatujDateIGodzine, formatujDzien } from './format'
import { Logowanie, PasekKonta } from './Logowanie'
import { useUzytkownik } from './useUzytkownik'
import { sprawdzImie } from './walidacja'

function komunikatZBledu(e: unknown): string {
  return e instanceof Error ? e.message : 'Coś poszło nie tak. Spróbuj ponownie.'
}

export default function App() {
  const uzytkownik = useUzytkownik()
  // undefined = wczytywanie, null = brak wydarzenia
  const [wydarzenie, setWydarzenie] = useState<Wydarzenie | null | undefined>()
  const [wolneMiejsca, setWolneMiejsca] = useState<number | null>(null)
  const [bladWczytywania, setBladWczytywania] = useState('')

  useEffect(() => {
    let aktywny = true
    ;(async () => {
      try {
        const w = await pobierzNajblizszeWydarzenie()
        if (!aktywny) return
        setWydarzenie(w)
        if (w) {
          const wolne = await pobierzWolneMiejsca(w.id)
          if (aktywny) setWolneMiejsca(wolne)
        }
      } catch (e) {
        if (aktywny) setBladWczytywania(komunikatZBledu(e))
      }
    })()
    return () => {
      aktywny = false
    }
  }, [])

  async function odswiezWolneMiejsca(id: string) {
    try {
      setWolneMiejsca(await pobierzWolneMiejsca(id))
    } catch {
      // Licznik zostaje jak był – to tylko informacja.
    }
  }

  if (bladWczytywania) {
    return (
      <main>
        <p className="blad" role="alert">
          Nie udało się wczytać wydarzenia. {bladWczytywania}
        </p>
      </main>
    )
  }
  if (wydarzenie === undefined) {
    return (
      <main>
        <p>Wczytywanie…</p>
      </main>
    )
  }
  if (wydarzenie === null) {
    return (
      <main>
        {uzytkownik && <PasekKonta uzytkownik={uzytkownik} />}
        <h1>Zapisy na wydarzenia</h1>
        <p>Nie ma teraz zaplanowanych wydarzeń.</p>
      </main>
    )
  }

  return (
    <main>
      {uzytkownik && <PasekKonta uzytkownik={uzytkownik} />}
      <h1>{wydarzenie.tytul}</h1>
      <dl className="szczegoly">
        <div>
          <dt>Kiedy</dt>
          <dd>{formatujDateIGodzine(wydarzenie.data)}</dd>
        </div>
        {wydarzenie.miejsce && (
          <div>
            <dt>Gdzie</dt>
            <dd>{wydarzenie.miejsce}</dd>
          </div>
        )}
        <div>
          <dt>Wolne miejsca</dt>
          <dd>
            {wolneMiejsca ?? '…'} z {wydarzenie.limitMiejsc}
          </dd>
        </div>
      </dl>
      <p>{wydarzenie.opis}</p>

      {uzytkownik === null && <Logowanie />}
      {uzytkownik && (
        <Zapisywanie
          key={uzytkownik.id}
          wydarzenie={wydarzenie}
          uzytkownikId={uzytkownik.id}
          wolneMiejsca={wolneMiejsca}
          poZmianie={() => odswiezWolneMiejsca(wydarzenie.id)}
        />
      )}
    </main>
  )
}

function Zapisywanie({
  wydarzenie,
  uzytkownikId,
  wolneMiejsca,
  poZmianie,
}: {
  wydarzenie: Wydarzenie
  uzytkownikId: string
  wolneMiejsca: number | null
  poZmianie: () => void
}) {
  const brakMiejsc = wolneMiejsca === 0
  // undefined = sprawdzamy, null = nie zapisany
  const [mojZapis, setMojZapis] = useState<MojZapis | null | undefined>()
  const [imie, setImie] = useState('')
  const [bladImienia, setBladImienia] = useState<string | undefined>()
  const [blad, setBlad] = useState('')
  const [komunikat, setKomunikat] = useState('')
  const [wysylanie, setWysylanie] = useState(false)

  useEffect(() => {
    let aktywny = true
    pobierzMojZapis(wydarzenie.id, uzytkownikId).then(
      (z) => aktywny && setMojZapis(z),
      (e) => aktywny && setBlad(komunikatZBledu(e)),
    )
    return () => {
      aktywny = false
    }
  }, [wydarzenie.id, uzytkownikId])

  async function zapisz(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const bladImie = sprawdzImie(imie)
    setBladImienia(bladImie)
    setBlad('')
    setKomunikat('')
    if (bladImie) return
    setWysylanie(true)
    try {
      const zapis = await zapiszSie(wydarzenie.id, imie)
      setMojZapis(zapis)
      setImie('')
      setKomunikat(
        zapis.pozycjaRezerwowa > 0
          ? `Dziękujemy, ${zapis.imie}! Wszystkie miejsca są zajęte, więc jesteś na liście rezerwowej (pozycja ${zapis.pozycjaRezerwowa}). Jeśli ktoś się wypisze, wejdziesz na jego miejsce.`
          : `Dziękujemy, ${zapis.imie}! Twoje miejsce jest zarezerwowane.`,
      )
    } catch (e) {
      setBlad(komunikatZBledu(e))
    } finally {
      setWysylanie(false)
      poZmianie()
    }
  }

  async function wypisz() {
    if (!mojZapis) return
    setBlad('')
    setKomunikat('')
    setWysylanie(true)
    try {
      await wypiszSie(mojZapis.id)
      setMojZapis(null)
      setKomunikat('Wypisano Cię z wydarzenia.')
    } catch (e) {
      setBlad(komunikatZBledu(e))
    } finally {
      setWysylanie(false)
      poZmianie()
    }
  }

  return (
    <section aria-labelledby="zapis-naglowek">
      <h2 id="zapis-naglowek">Twój zapis</h2>
      {komunikat && (
        <p className="komunikat" role="status">
          {komunikat}
        </p>
      )}
      {blad && (
        <p className="blad" role="alert">
          {blad}
        </p>
      )}

      {mojZapis === undefined && !blad && <p>Sprawdzam Twój zapis…</p>}

      {mojZapis && (
        <>
          {mojZapis.pozycjaRezerwowa > 0 ? (
            <p>
              Jesteś na liście rezerwowej jako <strong>{mojZapis.imie}</strong>{' '}
              (pozycja {mojZapis.pozycjaRezerwowa}, zapis z{' '}
              {formatujDzien(mojZapis.utworzono)}).
            </p>
          ) : (
            <p>
              Jesteś zapisany/a jako <strong>{mojZapis.imie}</strong> (zapis z{' '}
              {formatujDzien(mojZapis.utworzono)}).
            </p>
          )}
          <button type="button" onClick={wypisz} disabled={wysylanie}>
            Wypisz się
          </button>
        </>
      )}

      {mojZapis === null && (
        <form className="formularz" onSubmit={zapisz} noValidate>
          {brakMiejsc && (
            <p className="brak-miejsc">
              Wszystkie miejsca są zajęte. Możesz zapisać się na listę rezerwową.
            </p>
          )}
          <fieldset disabled={wysylanie}>
            <div className="pole">
              <label htmlFor="imie">Imię</label>
              <input
                id="imie"
                autoComplete="given-name"
                value={imie}
                onChange={(e) => setImie(e.target.value)}
                aria-invalid={bladImienia ? true : undefined}
                aria-describedby={bladImienia ? 'imie-blad' : undefined}
              />
              {bladImienia && (
                <p id="imie-blad" className="blad">
                  {bladImienia}
                </p>
              )}
            </div>
          </fieldset>
          <button type="submit" disabled={wysylanie}>
            {brakMiejsc ? 'Zapisz się na listę rezerwową' : 'Zapisz się'}
          </button>
        </form>
      )}
      {mojZapis === null && wolneMiejsca !== null && (
        <p>Zostało {wolneMiejsca} z {wydarzenie.limitMiejsc} miejsc</p>
      )}
    </section>
  )
}
