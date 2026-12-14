import { fireEvent, render, screen } from '@testing-library/react'
import { vi } from 'vitest'
import App from './App'
import {
  pobierzMojZapis,
  pobierzNajblizszeWydarzenie,
  pobierzWolneMiejsca,
  wypiszSie,
  zapiszSie,
  type Wydarzenie,
} from './dane'
import { useUzytkownik } from './useUzytkownik'

vi.mock('./supabase', () => ({ supabase: {} }))
vi.mock('./useUzytkownik', () => ({ useUzytkownik: vi.fn() }))
vi.mock('./dane', () => ({
  pobierzNajblizszeWydarzenie: vi.fn(),
  pobierzWolneMiejsca: vi.fn(),
  pobierzMojZapis: vi.fn(),
  zapiszSie: vi.fn(),
  wypiszSie: vi.fn(),
}))

const wydarzenie: Wydarzenie = {
  id: 'w1',
  tytul: 'Warsztaty z vibecodingu',
  opis: 'Praktyczne warsztaty z AI.',
  miejsce: 'Biblioteka Miejska',
  // Bez strefy czasowej = czas lokalny, więc wynik nie zależy od komputera.
  data: '2027-03-14T18:00:00',
  limitMiejsc: 20,
}

const ania = { id: 'u1', email: 'ania@example.com' }

// Zapis na liście głównej (pozycjaRezerwowa 0 = ma miejsce).
const zapisAni = {
  id: 'z1',
  imie: 'Ania',
  utworzono: '2026-12-13T10:00:00',
  pozycjaRezerwowa: 0,
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(pobierzNajblizszeWydarzenie).mockResolvedValue(wydarzenie)
  vi.mocked(pobierzWolneMiejsca).mockResolvedValue(20)
  vi.mocked(pobierzMojZapis).mockResolvedValue(null)
})

