import { useEffect, useState } from 'react'
import './App.css'
import { wydarzenie as domyslneWydarzenie, type Wydarzenie } from './wydarzenie'
import { wczytajZapisy, type Zapis } from './zapisy'

export default function Organizator({
  wydarzenie = domyslneWydarzenie,
}: {
  wydarzenie?: Wydarzenie
}) {
  const [zapisy, setZapisy] = useState<Zapis[]>(wczytajZapisy)

  // Odśwież listę, gdy ktoś zapisze się w innej karcie tej samej przeglądarki.
  useEffect(() => {
    const odswiez = () => setZapisy(wczytajZapisy())
    window.addEventListener('storage', odswiez)
    return () => window.removeEventListener('storage', odswiez)
  }, [])

  const wolneMiejsca = Math.max(wydarzenie.liczbaMiejsc - zapisy.length, 0)

  return (
    <main>
      <h1>Panel organizatora</h1>
      <p>{wydarzenie.nazwa}</p>

      <dl className="szczegoly">
        <div>
          <dt>Zapisanych osób</dt>
          <dd>
            {zapisy.length} z {wydarzenie.liczbaMiejsc}
          </dd>
        </div>
        <div>
          <dt>Wolne miejsca</dt>
          <dd>{wolneMiejsca}</dd>
        </div>
      </dl>

      <h2>Lista zapisanych</h2>
      {zapisy.length === 0 ? (
        <p>Nikt się jeszcze nie zapisał.</p>
      ) : (
        <table className="lista">
          <thead>
            <tr>
              <th scope="col">Nr</th>
              <th scope="col">Imię</th>
              <th scope="col">Adres e-mail</th>
            </tr>
          </thead>
          <tbody>
            {zapisy.map((zapis, i) => (
              <tr key={zapis.email}>
                <td>{i + 1}</td>
                <td>{zapis.imie}</td>
                <td>{zapis.email}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <p>
        <a href="/">Wróć do strony wydarzenia</a>
      </p>
    </main>
  )
}
