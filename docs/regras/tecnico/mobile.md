# Tela, toque e áudio

Nitidez do pixel art, arranjo no computador e no celular, gestos, áudio e armadilhas do celular.

## Orientação e layout

Computador e celular têm a mesma importância (decisão de 27/12/2026). No celular, **retrato e paisagem**, os dois suportados. O iPhone ignora `orientation` no manifest e não tem `screen.orientation.lock()`.

| Área | Desktop | Celular |
|---|---|---|
| Bancada | 8×6 blocos, à esquerda da prateleira | 8×6 blocos, sempre no centro |
| Balcão / cliente | canto superior esquerdo, ou pelo sino | tela ou gaveta própria |
| Prateleira | lateral direita, com filtro por escola | gaveta que fecha ao puxar uma peça; em pé, também uma faixa sempre visível |
| Ferramentas | borda inferior: 5 de inspeção à esquerda, 4 do modo à direita | cantos inferiores, ao alcance dos polegares |

**A bancada tem 8×6 blocos (256×192 px lógicos) em qualquer aparelho** (decisão de 27/12/2026). Assim, girar o celular ou abrir o save em outro aparelho nunca tira peça da tela. A maior montagem do catálogo ocupa 6×6. O espaço que sobra vai para a prateleira. As 4 ferramentas de cada modo estão em [oficio.md](../bancada/oficio.md).

Medidas em px lógicos.

**Computador** (480×270; em janela maior, a prateleira cresce)

```
┌───────────────────────────────────────────────┐
│ ≡  Dia 1   créditos                  ⚡ LIGAR │ 24
├──────────────────────────┬────────────────────┤
│                          │ PRATELEIRA         │
│      BANCADA 8 × 6       │ [filtro de escola] │
│        256 × 192         │ ▣  ▣  ▣  ▣  ▣  ▣   │ 192
│                          │ ▣  ▣  ▣  ▣  ▣  ▣   │
├──────────────────────────┴────────────────────┤
│ 1 2 3 4 5  inspeção          [M]  6  7  8  9  │ 54
└───────────────────────────────────────────────┘
```

**Celular deitado** (600×270 ou 639×294)

```
┌───────────────────────────────────────────────┐
│ ≡  Dia 1                             ⚡ LIGAR │ 24
├──────────┬──────────────────────────┬─────────┤
│ leitura  │                          │        ◂│ puxa a
│ e laudo  │      BANCADA 8 × 6       │ PRATEL. │ gaveta
│          │        256 × 192         │        ◂│
│ [INSPE-  │                          │ (⟳) [M] │
│  CIONAR] │                          │ 6 7 8 9 │
└──────────┴──────────────────────────┴─────────┘
```

**Celular em pé** (270×600, 294×639 ou, no mais estreito, 240×426)

```
┌──────────────────────┐
│ ≡   Dia 1    ⚡LIGAR │ 30, mais a área segura
├──────────────────────┤
│                      │
│    BANCADA 8 × 6     │ 192
│                  (⟳) │
├──────────────────────┤
│ LEITURA / LAUDO      │ 48 ou mais
├───────── ▲ ──────────┤
│ ▣  ▣  ▣  ▣  ▣  ▣  ▸  │ 68: 2 linhas; puxar para
│ ▣  ▣  ▣  ▣  ▣  ▣  ▸  │ cima abre a gaveta
├──────────────────────┤
│[INSPEC.] [M] 6 7 8 9 │ 48
└──────────────────────┘
```

- Soma em pé: 386 px, menos que os 426 da menor tela. A sobra vai para leitura, laudo e faixa.
- Em 360 px de largura (240 lógicos) aparecem 7 colunas, e a bancada rola 1 ao arrastar o fundo vazio.
- `INSPECIONAR` abre as 5 ferramentas em leque. `(⟳)` só aparece com peça na mão, do lado oposto ao dedo.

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
- Peça segurada sobe **48 a 64 CSS px** acima do dedo, em 100 a 120 ms; perto do topo, desloca de lado. Linha-guia até o encaixe.
- **Lupa flutuante** de 96 a 112 CSS px no canto oposto à mão, com 2× extra; a mira vai de âmbar a verde no alinhamento.
- Girar 90°: botão ao alcance do outro polegar. Nada depende de pinça.

## Áudio

- Síntese procedural com Web Audio. Um só `AudioContext`, liberado em `pointerup` ou `keydown`, com um buffer mudo de 1 sample.
- `navigator.audioSession.type = 'ambient'` (respeita o modo silencioso); opção `'playback'` nas configurações.
- O iOS usa o estado `'interrupted'`: verificar em `visibilitychange` e `pointerup` e chamar `resume()`.
- Cadeia fixa: `DynamicsCompressorNode → masterGain → destination`. Até 6 a 8 vozes, com `playbackRate` variando ±6%. Um único buffer de ruído branco.

## Armadilhas do celular

| Problema | Solução |
|---|---|
| `100dvh` erra na abertura do app instalado no iOS, ou deixa faixa branca de ~34 px | `100dvh` no navegador; em `display-mode: standalone`, `100vh` com `min-height: calc(100dvh + env(safe-area-inset-bottom))` |
| Notch, Dynamic Island, topo sem toque (~20 px) | `viewport-fit=cover` e `padding-top: max(20px, env(safe-area-inset-top))`; fundo escuro em `html, body` |
| Puxar para atualizar e efeito elástico | `position: fixed; inset: 0; overflow: hidden; overscroll-behavior: none`; listas com `contain`. Não bloquear `touchmove` global |
| Zoom no toque duplo, seleção, menu de contexto | `touch-action: manipulation` nos botões; `user-select: none`; `-webkit-touch-callout: none` |
| Zoom ao focar campo | `font-size: 16px` em todo `<input>` |
| Teclado empurra a tela | `interactive-widget=resizes-content` e, no iOS, ouvir `visualViewport` e `scrollTo(0, 0)` ao fechar |
| Tela apaga no meio do trabalho | `navigator.wakeLock?.request('screen')`; em app instalado, iOS 18.4+ |
| Zoom bloqueado | não usar `user-scalable=no` nem `maximum-scale=1` |

Código pronto (HTML, CSS e `iosLifecycle.ts`): [e3-checklist-mobile.md](../../pesquisa/4-arquitetura/e3-checklist-mobile.md).

---
Origem: [performance](../../pesquisa/4-arquitetura/4-performance-mobile.md) · [checklist](../../pesquisa/4-arquitetura/e3-checklist-mobile.md) · [tela no dossiê 2](../../pesquisa/2-bancada/2-pixel-art-e-tela.md)
