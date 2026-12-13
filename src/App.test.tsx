import { fireEvent, render, screen } from '@testing-library/react'
import App from './App'
import { wydarzenie } from './wydarzenie'
import { wczytajZapisy } from './zapisy'

beforeEach(() => {
  localStorage.clear()
})

function wypelnij(imie: string, email: string) {
  fireEvent.change(screen.getByLabelText('Imię'), { target: { value: imie } })
  fireEvent.change(screen.getByLabelText('Adres e-mail'), {
    target: { value: email },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Zapisz się' }))
}

test('wyświetla dane wydarzenia z pliku z danymi', () => {
  render(<App />)
  expect(
    screen.getByRole('heading', { name: 'Warsztaty z vibecodingu' }),
  ).toBeInTheDocument()
  expect(screen.getByText('14 marca 2027, godz. 18:00')).toBeInTheDocument()
  expect(screen.getByText('Biblioteka Miejska')).toBeInTheDocument()
  expect(screen.getByText('20 z 20')).toBeInTheDocument()
  expect(screen.getByText(wydarzenie.opis)).toBeInTheDocument()
})

test('po zmianie danych strona pokazuje nowe wydarzenie', () => {
  render(
    <App
      wydarzenie={{
        nazwa: 'Spotkanie autorskie',
        data: '2027-01-05',
        godzina: '17:30',
        miejsce: 'Dom Kultury',
        opis: 'Rozmowa z autorką.',
        liczbaMiejsc: 35,
      }}
    />,
  )
  expect(
    screen.getByRole('heading', { name: 'Spotkanie autorskie' }),
  ).toBeInTheDocument()
  expect(screen.getByText('5 stycznia 2027, godz. 17:30')).toBeInTheDocument()
  expect(screen.getByText('Dom Kultury')).toBeInTheDocument()
  expect(screen.getByText('35 z 35')).toBeInTheDocument()
})

test('pokazuje błędy, gdy pola są puste', () => {
  render(<App />)
  wypelnij('', '')
  expect(screen.getByText('Podaj imię.')).toBeInTheDocument()
  expect(screen.getByText('Podaj adres e-mail.')).toBeInTheDocument()
  expect(wczytajZapisy()).toEqual([])
})

test('pokazuje błąd przy niepoprawnym adresie e-mail', () => {
  render(<App />)
  wypelnij('Ania', 'ania-bez-malpy')
  expect(
    screen.getByText('Podaj poprawny adres e-mail, np. jan@example.com.'),
  ).toBeInTheDocument()
  expect(wczytajZapisy()).toEqual([])
})

test('zapisuje osobę, pokazuje komunikat i zmniejsza liczbę wolnych miejsc', () => {
  render(<App />)
  wypelnij('Ania', 'ania@example.com')
  expect(screen.getByRole('status')).toHaveTextContent(
    'Dziękujemy, Ania! Twoje miejsce jest zarezerwowane.',
  )
  expect(screen.getByText('19 z 20')).toBeInTheDocument()
  expect(wczytajZapisy()).toEqual([
    { imie: 'Ania', email: 'ania@example.com' },
  ])
  expect(screen.getByLabelText('Imię')).toHaveValue('')
})

test('nie pozwala zapisać dwa razy tego samego adresu e-mail', () => {
  render(<App />)
  wypelnij('Ania', 'ania@example.com')
  wypelnij('Ania', 'ANIA@example.com')
  expect(
    screen.getByText('Ten adres e-mail jest już zapisany.'),
  ).toBeInTheDocument()
  expect(wczytajZapisy()).toHaveLength(1)
})

test('zapisy zostają po ponownym otwarciu strony', () => {
  const { unmount } = render(<App />)
  wypelnij('Ania', 'ania@example.com')
  unmount()
  render(<App />)
  expect(screen.getByText('19 z 20')).toBeInTheDocument()
})

test('gdy miejsca się skończą, zamiast przycisku pokazuje „Brak miejsc”', () => {
  render(<App wydarzenie={{ ...wydarzenie, liczbaMiejsc: 1 }} />)
  wypelnij('Ania', 'ania@example.com')
  expect(screen.getByText('Brak miejsc')).toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: 'Zapisz się' }),
  ).not.toBeInTheDocument()
  expect(screen.getByLabelText('Imię')).toBeDisabled()
})
