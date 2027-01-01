# Tela, toque e áudio

Nitidez do pixel art, arranjo no computador e no celular, gestos, áudio e armadilhas do celular.

> **Muda na etapa 7C** (decisões de 01/01/2027). O celular passa a ser **só deitado**, no jogo todo, e os quatro lados viram estações de um mundo por onde se anda ([ferro-velho.md](../mundo/ferro-velho.md)). O que este arquivo diz sobre retrato, sobre os quatro botões e sobre `M` descreve o código de hoje, e sai com ela. O que vem está em [O mundo](#o-mundo-previsto-para-a-7c).

## Orientação e layout

Computador e celular têm a mesma importância (decisão de 27/12/2026). No celular, **retrato e paisagem**, os dois suportados até a 7C. O iPhone ignora `orientation` no manifest e não tem `screen.orientation.lock()`.

| Área | Desktop | Celular |
|---|---|---|
| Bancada | 8×6 blocos, à esquerda da prateleira | 8×6 blocos |
| Balcão | terceiro lado da bancada, no lugar dos 8×6 blocos | igual |
| Escritório | quarto lado da bancada, no lugar dos 8×6 blocos: nave e encomendas; depois, Manual e rádio | igual |
| Prateleira | lateral direita, com filtro por escola | deitado, lateral direita; em pé, embaixo da bancada. Sempre à vista |
| Ferramentas | embaixo da bancada: 5 de inspeção à esquerda, 4 do modo à direita | deitado, 2 colunas à esquerda; em pé, borda de baixo |

**A bancada tem 8×6 blocos (256×192 px lógicos) em qualquer aparelho** (decisão de 27/12/2026). Assim, girar o celular ou abrir o save em outro aparelho nunca tira peça da tela. A maior montagem do catálogo ocupa 6×6. O espaço que sobra vai para a prateleira.

**A prateleira tem 6 colunas em qualquer aparelho, sem gaveta** (decisão da etapa 4), então o arranjo do jogador nunca muda de lugar. Os botões ▲ ▼ e a roda do mouse passam as linhas. A vaga mede 36 px lógicos e nunca menos de 44 px CSS. No Android de 720p em pé, dentro do navegador, cabem 2 linhas; nas outras telas da tabela abaixo, 3 ou mais. A peça aparece a 16 px por célula, ou 10 nas de 3 células.

 As 4 ferramentas de cada modo estão em [oficio.md](../bancada/oficio.md).

Medidas em px lógicos.

**Computador** (480×270; em janela maior, a prateleira cresce)

```
┌───────────────────────────────────────────────┐
│ ≡  Dia 1   créditos            [M]   ⚡ LIGAR │ 24
├──────────────────────────┬────────────────────┤
│                          │ PRATELEIRA         │
│      BANCADA 8 × 6       │ [filtro de escola] │
│        256 × 192         │ ▣  ▣  ▣  ▣  ▣  ▣   │ 192
│                          │ ▣  ▣  ▣  ▣  ▣  ▣   │
├──────────────────────────┴────────────────────┤
│ 1 2 3 4 5  inspeção               6  7  8  9  │ 54
└───────────────────────────────────────────────┘
```

**Celular deitado** (600×270 ou 639×294). Vale para altura de até 500 px CSS

```
┌───────────────────────────────────────────────┐
│ ≡  Dia 1                       [M]   ⚡ LIGAR │
├─────────┬──────────────────────────┬──────────┤
│ INS (⟳) │                          │▣ ▣ ▣ ▣ ▣ ▣│
│ 6    7  │                          │▣ ▣ ▣ ▣ ▣ ▣│
│ 8    9  │      BANCADA 8 × 6       │▣ ▣ ▣ ▣ ▣ ▣│ 3 linhas ou mais
│         │        256 × 192         │▣ ▣ ▣ ▣ ▣ ▣│
│         │                          │          │
├─────────┴──────────────────────────┤          │
│ leitura                            │ ▲ 1/2 ▼  │
└────────────────────────────────────┴──────────┘
```

**Celular em pé** (270×600, 294×639 ou, no mais estreito, 240×373)

```
┌──────────────────────┐
│ ≡  D1   [M]  ⚡LIGAR │ 48 CSS, mais a área segura
├──────────────────────┤
│                      │
│    BANCADA 8 × 6     │ 192
│                      │
├──────────────────────┤
│ leitura          1/3 │ 20 CSS
├──────────────────────┤
│ ▣  ▣  ▣  ▣  ▣  ▣     │ o que sobrar:
│ ▣  ▣  ▣  ▣  ▣  ▣     │ 2 linhas ou mais
├──────────────────────┤
│INS/⟳ 6 7 8 9   ▲  ▼  │ 48 CSS
└──────────────────────┘
```

- Em 360 px de largura a 2× (240 lógicos) a bancada não cabe inteira: começa no meio e rola 16 px ao arrastar o fundo vazio.
- O laudo abre por cima da prateleira; no celular em pé, em painel próprio.
- `INS` abre as 5 ferramentas de inspeção em leque, que fecha ao escolher. `(⟳)` só aparece com peça na mão ou selecionada; em pé, no lugar do `INS`.
- Em pé, 7 botões de 48 px com folga de 2 somam 352 dos 360 px. Deitado, as 2 colunas somam 98; em 740×360 sobram 100.
- O leque e as 3 ponteiras abrem por cima da última linha da prateleira, nunca da bancada.
- O cartão do guia fica, no computador, embaixo das ferramentas e à esquerda das ponteiras, e, no celular, por cima da parte de baixo da prateleira, com a primeira linha livre. Com as ponteiras ou o leque abertos, sobe para o topo dela. No corte ampliado, vai para o rodapé; no laudo, para dentro dele.

## O Balcão

- **Quatro lados**, em quatro botões da barra: Balcão, Desmontar, Montar e Escritório. `M` passa ao próximo que o guia deixa. Em até 480 px viram `B`, `D`, `M` e `E`, "Ligar" vira um raio, o nome da oficina e o dia saem, e o saldo fica só no número, com a dívida em vermelho embaixo.
- **Quem compra** ocupa o lugar da bancada, e a prateleira continua à vista: tocar numa peça a mostra a ele. **Quem vende** ocupa o lugar da prateleira, porque o objeto dele está na bancada.
- Deitado, o painel de quem compra usa também as colunas das ferramentas. O conteúdo fica em cima e a linha de leitura embaixo: no meio, ela cobriria os botões.
- Pegar uma ferramenta de inspeção aqui gasta paciência. Por isso ela volta para a barra ao trocar de lado, de cliente ou de dia.
- No dedo, o número da inspeção fica na tela depois de levantar o dedo, e tocar de novo na mesma peça o fecha. Com o preço, da Lupa, o mostrador abre para cima e para o meio da tela, e cabe inteiro com os 8 clientes até em 800×280.
- **Retrato:** 64×64 pixels de arte, ampliado por um número inteiro de pixels do aparelho. No computador, na escala da bancada; no celular, perto de 64 px CSS.
- Deitado, a folga da barra diminui e, até 780 px de largura, o nome da oficina sai: com saldo e dívida grandes, os quatro nomes não cabiam em 740 px.
- Trocar de lado no meio da barganha não apaga a cara do cliente, a peça à mostra nem o valor escolhido.

## O Escritório

Ocupa o lugar da bancada, com a prateleira à vista, e herda o painel de quem compra. A nave e o reparo em cima; embaixo, as duas ofertas ou a encomenda aberta.

- Tocar numa criação da prateleira diz, em cada módulo, "serve" ou o que falta e o que passou, e abre um botão "Entregar no N" para cada um em que ela serve. A etiqueta da peça não abre aqui: cobriria os botões.
- O laudo da bancada diz o mesmo de cada módulo aberto, inclusive para a peça que nasceu de uma fusão.
- Um ponto aceso no botão da barra avisa que há oferta esperando ou reparo para pagar.
- Em pé, o painel cresce e a prateleira fica com 2 linhas inteiras. Deitado, a nave vai para a esquerda e a encomenda para a direita. A linha de "Entregar" e "Desistir" fica sempre à vista, mesmo com o painel rolando.
- **Nave:** 224×64 pixels de arte, sempre ampliada por um número inteiro de pixels do aparelho: a escala da bancada ou, se faltar espaço, a maior que couber.

## O mundo (previsto para a 7C)

- **A oficina de 14×7 blocos (448×224) cabe inteira** sob a barra em toda tela deitada. A menor sobra é de 232 px lógicos de altura, no Android dentro do navegador, e de 480 de largura, no 1080p. A tabela de 12 telas está em [plano-c.md](../../etapas/etapa7/plano-c.md).
- No pátio se veem de 15 a 25 blocos de largura por 7 a 10 de altura, e a câmera acompanha.
- **Em pé**, uma camada por cima diz "Gire o aparelho"; em janela de computador mais alta que larga, "Alargue a janela". A partida não é desmontada.
- No Android instalado, `orientation: landscape` no manifest já abre deitado. No navegador e no iPhone, só o aviso: o site não pode forçar.
- **Barra do pátio:** menu, dia, dinheiro, dívida e avisos. Na estação, Sair no lugar dos quatro botões.
- **Estação Prateleira** (7D): prateleira de um lado, mochila 6×6 do outro, e um toque passa a peça.
- **Com mais de 8 clientes conhecidos** (9), Lupa e laudo mostram os 5 que pagam mais, e quem recusa. A lista inteira fica no Manual.

## Escala nítida

```
k = max(2, floor(min(physW / 480, physH / 270)))   // paisagem e computador (physW >= physH)
k = max(2, floor(min(physW / 240, physH / 320)))   // retrato
logicalW = floor(physW / k);  logicalH = floor(physH / k)
```

- `k` = pixels físicos por pixel de arte. Sempre inteiro, com viewport que se expande: sem barras pretas; o espaço extra vira prateleira e oficina.
- O dossiê 4 usa a base de retrato para tudo. Em paisagem ela dá 3× no 1080p e alvos de 5.3 mm no iPhone, abaixo do mínimo; por isso a base muda com a orientação ([divergencias.md](../divergencias.md), 25).

| Tela | k | Área lógica |
|---|---|---|
| 720p | 2 | 640×360 |
| Notebook 1366×768 | 2 | 683×384 |
| 1080p | 4 | 480×270 |
| 1440p | 5 | 512×288 |
| Ultrawide 3440×1440 | 5 | 688×288 |
| 4K | 8 | 480×270 |
| iPhone 6,1" deitado / em pé | 4 | 639×294 / 294×639 |
| Android 6,5" deitado / em pé | 4 | 600×270 / 270×600 |

- **No celular deitado, 4× só com a tela inteira.** 1080 px de altura dão 4× sem folga: a barra do navegador ou a de status derruba para 3×. Por isso o manifest usa `display: fullscreen`. No navegador comum continua 3×, com bloco de 5.3 a 6.0 mm. A tela Opções mostra a escala do aparelho.
- Um bloco de 32 px mede 7.0 a 8.0 mm no celular a 4×. Em 640×360 cairia para 5.3 a 6.0 mm, abaixo do mínimo de toque.
- Canvas em pixels físicos: `devicePixelContentBoxSize` onde existe; `Math.round(rect.width * dpr)` no Safari. Na emulação de celular do Chrome o primeiro vem sem a densidade: se fugir da conta em mais de 1 px, vale a segunda. O teto de 4096×4096 é só do iOS, e nenhum iPhone chega lá: não limitar, para não borrar monitor de 5120 px.
- O canvas ocupa a tela toda, por baixo do notch; só a barra respeita a área segura. A bancada desce se a barra passar por cima.
- `imageSmoothingEnabled = false` **depois de cada resize**, que o religa. CSS `image-rendering: pixelated`.
- Se uma tela exigir escala fracionária: Sharp Bilinear em 2 passos (amplia por `ceil` sem suavizar, reduz suavizando).
- Desempenho: coordenadas com `| 0`; fundo estático em outra camada `{ alpha: false }`; `createImageBitmap()`; partículas em `Float32Array`.

## Computador

- Mouse e teclado fazem tudo: arrastar, girar (botão direito, `R` ou roda), inspeção em `1` a `5`, ferramentas em `6` a `9`, modo em `M`, origem ao pairar 0.35 s. Tabela completa em [oficio.md](../bancada/oficio.md).
- As quatro áreas ficam à vista. A janela pode ser redimensionada a qualquer momento.
- Sem deslocamento da peça nem lupa automática: só com `pointerType === 'touch'`. Decidir pelo evento, nunca pelo aparelho: há notebook com tela de toque.
- Instala como aplicativo no Chrome e no Edge. `contextmenu` bloqueado só sobre o canvas.

## Toque

- **Pointer Events** apenas. `setPointerCapture` ao pegar; `Map<number, ActivePointer>` para vários dedos. `touch-action: none` só no `<canvas>`.
- Alvo de 44×44 a 48×48 CSS px.
- Peça segurada e ponta da ferramenta ficam **52 CSS px** acima do dedo (a peça sobe em 110 ms); perto do topo, deslocam de lado. Perto da borda de baixo o deslocamento encolhe até zero: com 52 px fixos, a última linha da bancada ficaria fora de alcance no Android deitado dentro do navegador.
- **Corte ampliado** (etapa 6; tomou o lugar da lupa flutuante do dossiê). Com o dedo, tocar ou arrastar o Cortador numa costura, ou numa cabeça espanada, amplia a linha até 3 vezes e ocupa a tela, só com Voltar e a linha de leitura.
  - Escala: o maior número inteiro, até o triplo da normal, em que cabem a linha e o mostrador. A folga da costura vai de 6 a 10 px CSS para 19 a 26.
  - O toque que amplia não corta. O corte começa quando o dedo pousa de novo.
  - A ponta espera onde o corte parou e anda o mesmo que o dedo, que pode estar em qualquer lugar. Não há os 52 px, e a folga do toque não conta.
  - Fecha ao terminar, em Voltar, no `Esc` e ao girar o aparelho. Largar no meio não fecha nem marca.
  - No mouse e em "Segurar" não existe.
- Girar 90°: botão ao alcance do outro polegar. Nada depende de pinça.

## Áudio

- Síntese procedural com Web Audio. Um só `AudioContext`, liberado em `pointerup` ou `keydown`, com um buffer mudo de 1 sample.
- `navigator.audioSession.type = 'ambient'` (respeita o modo silencioso); opção `'playback'` nas configurações.
- O iOS usa o estado `'interrupted'`: verificar em `visibilitychange` e `pointerup` e chamar `resume()`.
- Cadeia fixa: `DynamicsCompressorNode → masterGain → destination`, com um volume para cada grupo: efeitos, ambiente e música.
- **Cada som é uma receita em dados** (`src/ui/audio/voices.ts`), calculada em um trecho curto e tocada em laço ou uma vez, com `playbackRate` variando ±6%. O mesmo ruído serve a todas. O cálculo corre num Web Worker logo depois do primeiro toque: na tela, ele engasgaria o celular.
- **8 vozes, com lugar marcado:** 3 para o gesto ou a peça em foco, 2 para os acontecimentos, 3 para o fundo. Ninguém rouba a vez de ninguém.
- **O que soa:** a criação ligada; senão o gesto; senão a peça em foco (sob o mouse, na mão, inspecionada ou tocada nos últimos 5 s). A peça toca os seus atributos mais fortes, no máximo 3.
- **No Balcão:** o sino, e o murmúrio sem palavras de quem entrou, com timbre e ritmo próprios. Negócio fechado: moedas e a reação. Recusado: a reação e a voz. Fechar a oficina desce a porta de aço.
- **No Escritório:** moedas na entrega, moedas e o acorde de objeto terminado na encomenda completa, e um som próprio para cada reparo da nave.
- **Volumes de fábrica:** efeitos 80, ambiente 50, música 40, de 0 a 100. O ganho é o quadrado do controle, porque o ouvido não é linear.
- **Vibração:** começa desligada; fraca ou forte é a duração do pulso. Só aparece em aparelho de toque: o Chrome do computador diz que vibra, e não vibra.
- Aprovado por Victor em 30/12/2026, ouvindo `sons.html` (só no `npm run dev`).

## Armadilhas do celular

| Problema | Solução |
|---|---|
| `100dvh` erra na abertura do app instalado no iOS, ou deixa faixa branca de ~34 px | `100dvh` no navegador; em `display-mode: standalone`, `100vh` com `min-height: calc(100dvh + env(safe-area-inset-bottom))` |
| Notch, Dynamic Island, topo sem toque (~20 px) | `viewport-fit=cover` e `padding-top: max(20px, env(safe-area-inset-top))`; fundo escuro em `html, body` |
| Puxar para atualizar e efeito elástico | `position: fixed; inset: 0; overflow: hidden; overscroll-behavior: none`; listas com `contain`. Não bloquear `touchmove` global |
| Zoom no toque duplo, seleção, menu de contexto | `touch-action: manipulation` nos botões; `user-select: none`; `-webkit-touch-callout: none` |
| Zoom ao focar campo | `font-size: 16px` em todo `<input>` |
| Teclado empurra a tela | `interactive-widget=resizes-content` e, no iOS, ouvir `visualViewport` e `scrollTo(0, 0)` ao fechar |
| Tela apaga no meio do trabalho | `navigator.wakeLock?.request('screen')`, só com a partida aberta e à vista (`keepAwake`); em app instalado, iOS 18.4+ |
| Zoom bloqueado | não usar `user-scalable=no` nem `maximum-scale=1` |

Código pronto (HTML, CSS e `iosLifecycle.ts`): [e3-checklist-mobile.md](../../pesquisa/4-arquitetura/e3-checklist-mobile.md).

---
Origem: [performance](../../pesquisa/4-arquitetura/4-performance-mobile.md) · [checklist](../../pesquisa/4-arquitetura/e3-checklist-mobile.md) · [tela no dossiê 2](../../pesquisa/2-bancada/2-pixel-art-e-tela.md)
