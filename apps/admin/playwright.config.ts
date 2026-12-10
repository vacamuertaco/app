import { defineConfig, devices } from "@playwright/test";

/**
 * Pruebas de punta a punta del BackOffice. Corren en CI contra Supabase local y `next start` de
 * @vm/admin en el puerto 3001 (ver el job «e2e» de .github/workflows/ci.yml). No tocan staging ni
 * producción.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    baseURL: process.env.E2E_ADMIN_URL ?? "http://localhost:3001",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "es-AR",
    timezoneId: "America/Argentina/Buenos_Aires",
  },
  projects: [{ name: "escritorio", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
});
