// Scenariusz z pliku scenariusz-testu.md:
// logowanie → zapis → potwierdzenie → odświeżenie → zapis nadal widoczny.
//
// Wymaga: uruchomionej aplikacji (npm run dev), lokalnego Supabase
// i zmiennych E2E_EMAIL oraz E2E_HASLO w .env.local.
import { test, expect, type Page } from '@playwright/test'

const IMIE = 'Tester E2E'

function daneKonta() {
  const email = process.env.E2E_EMAIL
  const haslo = process.env.E2E_HASLO
  if (!email || !haslo) {
    throw new Error('Brak E2E_EMAIL lub E2E_HASLO w pliku .env.local.')
  }
  return { email, haslo }
}

function sekcjaZapisu(page: Page) {
  return page.getByRole('region', { name: 'Twój zapis' })
}

// Jeśli konto zostało zapisane wcześniej (np. przy poprzednim uruchomieniu),
// wypisujemy je, żeby test zawsze zaczynał od tego samego stanu.
async function wypiszJesliZapisany(page: Page) {
  const sekcja = sekcjaZapisu(page)
  const wypisz = sekcja.getByRole('button', { name: 'Wypisz się' })
  const formularz = sekcja.getByRole('button', { name: 'Zapisz się' })
  await expect(wypisz.or(formularz)).toBeVisible()
  if (await wypisz.isVisible()) {
    await wypisz.click()
    await expect(sekcja.getByRole('status')).toHaveText('Wypisano Cię z wydarzenia.')
  }
}

test.beforeAll(async ({ request, baseURL }) => {
  try {
    await request.get(baseURL!)
  } catch {
    throw new Error(
      `Aplikacja nie odpowiada pod ${baseURL}. Uruchom najpierw "npm run dev" w drugim oknie terminala.`,
    )
  }
})

test.afterEach(async ({ page }) => {
  // Sprzątanie: nie zajmujemy miejsca w wydarzeniu po teście.
  if (await sekcjaZapisu(page).isVisible()) {
    await wypiszJesliZapisany(page)
  }
})

test('uczestnik zapisuje się, a zapis zostaje po odświeżeniu strony', async ({ page }) => {
  const { email, haslo } = daneKonta()

  await test.step('1. Logowanie kontem testowym', async () => {
    await page.goto('/')
    await page.getByLabel('Adres e-mail').fill(email)
    await page.getByLabel('Hasło').fill(haslo)
    await page.getByRole('button', { name: 'Zaloguj się' }).click()
    await expect(page.getByRole('heading', { name: 'Twój zapis' })).toBeVisible()
    await wypiszJesliZapisany(page)
  })

  await test.step('2. Zapis na wydarzenie testowe', async () => {
    const sekcja = sekcjaZapisu(page)
    await sekcja.getByLabel('Imię').fill(IMIE)
    await sekcja.getByRole('button', { name: 'Zapisz się' }).click()
  })

  await test.step('3. Potwierdzenie zapisu', async () => {
    await expect(sekcjaZapisu(page).getByRole('status')).toHaveText(
      `Dziękujemy, ${IMIE}! Twoje miejsce jest zarezerwowane.`,
    )
  })

  await test.step('4. Odświeżenie strony – zapis nadal widoczny', async () => {
    await page.reload()
    const sekcja = sekcjaZapisu(page)
    await expect(sekcja).toContainText(`Jesteś zapisany/a jako ${IMIE}`)
    await expect(sekcja.getByRole('button', { name: 'Wypisz się' })).toBeVisible()
  })
})
