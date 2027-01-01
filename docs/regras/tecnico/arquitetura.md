# Arquitetura, PWA e publicação

Módulos do código, regras do Service Worker e publicação no GitHub Pages. Alvo: 100% no navegador, em computador e celular. Mesma pilha do Politia: TypeScript, Vite, React no HUD, `vite-plugin-pwa`, Vitest e Node 24; a bancada é Canvas 2D, o som é Web Audio.

## Módulos

Dependência em um só sentido. `engine/` é pura: zero DOM, zero Web API, zero `Date.now()` e `Math.random()`. Assim dá para testar meses de jogo em Node/Vitest em milissegundos.

| Módulo | Arquivos | Responsabilidade | Pode importar | Proibido |
|---|---|---|---|---|
| engine/ | rng/prng.ts, clock/threeClocks.ts, sim/worldState.ts, sim/dailyChallenge.ts, sim/workbench.ts, sim/lineageDag.ts, types/schema.ts | Regras de negócio, geração determinística por streams, cálculos de tempo offline, desmontes/fusões, DAG de linhagem e contas só com `+ - × ÷` | Apenas módulos internos de engine/ | window, document, indexedDB, Canvas, Date.now(), Math.random(), Math.sin/cos/pow/log |
| persistence/ | idb/driver.ts, idb/atomicStore.ts, migrations/registry.ts, migrations/validator.ts, backup/portableExport.ts, storage/quotaGuard.ts | Conexão IDB resiliente pós-background, ping-pong A/B com durability: 'strict' + CRC32, cadeia saveVersion, snapshots pré-migração, navigator.storage.persist() e exportação .json/código | engine/types, sharing/binary (apenas CRC32/DEFLATE) | ui/, manipulação de Canvas ou lógica de gameplay |
| sharing/ | binary/bitWriter.ts, binary/scrapBinCodec.ts, binary/crc32.ts, binary/deflateAdaptive.ts, text/baseEncoding.ts, card/cardRenderer.ts, card/pngChunks.ts, card/qrDecoder.worker.ts, url/deepLink.ts | Empacotamento binário SCRAPBIN v1, resumo Merkle de linhagem, Base62/Base58/Base45, renderização PNG 1080×1440 com chunk tEXt + QR pixel art, pipeline de importação em cascata | engine/types, engine/rng (para reconstruir cosméticos) | persistence/, estado mutável de sessão, HUD DOM |
| ui/ | canvas/viewportScaler.ts, canvas/workbenchRenderer.ts, canvas/zoom.ts, input/pointerController.ts, audio/synthEngine.ts, audio/iosLifecycle.ts, hud/AppShell.ts, pwa/registerSw.ts | Renderização Canvas 2D nítida, Pointer Events + offset de polegar + lupa, síntese Web Audio + audioSession, HUD responsivo, modais de importação/backup e registro do SW | engine/, persistence/, sharing/ | Regras de cálculo econômico ou mutações diretas fora das ações da engine/ |
| public/ (Build Root) | index.html, manifest.webmanifest, sw.ts → sw.js, .nojekyll, icons/ | Shell offline precacheado (ignoreSearch: true), metadados iOS/Android, controle de ciclo de vida do cache no subdiretório do GitHub Pages | Assets com hash emitidos pelo bundler | skipWaiting() automático sem checkpoint prévio |

Além destes, a decisão de vários idiomas pede um módulo `i18n/`, usado só por `ui/`, `sharing/` e `tools/` ([idiomas.md](idiomas.md)). Ele importa de `engine/types/` os ids que traduz, e nada mais do motor.

Mudanças da etapa 2: `persistence/idb/tabLock.ts` (uma aba por vez), `engine/rng/vectors.ts` (vetores conferidos também na tela Opções) e `hud/AppShell.tsx`. `public/` não tem `sw.ts` nem manifest: o `vite-plugin-pwa` gera os dois. `test/purity.test.ts` cobra a coluna "Pode importar".

Mudanças da etapa 3, o motor:

| Arquivo | O que faz |
|---|---|
| `engine/math.ts` | contas só com `+ - × ÷` |
| `engine/content/parts.ts`, `reactions.ts` | 24 peças e 26 reações como dados |
| `engine/sim/grid.ts` | giro, sockets, distância, oclusão, montagem inválida, ordem das peças |
| `engine/sim/solver.ts` | propagação, reações e instabilidade, tick a tick |
| `engine/sim/appraisal.ts` | função, conflitos e preço |
| `engine/sim/naming.ts`, `lineage.ts` | chaves do nome; resumo de linhagem |
| `engine/sim/workbench.ts` | `powerOn(montagem, id)`: a porta de entrada, que junta tudo |
| `i18n/names.ts` | escreve o nome em cada idioma |
| `tools/ligar.ts`, `tools/arrangements.ts` | o motor no terminal, fora do site |

