import { render, screen, within } from '@testing-library/react'
import { vi } from 'vitest'
import Organizator from './Organizator'
import { pobierzMojeWydarzeniaZZapisami, type WydarzenieZZapisami } from './dane'
import { useUzytkownik } from './useUzytkownik'
import { czyWidokOrganizatora } from './widok'

vi.mock('./supabase', () => ({ supabase: {} }))
vi.mock('./useUzytkownik', () => ({ useUzytkownik: vi.fn() }))
vi.mock('./dane', () => ({ pobierzMojeWydarzeniaZZapisami: vi.fn() }))

const organizator = { id: 'org1', email: 'org@example.com' }

function wydarzenie(
  zmiany: Partial<WydarzenieZZapisami> = {},
): WydarzenieZZapisami {
  return {
    id: 'w1',
    tytul: 'Warsztaty z vibecodingu',
    opis: '',
    miejsce: 'Biblioteka Miejska',
    data: '2027-03-14T18:00:00',
    limitMiejsc: 20,
    zapisy: [],
    ...zmiany,
  }
}

beforeEach(() => {
  vi.resetAllMocks()
})

test('osoba niezalogowana widzi tylko prośbę o zalogowanie', () => {
  vi.mocked(useUzytkownik).mockReturnValue(null)
  render(<Organizator />)
  expect(
    screen.getByText('Zaloguj się albo załóż konto, aby się zapisać.'),
  ).toBeInTheDocument()
  expect(pobierzMojeWydarzeniaZZapisami).not.toHaveBeenCalled()
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
})

test('uczestnik bez własnych wydarzeń widzi informację o tym', async () => {
  vi.mocked(useUzytkownik).mockReturnValue({ id: 'u1', email: 'ania@example.com' })
  vi.mocked(pobierzMojeWydarzeniaZZapisami).mockResolvedValue([])
  render(<Organizator />)
  expect(
    await screen.findByText('Nie organizujesz żadnych wydarzeń.'),
  ).toBeInTheDocument()
  expect(pobierzMojeWydarzeniaZZapisami).toHaveBeenCalledWith('u1')
})

test('organizator widzi listę zapisanych w kolejności zapisu i liczniki', async () => {
  vi.mocked(useUzytkownik).mockReturnValue(organizator)
  vi.mocked(pobierzMojeWydarzeniaZZapisami).mockResolvedValue([
    wydarzenie({
      zapisy: [
        { id: 'z1', imie: 'Ania', utworzono: '2026-12-10T09:00:00' },
        { id: 'z2', imie: 'Jan', utworzono: '2026-12-12T09:00:00' },
      ],
    }),
  ])
  render(<Organizator />)

  expect(
    await screen.findByRole('heading', { name: 'Warsztaty z vibecodingu' }),
  ).toBeInTheDocument()
  expect(screen.getByText('2 z 20')).toBeInTheDocument()
  expect(screen.getByText('18')).toBeInTheDocument()

  const wiersze = screen.getAllByRole('row').slice(1) // bez nagłówka
  expect(wiersze).toHaveLength(2)
  expect(within(wiersze[0]).getByText('Ania')).toBeInTheDocument()
  expect(within(wiersze[0]).getByText('10 grudnia 2026')).toBeInTheDocument()
  expect(within(wiersze[1]).getByText('Jan')).toBeInTheDocument()
})

test('wydarzenie bez zapisów pokazuje pustą listę', async () => {
  vi.mocked(useUzytkownik).mockReturnValue(organizator)
  vi.mocked(pobierzMojeWydarzeniaZZapisami).mockResolvedValue([wydarzenie()])
  render(<Organizator />)
  expect(
    await screen.findByText('Nikt się jeszcze nie zapisał.'),
  ).toBeInTheDocument()
  expect(screen.getByText('0 z 20')).toBeInTheDocument()
})

test('przy komplecie pokazuje 0 wolnych miejsc', async () => {
  vi.mocked(useUzytkownik).mockReturnValue(organizator)
  vi.mocked(pobierzMojeWydarzeniaZZapisami).mockResolvedValue([
    wydarzenie({
      limitMiejsc: 1,
      zapisy: [{ id: 'z1', imie: 'Ania', utworzono: '2026-12-10T09:00:00' }],
    }),
  ])
  render(<Organizator />)
  expect(await screen.findByText('1 z 1')).toBeInTheDocument()
  expect(screen.getByText('0')).toBeInTheDocument()
})

test('gdy baza nie odpowiada, pokazuje komunikat', async () => {
  vi.mocked(useUzytkownik).mockReturnValue(organizator)
  vi.mocked(pobierzMojeWydarzeniaZZapisami).mockRejectedValue(
    new Error('Coś poszło nie tak. Spróbuj ponownie.'),
  )
  render(<Organizator />)
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Nie udało się wczytać zapisów.',
  )
})

test('ma link powrotny do strony wydarzenia', () => {
  vi.mocked(useUzytkownik).mockReturnValue(null)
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
