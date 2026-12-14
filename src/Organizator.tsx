import { useEffect, useState } from 'react'
import './App.css'
import {
  pobierzMojeWydarzeniaZZapisami,
  type WydarzenieZZapisami,
  type Zapis,
} from './dane'
import { formatujDateIGodzine, formatujDzien } from './format'
import { Logowanie, PasekKonta } from './Logowanie'
import { podzielNaListy, policzWolneMiejsca } from './miejsca'
import { useUzytkownik } from './useUzytkownik'

export default function Organizator() {
  const uzytkownik = useUzytkownik()

  return (
    <main>
      {uzytkownik && <PasekKonta uzytkownik={uzytkownik} />}
      <h1>Panel organizatora</h1>
      {uzytkownik === undefined && <p>Wczytywanie…</p>}
      {uzytkownik === null && <Logowanie />}
      {uzytkownik && <ListaWydarzen key={uzytkownik.id} organizatorId={uzytkownik.id} />}
      <p>
        <a href="/">Wróć do strony wydarzenia</a>
      </p>
    </main>
  )
}

function ListaWydarzen({ organizatorId }: { organizatorId: string }) {
  const [wydarzenia, setWydarzenia] = useState<WydarzenieZZapisami[] | undefined>()
  const [blad, setBlad] = useState('')

  useEffect(() => {
    let aktywny = true
    pobierzMojeWydarzeniaZZapisami(organizatorId).then(
      (w) => aktywny && setWydarzenia(w),
      (e) =>
        aktywny &&
        setBlad(e instanceof Error ? e.message : 'Coś poszło nie tak.'),
    )
    return () => {
      aktywny = false
    }
  }, [organizatorId])

  if (blad) {
    return (
      <p className="blad" role="alert">
        Nie udało się wczytać zapisów. {blad}
      </p>
    )
  }
  if (wydarzenia === undefined) return <p>Wczytywanie…</p>
  if (wydarzenia.length === 0) {
    return <p>Nie organizujesz żadnych wydarzeń.</p>
  }

  return (
    <>
      {wydarzenia.map((w) => (
        <Wydarzenie key={w.id} wydarzenie={w} />
      ))}
    </>
  )
}

function Wydarzenie({ wydarzenie }: { wydarzenie: WydarzenieZZapisami }) {
  const { zapisy, limitMiejsc } = wydarzenie
  const { glowna, rezerwowa } = podzielNaListy(zapisy, limitMiejsc)
  const wolneMiejsca = policzWolneMiejsca(limitMiejsc, zapisy.length)
  const naglowekId = `wydarzenie-${wydarzenie.id}`

  return (
    <section aria-labelledby={naglowekId}>
      <h2 id={naglowekId}>{wydarzenie.tytul}</h2>
      <p>{formatujDateIGodzine(wydarzenie.data)}</p>
      <dl className="szczegoly">
        <div>
          <dt>Zapisanych osób</dt>
          <dd>
            {glowna.length} z {limitMiejsc}
          </dd>
        </div>
        <div>
          <dt>Wolne miejsca</dt>
          <dd>{wolneMiejsca}</dd>
        </div>
        <div>
          <dt>Na liście rezerwowej</dt>
          <dd>{rezerwowa.length}</dd>
        </div>
      </dl>

      <h3>Lista zapisanych</h3>
      {glowna.length === 0 ? (
        <p>Nikt się jeszcze nie zapisał.</p>
      ) : (
        <TabelaZapisow zapisy={glowna} opis="Lista zapisanych" />
      )}

      {rezerwowa.length > 0 && (
        <>
          <h3>Lista rezerwowa</h3>
          <p>
            Gdy ktoś z listy zapisanych się wypisze, jego miejsce zajmuje pierwsza
            osoba z listy rezerwowej.
          </p>
          <TabelaZapisow zapisy={rezerwowa} opis="Lista rezerwowa" />
        </>
      )}
    </section>
  )
}

function TabelaZapisow({ zapisy, opis }: { zapisy: Zapis[]; opis: string }) {
  return (
    <table className="lista" aria-label={opis}>
      <thead>
        <tr>
          <th scope="col">Nr</th>
          <th scope="col">Imię</th>
          <th scope="col">Data zapisu</th>
        </tr>
      </thead>
      <tbody>
        {zapisy.map((zapis, i) => (
          <tr key={zapis.id}>
            <td>{i + 1}</td>
            <td>{zapis.imie}</td>
            <td>{formatujDzien(zapis.utworzono)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
