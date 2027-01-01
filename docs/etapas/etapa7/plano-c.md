# Etapa 7C: o ferro-velho, visto de cima

**Código pronto em 01/01/2027.** O que mudou ao fazer está no [fim](#o-que-mudou-ao-fazer). A direção foi aprovada por Victor em 01/01/2027; o que está marcado como PROPOSTA ele ainda pode riscar. O lugar, os controles e o mapa estão em [ferro-velho.md](../../regras/mundo/ferro-velho.md), e aqui não se repetem.

## Contexto

Hoje o jogo é uma bancada com quatro lados, trocados por quatro botões. A ideia original de Victor é um ferro-velho visto de cima, com um personagem andando. Esta etapa põe **o jogo de hoje inteiro** dentro desse lugar, sem mudar regra, número nem save. O que é novo de regra (sucata, mochila, Nível tecnológico, Bomba) fica para a 7D, para se saber primeiro se andar é gostoso.

**Decisões de Victor (01/01/2027):**
- Câmera inclinada, tipo Stardew; a bancada continua reta.
- Só andando: saem os quatro botões e a tecla `M`.
- Celular só deitado, no jogo todo.
- Blocos de 32×32, personagem de 32×48, oficina de 14×7 inteira na tela.
- O Dia 1 começa no pátio, perto da porta.
- Arte toda por código, com a skill [pixels-for-ai](https://github.com/vicsantus/pixels-for-ai).

## O que foi medido

Com a fórmula de `scaleFor` (`viewportScaler.ts`) e a barra de hoje. A oficina mede 448×224.

| Tela | Área lógica | Livre sob a barra |
|---|---|---|
| Android 360×800, instalado | 600×270 | 600×234 |
| Android 360×800, no navegador | 800×280 | 800×232 |
| Android de 720p, instalado | 800×360 | 800×312 |
| Android de 720p, no navegador | 800×280 | 800×232 |
| Android estreito, 740×360 | 555×270 | 555×234 |
| Android 412×915 | 600×270 | 600×238 |
| iPhone 15 | 639×294 | 639×258 |
| iPhone SE | 667×375 | 667×327 |
| 1080p, tela cheia | 480×270 | 480×246 |
| 1080p, em janela | 640×316 | 640×292 |
| Janela de 1000×700 | 500×350 | 500×326 |
| 4K | 480×270 | 480×246 |

Cabe em todas, com 8 px de folga na mais baixa. No Android de 720p o personagem fica com 32×48 px CSS.

## Passo 1: amostra de arte, e parada

Antes de qualquer outro desenho: o **personagem** de frente, a **fornalha acesa** e um **pedaço de chão** de 6×4 blocos, com terra, aço e uma parede. Nas 38 cores, luz de cima e da esquerda, contorno de `#0d1117`.

Victor olha no tamanho do jogo, no computador e no celular, e aprova ou muda. Só depois vem o resto. O fogo da fornalha sai do `bake.mjs` da skill, colado sobre a base desenhada.

## Passo 2: mapa e caminho, sem tela

- `src/engine/content/yard.ts`: o mapa como linhas de texto, as estações (letra, blocos, frente de trabalho), a Doca, o começo e as duas filas do Balcão, a de dentro e a de fora.
- `src/engine/sim/walk.ts`: bloco livre ou não; o caminho mais curto até um bloco ou até a frente de uma estação; o andar com colisão que desliza na parede. Puro, como todo o `engine/`: recebe o tempo que passou e devolve a posição.
- **Testes** (`test/walk.test.ts`): todo bloco livre é alcançável; toda estação tem frente livre; a pior troca dentro da oficina fica em até 2.5 s; ninguém atravessa parede com passo grande, como o de uma aba que ficou parada.

## Passo 3: a tela do mundo

Pasta nova, `src/ui/world/`:

| Arquivo | O que faz |
|---|---|
| `Yard.tsx` | o canvas do mundo, a barra, a lista de botões "Ir até...", os avisos |
| `yardRenderer.ts` | chão pré-desenhado uma vez; por cima, móveis, personagens e efeitos em ordem de altura |
| `camera.ts` | segue o personagem, para na borda do mapa e, na oficina, enquadra a oficina. Sempre em pixel inteiro |
| `yardInput.ts` | teclado, mouse e dedo viram "ande para lá" ou "abra isto". Sem DOM, testado em Node |

- A escala sai de `watchCanvas`, a mesma da bancada: um tamanho de pixel só no jogo.
- O alvo de toque de uma estação nunca é menor que 44 px CSS, mesmo que o desenho seja.
- Luz em faixas duras: a brasa da fornalha no chão e a nebulosa roxa no fundo.

## Passo 4: as estações

- `AppShell.tsx` passa a guardar **onde o jogador está**: o pátio ou uma estação. `Bench.tsx` recebe o lado de fora, no lugar do `useState` de hoje, e a barra troca os quatro botões por **Sair**.
- **`Bench.tsx` continua montada** enquanto se anda, com `active` falso e o canvas escondido. É o que já acontece com o menu aberto: as teclas se desligam, o som para, e `draw` sai antes da fumaça. Assim barganha, ferramenta e peça escolhida não se perdem, sem mover estado nenhum.
- `change`, com a recusa do guia, e `stepOf` sobem para onde o pátio também os alcance: tocar o sino passa a ser uma mudança feita fora da bancada.
- **Sino:** sai de `Counter.tsx` e vira objeto do mundo, que chama `ringBell`. O painel sem cliente fica com a última fala, o resumo e "Fechar oficina".
- **`Esc`:** o último degrau passa a sair para o pátio. A ação `flip` e a tecla `M` saem de `pointerController.ts`.
- O ponto aceso do botão do Escritório vira aviso na barra do pátio e um brilho na estação.

## Passo 5: só deitado

- `orientation: 'landscape'` no manifest (`vite.config.ts`). Vale para o Android instalado. No navegador e no iPhone o site não pode forçar.
- Com a tela mais alta que larga, **uma camada por cima** diz "Gire o aparelho" ou, no computador, "Alargue a janela". A partida continua montada e sem receber entrada: girar sem querer não perde a barganha, a montagem nem a peça na mão.
- Saem de `app.css` os blocos `orientation: portrait`, e de `mobile.md`, os esboços em pé. `scaleFor` perde a base de retrato.

## Passo 6: o guia

- Começa no pátio: um passo novo, antes do primeiro, manda andar até o Desmontador, com uma seta nele.
- Os passos 11 (virar para Montar) e 16 (ir ao Balcão) passam a mandar sair e andar. O 17 aponta o **sino no mundo**, e o atendimento abre quando o Contrabandista chega.
- As outras estações ficam fechadas até a hora, com o mesmo aviso de hoje. Pular continua valendo.
- As frases seguem com até 82 letras, nos dois idiomas, e mudam com o dedo.

## Passo 7: os clientes

- Um corpo-base animado, com cabeça, cor e um acessório por cliente: 8 agora, 20 no fim. Três vistas: frente, costas e lado, esta espelhada.
- O próximo espera na Doca. O sino o chama; ele entra pela porta de baixo e para do lado de fora do balcão. Ao fim, volta pelo mesmo caminho.
- É só desenho: quem está no Balcão continua sendo `client`, na partida. Fechar o jogo com ele a caminho o encontra já atendível.

## Passo 8: o resto da arte, o som e o menu

- **Cenário:** chão, paredes, porta, bancada, Desmontador, Prateleira, balcão, sino, mesa, Quadro apagado, Doca, rebocador, cascos rasgados, painéis solares, cabos e o fundo de espaço.
- **Nave dos sonhos** em 9×3 blocos, nos 4 estados. O desenho de lado que já existe fica no painel do Escritório.
- **Personagem:** parado e andando, nas três vistas.
- **Som** (`voices.ts`, `cues.ts`): passo no aço, passo na terra, abrir e sair da estação, a fornalha de longe. Tudo toca em `sons.html`.
- **Menu:** o pátio ao fundo, vivo, sem jogador. Com "reduzir movimento", parado.
- A lista dos desenhos, com tamanho e estado, fica em `arte/prompts.md`.

## Passo 9: testes no navegador

- `walkTo(page, estação)` em `e2e/helpers.ts`, pelos botões "Ir até...", no lugar dos toques em `t.strip.side`.
- `e2e/world.spec.ts`, nos três navegadores: andar por teclado, por clique e pela lista; abrir e sair de cada estação; o sino e a chegada do cliente.
- `e2e/world.chrome.spec.ts`, com dedo, nos celulares deitados e nos dois idiomas: a oficina cabe inteira, e tocar na estação anda e abre.
- **Girar no meio de uma barganha:** em pé aparece o aviso; de volta, o mesmo cliente, a mesma oferta e a mesma peça.
- Os testes que hoje usam a tela em pé passam para deitado.

## O que pode dar errado

| Risco | Como se vê cedo |
|---|---|
| Andar cansa, sem atalho | a parada no fim desta etapa; os 2.5 s do teste |
| O desenho inclinado não fica bom por código | o passo 1, antes do resto |
| Dois canvas pesam no Android | `meter.ts`, com o pátio aberto, no aparelho de Victor |
| A tela deitada em 232 px de altura aperta a bancada | ela já roda assim hoje: nada muda nela |

## Pronta quando

- Um dia inteiro se joga só com teclado, só com mouse e só com o dedo.
- A oficina cabe inteira nas 12 telas da tabela.
- `npm run economia` e `test/oracle.test.ts` dão os números de hoje, e `SAVE_VERSION` continua 5.
- O CI passa numa cópia limpa e em inglês, nos três navegadores.
- Victor joga uns dias de jogo e diz se andar é gostoso. Se não for, conserta-se antes da 7D.

## O que mudou ao fazer

- **Lore:** Victor recusou a primeira amostra de arte. O lugar virou um planeta de ferro-velho, onde se respira: sai o astronauta, entra um personagem comum, com óculos na testa e mochila nas costas. Nas bordas, montanhas de sucata; o céu só aparece na beirada de cima.
- **Paleta:** ganhou 6 tons de terra, medidos na imagem de referência. São 38 cores; o teto é 48.
- **Guia:** 17 passos, e não 19. Andar não é um passo: fora do lugar dele, o cartão do passo manda ir até lá.
- **Frente das estações:** declarada no mapa. No Balcão e no sino, só pelo lado de dentro: o de fora é do cliente.
- **Barra do pátio:** sem a folga de 20 px do topo. Com ela, a oficina não caberia no Android.
- **Rolagem da bancada:** saiu. Só servia ao celular em pé.
- **Consertos achados no caminho:** o painel do vendedor ficou estreito sem os quatro botões, que alargavam a coluna; e, em "Segurar", o botão da etiqueta cobria a casa onde a peça ia pousar.
- **Só com teclado** se anda, se abre tudo, se barganha e se fecha o dia. Escolher e arrastar peça continua pedindo mouse ou dedo, como antes desta etapa.
