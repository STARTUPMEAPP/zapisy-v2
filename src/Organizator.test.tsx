import { act, render, screen, within } from '@testing-library/react'
import Organizator from './Organizator'
import { wydarzenie } from './wydarzenie'
import { zapiszZapisy } from './zapisy'
import { czyWidokOrganizatora } from './widok'

beforeEach(() => {
  localStorage.clear()
})

test('bez zapisów pokazuje licznik 0 i informację o pustej liście', () => {
  render(<Organizator />)
  expect(
    screen.getByRole('heading', { name: 'Panel organizatora' }),
  ).toBeInTheDocument()
  expect(screen.getByText(wydarzenie.nazwa)).toBeInTheDocument()
  expect(screen.getByText('0 z 20')).toBeInTheDocument()
  expect(screen.getByText('Nikt się jeszcze nie zapisał.')).toBeInTheDocument()
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
})

test('pokazuje listę zapisanych osób w kolejności zapisu i licznik', () => {
  zapiszZapisy([
    { imie: 'Ania', email: 'ania@example.com' },
    { imie: 'Jan', email: 'jan@example.com' },
  ])
  render(<Organizator />)

  expect(screen.getByText('2 z 20')).toBeInTheDocument()
  expect(screen.getByText('18')).toBeInTheDocument()

  const wiersze = screen.getAllByRole('row').slice(1) // bez nagłówka
  expect(wiersze).toHaveLength(2)
  expect(within(wiersze[0]).getByText('Ania')).toBeInTheDocument()
  expect(within(wiersze[0]).getByText('ania@example.com')).toBeInTheDocument()
  expect(within(wiersze[1]).getByText('Jan')).toBeInTheDocument()
  expect(within(wiersze[1]).getByText('jan@example.com')).toBeInTheDocument()
})

test('przy komplecie pokazuje 0 wolnych miejsc', () => {
  zapiszZapisy([{ imie: 'Ania', email: 'ania@example.com' }])
  render(<Organizator wydarzenie={{ ...wydarzenie, liczbaMiejsc: 1 }} />)
  expect(screen.getByText('1 z 1')).toBeInTheDocument()
  expect(screen.getByText('0')).toBeInTheDocument()
})

test('odświeża listę, gdy ktoś zapisze się w innej karcie', () => {
  render(<Organizator />)
  expect(screen.getByText('0 z 20')).toBeInTheDocument()

  act(() => {
    zapiszZapisy([{ imie: 'Ania', email: 'ania@example.com' }])
    window.dispatchEvent(new StorageEvent('storage', { key: 'zapisy' }))
  })

  expect(screen.getByText('1 z 20')).toBeInTheDocument()
  expect(screen.getByText('Ania')).toBeInTheDocument()
})

test('ma link powrotny do strony wydarzenia', () => {
  render(<Organizator />)
  expect(
    screen.getByRole('link', { name: 'Wróć do strony wydarzenia' }),
  ).toHaveAttribute('href', '/')
})

describe('wybór widoku po adresie', () => {
  test.each(['/organizator', '/organizator/'])(
    'adres "%s" otwiera panel organizatora',
    (sciezka) => {
      expect(czyWidokOrganizatora(sciezka)).toBe(true)
    },
  )

  test.each(['/', '/inny', '/organizatorzy', '/organizator/cos'])(
    'adres "%s" otwiera stronę wydarzenia',
    (sciezka) => {
      expect(czyWidokOrganizatora(sciezka)).toBe(false)
    },
  )
})
