import { sprawdzFormularz, type Zapis } from './zapisy'

const BLAD_FORMATU = 'Podaj poprawny adres e-mail, np. jan@example.com.'

describe('walidacja adresu e-mail', () => {
  test.each([
    'ania@example.com',
    'jan.kowalski@poczta.pl',
    'ania+warsztaty@sub.domena.com.pl',
    'ANIA@EXAMPLE.COM',
    '  ania@example.com  ',
  ])('przyjmuje poprawny adres: "%s"', (email) => {
    expect(sprawdzFormularz('Ania', email, []).email).toBeUndefined()
  })

  test.each([
    'ania',
    'aniaexample.com',
    'ania@',
    '@example.com',
    'ania@example',
    'ania@example.',
    'ania@.com',
    'ania@@example.com',
    'ania kowalska@example.com',
    'ania@exa mple.com',
  ])('odrzuca niepoprawny adres: "%s"', (email) => {
    expect(sprawdzFormularz('Ania', email, []).email).toBe(BLAD_FORMATU)
  })

  test.each(['', '   '])('wymaga adresu (pusty: "%s")', (email) => {
    expect(sprawdzFormularz('Ania', email, []).email).toBe(
      'Podaj adres e-mail.',
    )
  })

  test('odrzuca adres, który jest już zapisany (bez względu na wielkość liter i spacje)', () => {
    const zapisy: Zapis[] = [{ imie: 'Ania', email: 'ania@example.com' }]
    expect(sprawdzFormularz('Ania', '  Ania@Example.COM ', zapisy).email).toBe(
      'Ten adres e-mail jest już zapisany.',
    )
  })

  test('przyjmuje inny adres, gdy ktoś jest już zapisany', () => {
    const zapisy: Zapis[] = [{ imie: 'Ania', email: 'ania@example.com' }]
    expect(
      sprawdzFormularz('Jan', 'jan@example.com', zapisy).email,
    ).toBeUndefined()
  })
})
