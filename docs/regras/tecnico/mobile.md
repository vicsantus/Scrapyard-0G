# Tela, toque e áudio

Nitidez do pixel art, arranjo no computador e no celular, gestos, áudio e armadilhas do celular.

## Orientação e layout

Computador e celular têm a mesma importância (decisão de 27/12/2026). O jogo é **só deitado**, no celular e no computador (decisão de 01/01/2027). O iPhone ignora `orientation` no manifest e não tem `screen.orientation.lock()`: em pé, um aviso cobre a tela.

| Área | Desktop | Celular |
|---|---|---|
| Bancada | 8×6 blocos, à esquerda da mochila | 8×6 blocos |
| Balcão | uma estação, no lugar dos 8×6 blocos | igual |
| Escritório | uma estação, no lugar dos 8×6 blocos: nave e encomendas; depois, Manual e rádio | igual |
| Mochila | lateral direita | lateral direita. Sempre à vista |
| Ferramentas | embaixo da bancada: 5 de inspeção à esquerda, 4 do modo à direita | 2 colunas à esquerda |

**A bancada tem 8×6 blocos (256×192 px lógicos) em qualquer aparelho** (decisão de 27/12/2026). Assim, girar o celular ou abrir o save em outro aparelho nunca tira peça da tela. A maior montagem do catálogo ocupa 6×6. O espaço que sobra vai para a mochila.

**A mochila tem 6 colunas em qualquer aparelho, sem gaveta** (decisão da etapa 4), então o arranjo do jogador nunca muda de lugar. Os botões ▲ ▼ e a roda do mouse passam as linhas. A vaga mede 36 px lógicos e nunca menos de 44 px CSS. Em toda tela da tabela abaixo cabem 3 linhas ou mais. A peça aparece a 16 px por célula, ou 10 nas de 3 células.

 As 4 ferramentas de cada modo estão em [oficio.md](../bancada/oficio.md).

Medidas em px lógicos.

**Computador** (480×270; em janela maior, a mochila mostra mais linhas, até as 6)

