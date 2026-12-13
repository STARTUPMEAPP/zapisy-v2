import { render, screen } from '@testing-library/react'
import App from './App'
import { wydarzenie } from './wydarzenie'

test('wyświetla dane wydarzenia z pliku z danymi', () => {
  render(<App />)
  expect(
    screen.getByRole('heading', { name: 'Warsztaty z vibecodingu' }),
  ).toBeInTheDocument()
  expect(screen.getByText('14 marca 2027, godz. 18:00')).toBeInTheDocument()
  expect(screen.getByText('Biblioteka Miejska')).toBeInTheDocument()
  expect(screen.getByText('20')).toBeInTheDocument()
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
  expect(screen.getByText('35')).toBeInTheDocument()
})
