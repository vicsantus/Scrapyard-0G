<!-- Dossiê 4: Guia Técnico de Arquitetura: Simulador 2D Pixel Art Offline-First em GitHub Pages -->
<!-- Texto integral e congelado. Não editar: o que vale está em docs/regras/. [n] é citação, ver referencias.md. -->

## Entregável 1: Mapa de Módulos do Projeto

A invariante central do repositório é a **unidirecionalidade de dependências com engine/ 100% pura (zero DOM, zero Web APIs, zero Date.now() / Math.random())**. Essa separação permite validar meses de progressão, testar determinismo cross-runtime em Node/Vitest em milissegundos e evoluir persistence/, sharing/ e ui/ sem contaminar as regras do jogo.

![Mapa de módulos: ui, engine, persistence e sharing](../figuras/doc4-mapa-de-modulos.png)

**Figura: Mapa de módulos: ui, engine, persistence e sharing.** *(transcrição da imagem)*

- **ui/ — Interface e Runtime**: Canvas 2D Pixel Art; Pointer Events + Lupa; Web Audio Procedural; HUD Responsivo.
- **engine/ — Simulação Pura (Zero DOM)**: PRNG Multi-Camada; Três Relógios UTC; Bancada e Economia; Linhagem DAG.
- **persistence/ — Save Durável**: IndexedDB A/B Strict; Migrações v(n) → v(n+1); Backup Portátil.
- **sharing/ — Cartão de Sucata**: Codec Binário + CRC32; QR Pixel Art + PNG; Link Curto e Base58.
- **GitHub Pages PWA — Service Worker + Cache Storage**: base de tudo.

Setas (quem usa quem): ui → engine; ui → persistence; persistence → engine; sharing → engine; sharing → ui; ui → GitHub Pages PWA (duas setas laterais).

*(fim da figura)*

| **Módulo / Diretório** | **Arquivos Principais** | **Responsabilidade Objetiva** | **Pode Importar** | **Estritamente Proibido** |
|---|---|---|---|---|
| **engine/** | rng/prng.ts, clock/threeClocks.ts, sim/worldState.ts, sim/dailyChallenge.ts, sim/workbench.ts, sim/lineageDag.ts, types/schema.ts | Regras de negócio, geração determinística por streams, cálculos de tempo offline, desmontes/fusões, DAG de linhagem e invariantes em inteiros/ponto fixo | Apenas módulos internos de engine/ | window, document, indexedDB, Canvas, Date.now(), Math.random(), Math.sin/cos/pow/log |
| **persistence/** | idb/driver.ts, idb/atomicStore.ts, migrations/registry.ts, migrations/validator.ts, backup/portableExport.ts, storage/quotaGuard.ts | Conexão IDB resiliente pós-background, ping-pong A/B com durability: 'strict' + CRC32, cadeia saveVersion, snapshots pré-migração, navigator.storage.persist() e exportação .json/código | engine/types, sharing/binary (apenas CRC32/DEFLATE) | ui/, manipulação de Canvas ou lógica de gameplay |
| **sharing/** | binary/bitWriter.ts, binary/scrapBinCodec.ts, binary/crc32.ts, binary/deflateAdaptive.ts, text/baseEncoding.ts, card/cardRenderer.ts, card/pngChunks.ts, card/qrDecoder.worker.ts, url/deepLink.ts | Empacotamento binário SCRAPBIN v1, resumo Merkle de linhagem, Base62/Base58/Base45, renderização PNG 1080×1440 com chunk tEXt + QR pixel art, pipeline de importação em cascata | engine/types, engine/rng (para reconstruir cosméticos) | persistence/, estado mutável de sessão, HUD DOM |
| **ui/** | canvas/viewportScaler.ts, canvas/workbenchRenderer.ts, canvas/loupeOverlay.ts, input/pointerController.ts, audio/synthEngine.ts, audio/iosLifecycle.ts, hud/AppShell.ts, pwa/registerSw.ts | Renderização Canvas 2D nítida, Pointer Events + offset de polegar + lupa, síntese Web Audio + audioSession, HUD responsivo, modais de importação/backup e registro do SW | engine/, persistence/, sharing/ | Regras de cálculo econômico ou mutações diretas fora das ações da engine/ |
| **public/ (Build Root)** | index.html, manifest.webmanifest, sw.ts → sw.js, .nojekyll, icons/ | Shell offline precacheado (ignoreSearch: true), metadados iOS/Android, controle de ciclo de vida do cache no subdiretório do GitHub Pages | Assets com hash emitidos pelo bundler | skipWaiting() automático sem checkpoint prévio |
