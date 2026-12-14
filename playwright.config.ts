import { existsSync } from 'node:fs'
import path from 'node:path'
import { defineConfig, devices } from '@playwright/test'

// Dane konta testowego (E2E_EMAIL, E2E_HASLO) czytamy z .env.local –
// ten plik nie trafia do repozytorium. Wbudowane w Node, bez pakietu dotenv.
const plikEnv = path.join(import.meta.dirname, '.env.local')
if (existsSync(plikEnv)) {
  process.loadEnvFile(plikEnv)
}

// Aplikację uruchamiasz sam w drugim oknie terminala (npm run dev),
// dlatego nie ma tu sekcji webServer.
export default defineConfig({
  testDir: './tests',
  // Inna końcówka niż .test/.spec, żeby Vitest (npm test) nie brał tych plików.
  testMatch: '**/*.e2e.ts',
  // Jedno konto testowe = testy po kolei, nie równolegle.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})
