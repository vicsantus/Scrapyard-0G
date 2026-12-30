import { defineConfig, devices } from '@playwright/test';

const CI = !!process.env.CI;
const URL = 'http://localhost:4173/Scrapyard-0G/';
/** Offline, atualização e toque: o Playwright só controla Service Worker e dedos no Chromium. */
const onlyChrome = /chrome\.spec\.ts/;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: CI,
  timeout: CI ? 120_000 : 30_000, // sem placa de vídeo, a máquina do CI desenha várias vezes mais devagar
  reporter: CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: URL, locale: 'pt-BR', trace: 'retain-on-failure' },
  webServer: { command: 'npm run build && npm run preview -- --port 4173 --strictPort', url: URL },
  // Fora do CI usa o Chrome instalado: não baixa navegador nenhum.
  projects: CI
    ? [
        { name: 'chromium', use: devices['Desktop Chrome'] },
        { name: 'firefox', use: devices['Desktop Firefox'], testIgnore: onlyChrome },
        { name: 'webkit', use: devices['Desktop Safari'], testIgnore: onlyChrome },
      ]
    : [{ name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
});
