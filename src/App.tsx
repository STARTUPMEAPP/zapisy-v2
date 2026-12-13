import { wydarzenie as domyslneWydarzenie, type Wydarzenie } from './wydarzenie'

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
  return (
    <main>
      <h1>{wydarzenie.nazwa}</h1>
      <dl>
        <dt>Kiedy</dt>
        <dd>
          {formatujDate(wydarzenie.data)}, godz. {wydarzenie.godzina}
        </dd>
        <dt>Gdzie</dt>
        <dd>{wydarzenie.miejsce}</dd>
        <dt>Liczba miejsc</dt>
        <dd>{wydarzenie.liczbaMiejsc}</dd>
      </dl>
      <p>{wydarzenie.opis}</p>
    </main>
  )
}
