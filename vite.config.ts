import { execSync } from 'node:child_process';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import pkg from './package.json' with { type: 'json' };

const commit = (process.env.GITHUB_SHA ?? execSync('git rev-parse HEAD').toString()).slice(0, 7);

export default defineConfig({
  base: '/Scrapyard-0G/',
  define: { __APP_VERSION__: JSON.stringify(`${pkg.version} (${commit})`) },
  test: { include: ['test/**/*.test.ts'] },
  plugins: [
    react(),
    VitePWA({
      // 'prompt': o worker novo espera. Trocar sozinho poderia recarregar o jogo no meio de uma solda.
      registerType: 'prompt',
      injectRegister: false, // o registro é nosso, em src/ui/pwa/registerSw.ts
      workbox: { cacheId: 'scrapyard-0g', globPatterns: ['**/*.{js,css,html,png,svg}'] },
      manifest: {
        id: '/Scrapyard-0G/',
        name: 'Scrapyard 0G',
        short_name: 'Scrapyard 0G',
        description: 'Ferro-velho espacial: desmonte sucata, monte engenhocas e venda. / Space scrapyard: strip junk, build contraptions, sell them.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'fullscreen', // sem a barra de status, o celular deitado chega à escala 4
        orientation: 'landscape',
        background_color: '#0d1117',
        theme_color: '#0d1117',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