`powerOn` recebe as ligações prontas; `facingJoints` monta as de sockets frente a frente. Arame e cordão de solda entram como mais uma ligação.

Mudanças da etapa 4, a bancada:

| Arquivo | O que faz |
|---|---|
| `engine/sim/worldState.ts` | tudo o que a mão faz na partida: pôr, girar, guardar, juntar, arrancar, ligar. Ação recusada devolve o próprio estado |
| `engine/sim/weld.ts` | números da solda, onde dá para soldar, julgamento do ritmo |
| `ui/input/pointerController.ts` | mouse, dedo e teclado viram ações: toque, segurar, arraste |
| `ui/input/hands.ts` | o que mão, maçarico e remendo fazem com cada ação. Sem DOM, testado em Node |
| `ui/canvas/workbenchRenderer.ts` | desenho da bancada, da estação Bancada, da mochila e da prateleira, em pixel inteiro |
| `ui/hud/Bench.tsx`, `Tag.tsx` | mede o que o CSS arrumou, liga tudo; a etiqueta |

O validador do save confere que tudo o que a bancada cita existe. Sobreposição e alcance são do motor, e a alavanca recusa com o motivo.

Mudanças da etapa 5, desmonte e arte:

| Arquivo | O que faz |
|---|---|
| `engine/content/objects.ts` | os 6 objetos: peças no chassi, fixadores, ordem, tesouro |
| `engine/sim/work.ts` | números e julgamento dos gestos do desmonte |
| `engine/sim/salvage.ts` | soltar fixador, marcar erro, inspecionar, tirar peça, trazer objeto |
| `ui/input/strip.ts` | gestos do Desmontador. Sem DOM, testado em Node |
| `ui/canvas/palette.ts`, `sprites.ts` | paleta mestra; imagem em índices da paleta: giro, miniatura, contorno |
| `ui/canvas/loadArt.ts`, `looks.ts` | lê os PNGs antes de o jogo aparecer; a cara de cada peça: desenho ou chapa, geada, cicatrizes, tomadas, o que pulsa |
| `ui/canvas/fixings.ts` | parafusos, pino e volante, feitos por conta porque giram |
| `ui/canvas/fluid.ts`, `effects.ts`, `air.ts` | fogo e fumaça simulados; partículas e o que cada peça solta; a imagem da fumaça, no passo dela |
| `ui/canvas/stripRenderer.ts` | desenho do Desmontador |
| `ui/input/aim.ts` | ponta acima do dedo, distâncias e giro; serve aos dois lados |
| `ui/hud/run.ts`, `Report.tsx` | os ticks na tela; o laudo |
| `ui/hud/Icon.tsx`, `steady.ts` | ícones da barra em 12×12; a opção Segurar |
| `tools/paleta.ts` | acerta uma imagem na paleta e confere o PNG |

Mudanças da etapa 6, som e acabamento:

| Arquivo | O que faz |
|---|---|
| `ui/audio/voices.ts`, `render.worker.ts` | as receitas dos sons e a conta que as transforma em trecho; o Worker que faz essa conta fora da tela |
| `ui/audio/synthEngine.ts`, `music.ts` | quem toca, com o limite de vozes; o fundo e a música |
| `ui/audio/cues.ts` | o que tocar, comparando a partida antes e depois, e a alavanca tick a tick |
| `ui/audio/ear.ts`, `gestures.ts` | que gesto a cena mostra, e que laço ele toca |
| `ui/audio/sound.ts`, `iosLifecycle.ts`, `buzz.ts` | a ponte com o jogo; o primeiro toque e as interrupções do iPhone; vibração |
| `ui/canvas/zoom.ts`, `wires.ts` | a conta do corte ampliado; cor, listra e símbolo dos fios |
| `ui/hud/guide.ts`, `Guide.tsx` | os passos e as lições, e o que cada um aceita; o cartão |
| `ui/hud/prefs.ts`, `meter.ts` | volumes, vibração e contraste; quadros por segundo |
| `sons.html`, `tools/sons.ts` | a página de escuta, só no `npm run dev` |

Mudanças da etapa 7, o Balcão:

| Arquivo | O que faz |
|---|---|
| `engine/content/clients.ts` | números da economia, os 5 perfis de preço e os 8 clientes |
| `engine/sim/counter.ts` | visitas, sino, inspeção do objeto alheio, barganha, compra e venda |
| `engine/sim/day.ts` | fechar o dia: luz, dívida, sucata nova, lote do governo |
| `engine/content/scrap.ts`, `engine/sim/scrap.ts` | o que aparece na área de sucata, e pegar |
| `engine/sim/appraisal.ts` | `entryOf(peca)`: a entrada do preço, do laudo guardado ou refeita |
| `ui/hud/Counter.tsx`, `Portrait.tsx` | o painel do cliente e o resumo do dia; o retrato na escala da tela |
| `tools/economia.ts` | 60 dias com 5 jogadores de mentira e as ações de verdade |

