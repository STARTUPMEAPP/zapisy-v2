import { fireEvent, render, screen } from '@testing-library/react'
import { vi } from 'vitest'
import { Logowanie, PasekKonta } from './Logowanie'
import { komunikatBleduLogowania, wyloguj, zaloguj, zarejestruj } from './konto'
import { sprawdzDaneLogowania, sprawdzImie } from './walidacja'

vi.mock('./konto', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./konto')>()),
  zaloguj: vi.fn(),
  zarejestruj: vi.fn(),
  wyloguj: vi.fn(),
}))
// Prawdziwe połączenie z bazą nie jest potrzebne w testach.
vi.mock('./supabase', () => ({ supabase: {} }))

beforeEach(() => {
  vi.mocked(zaloguj).mockReset()
  vi.mocked(zarejestruj).mockReset()
  vi.mocked(wyloguj).mockReset()
})

function wypelnij(email: string, haslo: string, przycisk: string) {
  fireEvent.change(screen.getByLabelText('Adres e-mail'), {
    target: { value: email },
  })
  fireEvent.change(screen.getByLabelText('Hasło'), { target: { value: haslo } })
  fireEvent.click(screen.getByRole('button', { name: przycisk }))
}

test('pokazuje błędy i nie wysyła pustego formularza', () => {
  render(<Logowanie />)
  wypelnij('', '', 'Zaloguj się')
  expect(screen.getByText('Podaj adres e-mail.')).toBeInTheDocument()
  expect(screen.getByText('Podaj hasło.')).toBeInTheDocument()
  expect(zaloguj).not.toHaveBeenCalled()
})

test('loguje poprawnymi danymi', async () => {
  vi.mocked(zaloguj).mockResolvedValue(null)
  render(<Logowanie />)
  wypelnij('ania@example.com', 'tajne123', 'Zaloguj się')
  expect(zaloguj).toHaveBeenCalledWith('ania@example.com', 'tajne123')
  await screen.findByRole('button', { name: 'Zaloguj się' })
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('pokazuje komunikat, gdy hasło jest złe', async () => {
  vi.mocked(zaloguj).mockResolvedValue('Nieprawidłowy adres e-mail lub hasło.')
  render(<Logowanie />)
  wypelnij('ania@example.com', 'zle-haslo', 'Zaloguj się')
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Nieprawidłowy adres e-mail lub hasło.',
  )
})

test('po rejestracji prosi o potwierdzenie adresu e-mail', async () => {
  vi.mocked(zarejestruj).mockResolvedValue({ blad: null, potwierdzEmail: true })
  render(<Logowanie />)
  fireEvent.click(screen.getByRole('button', { name: 'Nie masz konta? Załóż je' }))
  wypelnij('ania@example.com', 'tajne123', 'Załóż konto')
  expect(zarejestruj).toHaveBeenCalledWith('ania@example.com', 'tajne123')
  expect(await screen.findByRole('status')).toHaveTextContent(
    'Sprawdź skrzynkę e-mail',
  )
  // Wraca do logowania, żeby po potwierdzeniu od razu się zalogować.
  expect(
    screen.getByRole('heading', { name: 'Zaloguj się' }),
  ).toBeInTheDocument()
})

test('pokazuje błąd przy połączeniu', async () => {
  vi.mocked(zaloguj).mockRejectedValue(new Error('offline'))
  render(<Logowanie />)
  wypelnij('ania@example.com', 'tajne123', 'Zaloguj się')
  expect(await screen.findByRole('alert')).toHaveTextContent('Brak połączenia')
})

test('pasek konta pokazuje e-mail i wylogowuje', () => {
  render(<PasekKonta uzytkownik={{ id: 'u1', email: 'ania@example.com' }} />)
  expect(screen.getByText('ania@example.com')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Wyloguj się' }))
  expect(wyloguj).toHaveBeenCalled()
})

describe('komunikaty błędów logowania po polsku', () => {
  test.each([
    ['invalid_credentials', 'Nieprawidłowy adres e-mail lub hasło.'],
    ['user_already_exists', 'Konto z tym adresem e-mail już istnieje. Zaloguj się.'],
    ['nieznany_kod', 'Coś poszło nie tak. Spróbuj ponownie.'],
  ])('kod %s', (kod, komunikat) => {
    expect(komunikatBleduLogowania(kod)).toBe(komunikat)
  })
})

describe('walidacja', () => {
  test.each(['ania@example.com', ' jan.kowalski@poczta.pl '])(
    'przyjmuje adres "%s"',
    (email) => {
      expect(sprawdzDaneLogowania(email, 'tajne123')).toEqual({})
    },
  )

  test.each(['ania', 'ania@', 'ania@example', 'an ia@example.com'])(
    'odrzuca adres "%s"',
    (email) => {
      expect(sprawdzDaneLogowania(email, 'tajne123').email).toBe(
        'Podaj poprawny adres e-mail, np. jan@example.com.',
      )
    },
  )

  test('wymaga hasła o długości co najmniej 6 znaków', () => {
    expect(sprawdzDaneLogowania('a@b.pl', '12345').haslo).toBe(
      'Hasło musi mieć co najmniej 6 znaków.',
    )
  })

  test('imię nie może być puste ani zbyt długie', () => {
    expect(sprawdzImie('   ')).toBe('Podaj imię.')
    expect(sprawdzImie('x'.repeat(101))).toBe('Imię może mieć najwyżej 100 znaków.')
    expect(sprawdzImie(' Ania ')).toBeUndefined()
  })
})
