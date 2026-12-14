import { useEffect, useState } from 'react'
import './App.css'
import { pobierzMojeWydarzeniaZZapisami, type WydarzenieZZapisami } from './dane'
import { formatujDateIGodzine, formatujDzien } from './format'
import { Logowanie, PasekKonta } from './Logowanie'
import { policzWolneMiejsca } from './miejsca'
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
            {zapisy.length} z {limitMiejsc}
          </dd>
        </div>
        <div>
          <dt>Wolne miejsca</dt>
          <dd>{wolneMiejsca}</dd>
        </div>
      </dl>

      <h3>Lista zapisanych</h3>
      {zapisy.length === 0 ? (
        <p>Nikt się jeszcze nie zapisał.</p>
      ) : (
        <table className="lista">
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
      )}
    </section>
  )
}