Mudanças da etapa 7B, o Escritório:

| Arquivo | O que faz |
|---|---|
| `engine/content/orders.ts` | módulos por nível, os 10 temas, prêmio e custo dos reparos |
| `engine/sim/orders.ts` | ofertas, aceitar, desistir, o que falta para servir, entrega e reparo |
| `ui/hud/Office.tsx` | o painel da nave e das encomendas |
| `tools/encomendas.ts` | mede no motor os módulos possíveis e imprime a tabela |

O mundo, da etapa 7C:

| Arquivo | O que faz |
|---|---|
| `engine/content/yard.ts` | o mapa, as estações e a frente de cada uma, a doca e o começo |
| `engine/sim/walk.ts` | bloco livre, caminho mais curto e passo com colisão. Puro |
| `ui/world/Yard.tsx` | o canvas do pátio, a barra, a lista "Ir até...", o personagem e o cliente que anda |
| `ui/world/yardRenderer.ts` | o chão, pintado uma vez, e por cima o que fica em pé, de trás para a frente |
| `ui/world/ground.ts`, `scenery.ts` | a terra em faixas de cor; onde fica cada desenho |
| `ui/world/camera.ts`, `yardInput.ts` | para onde se olha; teclas e toques viram "ande" ou "use". Sem DOM, testados em Node |

`AppShell.tsx` guarda onde o jogador está. `Bench.tsx` recebe a estação e nunca é desmontada. Toda mudança passa por `attempt`, em `guide.ts`, que é onde o guia recusa o erro.

O objeto do cliente é um `Salvage` igual ao da bancada: `withOffer` o põe no lugar, e o desenho, a inspeção e o mostrador do Desmontador servem sem cópia.

O Worker é só do som. O motor continua sem um: o cálculo dele leva menos de 1 ms.

Os ids de objeto, fixador, tesouro e tema de encomenda ficam em `engine/types/schema.ts`, porque o validador do save não pode importar `engine/content/`.

## GitHub Pages em subpasta

- Endereço: `https://<usuario>.github.io/Scrapyard-0G/`. `sw.js` e `manifest.webmanifest` ficam na raiz publicada; inclua `.nojekyll`.
- `id`, `start_url` e `scope` explícitos, com caminhos relativos (`./`). `id`: `/Scrapyard-0G/`.
- **Todos os repositórios da mesma conta dividem a mesma origem:** cota, `localStorage`, IndexedDB e Cache Storage. Prefixe tudo com `scrapyard-0g` (banco `scrapyard-0g:v1`, cache `scrapyard-0g-shell-vN`).
- Não dá para configurar cabeçalhos HTTP. Tudo sai com `Cache-Control: max-age=600`.
- Limites do Pages: site de 1 GB, 100 GB/mês, 10 builds por hora fora do Actions.

## Service Worker

1. JS, CSS, sprites e áudio com hash no nome, em Cache-First.
2. Registro com `{ scope: './', updateViaCache: 'none' }`. No `install`, busca `index.html` e o manifest com `{ cache: 'reload' }`.
3. Navegação responde do precache com `index.html` para qualquer endereço (`navigateFallback`), então `?i=...` abre offline.
4. **Nunca** `skipWaiting()` automático. O novo worker espera; a tela mostra "Atualização pronta". Ao confirmar: checkpoint do save → `postMessage({ type: 'SKIP_WAITING' })` → um único reload, protegido por flag.
5. `cache.addAll()` é atômico: se um arquivo der 404, a versão atual continua.
6. Tudo da mesma origem: resposta opaca ocupa ~7 MiB cada no Chromium.

## Antes de publicar

`.nojekyll` na raiz · `apple-touch-icon` 180×180 · ícones 192, 512 e 512 maskable · caminhos relativos no manifest e no precache · `updateViaCache: 'none'` · `?i=abc` abre offline · nomes prefixados · teste em iPhone real (aba e instalado) e em Android intermediário.

No código: `vite.config.ts` e `src/ui/pwa/registerSw.ts`. A versão do dossiê perde a atualização que já estava baixando quando a página abre; a nossa olha também `reg.installing`.

---
Origem: [PWA](../../pesquisa/4-arquitetura/1-pwa.md) · [módulos](../../pesquisa/4-arquitetura/e1-mapa-de-modulos.md)
