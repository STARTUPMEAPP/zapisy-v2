// Scenariusz z pliku scenariusz-testu.md:
// logowanie → zapis → potwierdzenie → odświeżenie → zapis nadal widoczny.
//
// Wymaga: uruchomionej aplikacji (npm run dev), lokalnego Supabase
// i zmiennych E2E_EMAIL oraz E2E_HASLO w .env.local.
import { test, expect, type Page } from '@playwright/test'
import { usunZapisyKontaTestowego } from './sprzatanie'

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

test.beforeAll(async ({ request, baseURL }) => {
  try {
    await request.get(baseURL!)
  } catch {
    throw new Error(
      `Aplikacja nie odpowiada pod ${baseURL}. Uruchom najpierw "npm run dev" w drugim oknie terminala.`,
    )
  }
})

// Czysty stan na start (np. po teście, który padł w połowie)…
test.beforeEach(async () => {
  const { email, haslo } = daneKonta()
  await usunZapisyKontaTestowego(email, haslo)
})

// …i sprzątanie na koniec, także gdy test się nie udał.
test.afterEach(async () => {
  const { email, haslo } = daneKonta()
  await usunZapisyKontaTestowego(email, haslo)
})

test('uczestnik zapisuje się, a zapis zostaje po odświeżeniu strony', async ({ page }) => {
  const { email, haslo } = daneKonta()

  await test.step('1. Logowanie kontem testowym', async () => {
    await page.goto('/')
    await page.getByLabel('Adres e-mail').fill(email)
    await page.getByLabel('Hasło').fill(haslo)
    await page.getByRole('button', { name: 'Zaloguj się' }).click()
    await expect(page.getByRole('heading', { name: 'Twój zapis' })).toBeVisible()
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
