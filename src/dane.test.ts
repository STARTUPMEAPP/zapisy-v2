import { vi } from 'vitest'
import { komunikatBleduBazy } from './dane'

vi.mock('./supabase', () => ({ supabase: {} }))

describe('komunikaty błędów bazy po polsku', () => {
  test('podwójny zapis', () => {
    expect(komunikatBleduBazy({ code: '23505', message: 'duplicate key' })).toBe(
      'Jesteś już zapisany/a na to wydarzenie.',
    )
  })

  test('brak wolnych miejsc (limit pilnowany przez bazę)', () => {
    expect(
      komunikatBleduBazy({ code: 'P0001', message: 'Brak wolnych miejsc.' }),
    ).toBe('Brak wolnych miejsc.')
  })

  test('brak uprawnień (zasady RLS)', () => {
    expect(komunikatBleduBazy({ code: '42501', message: 'permission denied' })).toBe(
      'Nie masz uprawnień do tej operacji.',
    )
  })

  test('inny błąd nie pokazuje technicznych szczegółów', () => {
    expect(komunikatBleduBazy({ code: 'XX000', message: 'internal' })).toBe(
      'Coś poszło nie tak. Spróbuj ponownie.',
    )
  })
})