describe('osoba niezalogowana', () => {
  beforeEach(() => {
    vi.mocked(useUzytkownik).mockReturnValue(null)
  })

  test('widzi opis wydarzenia i liczbę wolnych miejsc', async () => {
    render(<App />)
    expect(
      await screen.findByRole('heading', { name: 'Warsztaty z vibecodingu' }),
    ).toBeInTheDocument()
    expect(screen.getByText('14 marca 2027, godz. 18:00')).toBeInTheDocument()
    expect(screen.getByText('Biblioteka Miejska')).toBeInTheDocument()
    expect(screen.getByText('Praktyczne warsztaty z AI.')).toBeInTheDocument()
    expect(await screen.findByText('20 z 20')).toBeInTheDocument()
  })

  test('zamiast formularza zapisu widzi logowanie', async () => {
    render(<App />)
    expect(
      await screen.findByText('Zaloguj się albo załóż konto, aby się zapisać.'),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Imię')).not.toBeInTheDocument()
    expect(pobierzMojZapis).not.toHaveBeenCalled()
  })
})

describe('zalogowany uczestnik', () => {
  beforeEach(() => {
    vi.mocked(useUzytkownik).mockReturnValue(ania)
  })

  test('widzi swój e-mail i przycisk wylogowania', async () => {
    render(<App />)
    expect(await screen.findByText('ania@example.com')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Wyloguj się' })).toBeInTheDocument()
  })

  test('nie wysyła zapisu bez imienia', async () => {
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Zapisz się' }))
    expect(screen.getByText('Podaj imię.')).toBeInTheDocument()
    expect(zapiszSie).not.toHaveBeenCalled()
  })

  test('widzi licznik miejsc przed zapisem i po wypisaniu się', async () => {
    vi.mocked(pobierzWolneMiejsca)
      .mockResolvedValueOnce(5)
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(5)
    vi.mocked(zapiszSie).mockResolvedValue(zapisAni)
    vi.mocked(wypiszSie).mockResolvedValue()
    render(<App />)

    expect(await screen.findByText('Zostało 5 z 20 miejsc')).toBeVisible()
    fireEvent.change(screen.getByLabelText('Imię'), { target: { value: 'Ania' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz się' }))

    expect(await screen.findByText('4 z 20')).toBeVisible()
    expect(screen.queryByText(/Zostało/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Wypisz się' }))

    expect(await screen.findByText('Zostało 5 z 20 miejsc')).toBeVisible()
  })

  test('zapisuje się i widzi potwierdzenie', async () => {
    vi.mocked(zapiszSie).mockResolvedValue(zapisAni)
    render(<App />)
    fireEvent.change(await screen.findByLabelText('Imię'), {
      target: { value: ' Ania ' },
    })
    vi.mocked(pobierzWolneMiejsca).mockResolvedValue(19)
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz się' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Dziękujemy, Ania! Twoje miejsce jest zarezerwowane.',
    )
    expect(zapiszSie).toHaveBeenCalledWith('w1', ' Ania ')
    expect(screen.getByText(/zapis z 13 grudnia 2026/)).toBeInTheDocument()
    expect(await screen.findByText('19 z 20')).toBeInTheDocument()
  })

  test('już zapisany widzi swój zapis i może się wypisać', async () => {
    vi.mocked(pobierzMojZapis).mockResolvedValue(zapisAni)
    vi.mocked(wypiszSie).mockResolvedValue()
    render(<App />)
    expect(await screen.findByText('Ania')).toBeInTheDocument()
    expect(pobierzMojZapis).toHaveBeenCalledWith('w1', 'u1')

    fireEvent.click(screen.getByRole('button', { name: 'Wypisz się' }))
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Wypisano Cię z wydarzenia.',
    )
    expect(wypiszSie).toHaveBeenCalledWith('z1')
    expect(screen.getByLabelText('Imię')).toBeInTheDocument()
  })

  test('gdy brak miejsc, może zapisać się na listę rezerwową', async () => {
    vi.mocked(pobierzWolneMiejsca).mockResolvedValue(0)
    render(<App />)
    expect(
      await screen.findByText(
        'Wszystkie miejsca są zajęte. Możesz zapisać się na listę rezerwową.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('0 z 20')).toBeInTheDocument()
    expect(screen.getByLabelText('Imię')).toBeEnabled()
    expect(
      screen.getByRole('button', { name: 'Zapisz się na listę rezerwową' }),
    ).toBeEnabled()
  })

  test('po zapisie przy komplecie trafia na listę rezerwową i widzi swoją pozycję', async () => {
    vi.mocked(pobierzWolneMiejsca).mockResolvedValue(0)
    vi.mocked(zapiszSie).mockResolvedValue({
      ...zapisAni,
      pozycjaRezerwowa: 3,
    })
    render(<App />)
    fireEvent.change(await screen.findByLabelText('Imię'), {
      target: { value: 'Ania' },
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Zapisz się na listę rezerwową' }),
    )
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Dziękujemy, Ania! Wszystkie miejsca są zajęte, więc jesteś na liście rezerwowej (pozycja 3).',
    )
    expect(screen.getByText(/Jesteś na liście rezerwowej jako/)).toHaveTextContent(
      'Jesteś na liście rezerwowej jako Ania (pozycja 3, zapis z 13 grudnia 2026).',
    )
    expect(screen.getByRole('button', { name: 'Wypisz się' })).toBeInTheDocument()
  })

  test('osoba z listy rezerwowej po wejściu na stronę widzi swoją pozycję', async () => {
    vi.mocked(pobierzMojZapis).mockResolvedValue({ ...zapisAni, pozycjaRezerwowa: 1 })
    render(<App />)
    expect(
      await screen.findByText(/Jesteś na liście rezerwowej jako/),
    ).toHaveTextContent('(pozycja 1, zapis z 13 grudnia 2026)')
  })

  test('pokazuje błąd z bazy', async () => {
    vi.mocked(zapiszSie).mockRejectedValue(
      new Error('Coś poszło nie tak. Spróbuj ponownie.'),
    )
    render(<App />)
    fireEvent.change(await screen.findByLabelText('Imię'), {
      target: { value: 'Ania' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz się' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Coś poszło nie tak. Spróbuj ponownie.',
    )
  })
})

test('gdy nie ma zaplanowanych wydarzeń, mówi o tym', async () => {
  vi.mocked(useUzytkownik).mockReturnValue(null)
  vi.mocked(pobierzNajblizszeWydarzenie).mockResolvedValue(null)
  render(<App />)
  expect(
    await screen.findByText('Nie ma teraz zaplanowanych wydarzeń.'),
  ).toBeInTheDocument()
})

test('gdy baza nie odpowiada, pokazuje komunikat', async () => {
  vi.mocked(useUzytkownik).mockReturnValue(null)
  vi.mocked(pobierzNajblizszeWydarzenie).mockRejectedValue(
    new Error('Coś poszło nie tak. Spróbuj ponownie.'),
  )
  render(<App />)
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Nie udało się wczytać wydarzenia.',
  )
})