```
┌───────────────────────────────────────────────┐
│ Sair ≡ Dia 1 créditos          Bancada  LIGAR │ 24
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
│ Sair ≡ Dia 1                   Bancada  LIGAR │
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

- O laudo abre por cima da mochila.
- `INS` abre as 5 ferramentas de inspeção em leque, que fecha ao escolher. `(⟳)` só aparece com peça na mão ou selecionada.
- As 2 colunas de ferramentas somam 98 px; em 740×360 sobram 100. A da direita tem ao menos 292 px: é o que o painel do vendedor pede.
- O leque e as 3 ponteiras abrem por cima da última linha da mochila, nunca da bancada.
- O cartão do guia fica, no computador, embaixo das ferramentas e à esquerda das ponteiras, e, no celular, por cima da parte de baixo da mochila, com a primeira linha livre. Com as ponteiras ou o leque abertos, sobe para o topo dela. No corte ampliado, vai para o rodapé; no laudo, para dentro dele.

## O Balcão

- É uma estação, aberta pelo balcão do pátio. O sino fica fora dela, no mundo: ver [O mundo](#o-mundo).
- **Quem compra** ocupa o lugar da bancada, e a mochila continua à vista: tocar numa peça a mostra a ele. **Quem vende** ocupa o lugar da mochila, porque o objeto dele está na bancada.
- Deitado, o painel de quem compra usa também as colunas das ferramentas. O conteúdo fica em cima e a linha de leitura embaixo: no meio, ela cobriria os botões.
- Pegar uma ferramenta de inspeção aqui gasta paciência. Por isso ela volta para a barra ao trocar de lado, de cliente ou de dia.
- No dedo, o número da inspeção fica na tela depois de levantar o dedo, e tocar de novo na mesma peça o fecha. Com o preço, da Lupa, o mostrador abre para cima e para o meio da tela, e cabe inteiro com os 8 clientes até em 800×280.
- **Retrato:** 64×64 pixels de arte, ampliado por um número inteiro de pixels do aparelho. No computador, na escala da bancada; no celular, perto de 64 px CSS.
- Sair para o pátio no meio da barganha não apaga a cara do cliente, a peça à mostra nem o valor escolhido.

## O Escritório

Ocupa o lugar da bancada, com a mochila à vista, e herda o painel de quem compra. A nave e o reparo em cima; embaixo, as duas ofertas ou a encomenda aberta.

- Tocar numa criação da mochila diz, em cada módulo, "serve" ou o que falta e o que passou, e abre um botão "Entregar no N" para cada um em que ela serve. A etiqueta da peça não abre aqui: cobriria os botões.
- O laudo da bancada diz o mesmo de cada módulo aberto, inclusive para a peça que nasceu de uma fusão.
- Oferta esperando ou reparo para pagar: aviso na barra do pátio, e um balão em cima da mesa.
- A nave fica à esquerda e a encomenda à direita. A linha de "Entregar" e "Desistir" fica sempre à vista, mesmo com o painel rolando.
- **Nave:** 224×64 pixels de arte, sempre ampliada por um número inteiro de pixels do aparelho: a escala da bancada ou, se faltar espaço, a maior que couber.

## O mundo

- **Dois canvas**, o do pátio e o da bancada, com um tamanho de pixel só. A bancada continua montada enquanto se anda, escondida e sem desenhar: barganha, montagem, ferramenta e peça escolhida ficam como estavam.
- **A oficina de 14×7 blocos (448×224) cabe inteira** sob a barra em toda tela deitada. A menor sobra é de 230 px lógicos de altura, no Android dentro do navegador, e de 480 de largura, no 1080p. Por isso a barra do pátio não tem a folga de 20 px do topo.
- No pátio se veem de 15 a 25 blocos de largura por 7 a 10 de altura, e a câmera acompanha.
- **Em pé**, uma camada por cima diz "Gire o aparelho"; em janela de computador mais alta que larga, "Alargue a janela". A partida não é desmontada.
- No Android instalado, `orientation: landscape` no manifest já abre deitado. No navegador e no iPhone, só o aviso: o site não pode forçar.
- **Barra do pátio:** menu, dia, dinheiro, dívida e avisos. Na estação, Sair e o nome dela.
- **Toque:** no chão, anda; com o dedo apertado, ele segue a ponta; numa estação, anda e já abre. O alvo nunca é menor que 44 px CSS.
- **Quadros:** 60 por segundo só enquanto algo se move; parado, 10, no passo da fornalha. Com "reduzir movimento", nada se mexe sozinho, a câmera não desliza e o cliente aparece já no Balcão.
- **Estação Prateleira:** no lugar da bancada, a prateleira, com 6×5 vagas de 38 px de arte por tela; à direita, a mochila 6×6. Um toque passa a peça, e segurar abre a etiqueta. Onde a mochila inteira não cabe, as setas passam as linhas, e o contador diz quantas das 36 vagas estão em uso.
- **Lista da nave** (Escritório): o botão Instalar fica ao lado do título do reparo, e não na linha do item, que no celular mais baixo passa do pé da tela e rola.
- **Com mais de 8 clientes conhecidos** (9), Lupa e laudo mostram os 5 que pagam mais, e quem recusa. A lista inteira fica no Manual.

## Escala nítida

```
k = max(2, floor(min(physW / 480, physH / 270)))
logicalW = floor(physW / k);  logicalH = floor(physH / k)
```

- `k` = pixels físicos por pixel de arte. Sempre inteiro, com viewport que se expande: sem barras pretas; o espaço extra vira mochila e oficina.
- O dossiê 4 usava a base de 240×320 para tudo. Deitado ela dá 3× no 1080p e alvos de 5.3 mm no iPhone, abaixo do mínimo ([divergencias.md](../divergencias.md), 25).

| Tela | k | Área lógica |
|---|---|---|
| 720p | 2 | 640×360 |
| Notebook 1366×768 | 2 | 683×384 |
| 1080p | 4 | 480×270 |
| 1440p | 5 | 512×288 |
| Ultrawide 3440×1440 | 5 | 688×288 |
| 4K | 8 | 480×270 |
| iPhone 6,1" | 4 | 639×294 |
| Android 6,5" | 4 | 600×270 |

- **No celular deitado, 4× só com a tela inteira.** 1080 px de altura dão 4× sem folga: a barra do navegador ou a de status derruba para 3×. Por isso o manifest usa `display: fullscreen`. No navegador comum continua 3×, com bloco de 5.3 a 6.0 mm. A tela Opções mostra a escala do aparelho.
- Um bloco de 32 px mede 7.0 a 8.0 mm no celular a 4×. Em 640×360 cairia para 5.3 a 6.0 mm, abaixo do mínimo de toque.
- Canvas em pixels físicos: `devicePixelContentBoxSize` onde existe; `Math.round(rect.width * dpr)` no Safari. Na emulação de celular do Chrome o primeiro vem sem a densidade: se fugir da conta em mais de 1 px, vale a segunda. O teto de 4096×4096 é só do iOS, e nenhum iPhone chega lá: não limitar, para não borrar monitor de 5120 px.
- O canvas ocupa a tela toda, por baixo do notch; só a barra respeita a área segura. A bancada desce se a barra passar por cima.
- `imageSmoothingEnabled = false` **depois de cada resize**, que o religa. CSS `image-rendering: pixelated`.
- Se uma tela exigir escala fracionária: Sharp Bilinear em 2 passos (amplia por `ceil` sem suavizar, reduz suavizando).
- Desempenho: coordenadas com `| 0`; fundo estático em outra camada `{ alpha: false }`; `createImageBitmap()`; partículas em `Float32Array`.

## Computador

- Mouse e teclado fazem tudo: arrastar, girar (botão direito, `R` ou roda), inspeção em `1` a `5`, ferramentas em `6` a `9`, origem ao pairar 0.35 s. Tabela completa em [oficio.md](../bancada/oficio.md).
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
