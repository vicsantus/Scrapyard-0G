# Etapa 6: som e acabamento (plano 3)

## Contexto

É a última etapa do protótipo. No fim dela, alguém que nunca viu o jogo precisa montar, ligar e entender o laudo sem ajuda. Hoje não há som nem vibração, a tela do celular apaga no meio do trabalho, e a partida nova só diz "Solte o que prende cada peça.".

Victor jogou as etapas 4 e 5 e achou legal. Por isso elas passam a "feitas" no `docs/PLANO.md`, e o que incomodou é consertado aqui, antes do som.

Este plano junta o `plano1.md` (Claude) e o `plano2.md` (Gemini), com cada ponto divergente conferido no código ou por simulação.

**Decisões suas:**

- **Som da peça:** só a peça em foco soa (sob o mouse, tocada ou na mão). Ao ligar, soa a criação inteira.
- **Música:** gerada por código, espaço vazio e calmo. Três volumes, já ligados: efeitos 80, ambiente 50, música 40.
- **Vibração:** começa desligada.
- **Guia:** passo a passo, trava o resto, e o erro é desfeito até a pessoa acertar. Vai da Pistola ao primeiro laudo, com Pular à vista.
- **Gestos dos objetos 2 a 6:** uma lição de um passo, só na primeira vez. Pular o guia não dispensa as lições; o Pular de uma lição dispensa todas.
- **Corte no celular:** tocar na costura abre um zoom que ocupa a tela. Só o Cortador.
- **iPhone:** a etapa fecha com o aparelho real como pendência.
- **Mais objetos (uns 30):** fica para depois do protótipo.

## Plano do Gemini: bate?

Bate com 7 das suas 8 decisões daquela hora. A do corte ele mudou sem avisar; está marcada com ⚠.

**Ele acertou, e eu mudei:**

| Ponto | Conferência |
|---|---|
| Dar saída de fogo a toda peça sem brasa furaria as peças frias, por onde a fumaça passaria | Verdade: `feed` abre a parede sem olhar se a peça é quente. Agora só vale para peça quente |
| Na primeira linha da bancada, o fogo da Célula nem aparece | Verdade: a chama nasce fora da grade |
| Ampliar sempre em múltiplo de 3 corta o mostrador no celular de 720p | Verdade: sobram 80 px de arte de largura. Com a escala só inteira, sobram 90 |
| No zoom, a prateleira e os botões ficariam por cima | Verdade. Os dois saem da tela |
| Perto da borda de baixo, a ponta andaria o dobro do dedo | Verdade: é o que `raise` faz ali. No zoom ela não é usada |
| O guia não dizia quando pegar e largar várias ferramentas | Verdade. A tabela agora diz |
| Bobina e Cano podem ser soldados de longe, sem acender a reação | Verdade: em 10 de 842 soldas possíveis o preço cai de 152 para 118. O guia exige as duas encostadas |
| Recarregar não volta sempre ao mesmo passo | Verdade: a ferramenta na mão e o lado da bancada não vão no save. Volta ao último passo que mudou a partida |
| O cartão não cabe embaixo da prateleira no celular de 720p | Verdade: sobram 24 px. Agora fica por cima da parte de baixo dela |
| "Ligou" ficaria mudo, e "fundiu" tocaria antes da hora | Verdade: ligar uma criação estável não muda a partida, e a fusão é gravada antes da animação |
| Testar vibração nos três navegadores falharia | Verdade: medi aqui, e só o Chromium tem |
| "Partida nova", no teste de navegador, quebra com o guia ligado | Verdade |

**Ele errou, ou eu não segui:**

| Ponto | Por quê |
|---|---|
| ⚠ Arrastar direto na costura "continua como antes" | Você pediu tocar, ampliar e só então cortar. Com o caminho antigo aberto, um toque que escorrega 8 px vira corte ruim na linha pequena. No dedo, qualquer toque do Cortador na costura abre o zoom, e nada é cortado antes |
| Teste automático que exige 60 quadros com o processador 4 vezes mais lento | Deixaria o CI vermelho conforme a máquina do GitHub. Fica como medida minha, fora da suíte |
| A Caixa-Preta esquenta com `MANCHA_TEMPERA` e precisa de fogo | Não acontece: essa marca só cai em peça com núcleo |
| Dar fogo a peças frias quebraria o teste "nada atravessa a peça vizinha" | Não: esse teste não usa `ventsOf`. Quem quebraria é o de `looks.test.ts` |
| O erro recusado precisa limpar o gesto em `strip.ts` | Já limpa: `finish` apaga o gesto antes de mudar a partida |
| O backup de 12 peças solta "todos os canais" de fumaça | Vapor pede peça quente e molhada, e nenhuma das 24 é. Cobre os outros quatro |
| Aplicar em `fullscreen` a regra de CSS do app instalado | O defeito é só do iPhone, que não usa esse modo. No Android não há o que corrigir |
| Vibração à mostra onde o navegador diz ter | O Chrome do computador diz que tem, e não há motor. Só aparece em aparelho de toque |

**O que nenhum dos dois dizia:**

- No guia, soltar a peça na prateleira debaixo do cartão a esconderia. Ela vai sempre para a primeira vaga livre.
- Com "Segurar em vez de arrastar" ligado, as frases do guia mudam ("segure" no lugar de "gire") e não há zoom.

## Parte A: o que incomodou ao jogar

| Problema | Causa | Conserto |
|---|---|---|
| A peça arrastada some debaixo da prateleira | `drawStrip` desenha a peça na mão, e `drawScene` desenha a prateleira depois | A peça na mão passa para o fim de `drawScene`, por cima de tudo, como já é em Montar |
| O fogo da Célula sai uma casa acima | É a única peça quente sem cor de brasa no desenho. `ventsOf` devolve vazio, e a chama nasce fora do bloco. Na arma o chassi disfarça | Peça quente (40 ou mais) e seca, sem brasa, solta a chama do meio do desenho. Vale para criações e peças fundidas. Mostro a tela para você comparar com a sua imagem |
| Cortar no celular é difícil | A folga é de 0.2 bloco: de 6 a 10 px de tela, ou de 4 a 6 com cano atrás. E a ponta fica 52 px acima do dedo | Zoom, abaixo |

**Zoom do corte** (só no toque; no mouse nada muda):

- Com o Cortador, tocar ou arrastar na costura, ou na cabeça espanada, abre o zoom. A tela mostra só a costura, o mostrador, a linha de leitura e Voltar.
- Escala: o maior número inteiro, até 3 vezes a normal, em que cabem a costura e o mostrador. A folga vai a 25.6 px (15.4 com cano atrás) em três dos quatro celulares de teste, e a 19.2 (11.5) no de 800×280.
- O toque ou arraste que abre o zoom acaba ali, sem cortar nada. O corte só começa quando o dedo pousa de novo, já dentro do zoom, para o escorregão inicial nunca mover a ponta.
- A ponta espera no começo da linha, ou onde parou. O dedo encosta em qualquer lugar, e a ponta anda o mesmo que ele. A folga do toque não conta como corte.
- Soltar o dedo não fecha: dá para reposicionar e seguir. Fecha ao terminar, em Voltar, no `Esc` e ao girar o aparelho. No guia, o erro recomeça sem fechar.
- Os números de `work.ts` não mudam.

O zoom é outra `Scale` e outra `View` para o mesmo `drawScene`, com zero linhas de prateleira.

## Parte B: guia e lições

O passo é calculado por uma função pura, a partir da partida e da tela (lado, ferramenta, ponteira, laudo). **O formato do save não muda.** No aparelho, em `scrapyard-0g:guide`, ficam o id da partida guiada, se o guia já foi visto e as lições aprendidas.

| # | O cartão pede | Conclui quando |
|---|---|---|
| 1 | Pegar a Chave | Chave na mão |
| 2 | Escolher a ponteira tri-lobada | ponteira certa |
| 3 | Girar o parafuso da Célula | `02.1` solto |
| 4 | Pegar a Pinça | Pinça na mão |
| 5 | Erguer o núcleo só no azul | `02.2` solto |
| 6 | Largar a Pinça e guardar a Célula | Célula na prateleira |
| 7 | Pegar o Cortador e cortar a costura do Cano | `01.1` solto |
| 8 | Largar o Cortador e guardar o Cano | Cano na prateleira |
| 9 | Pegar a Pinça e soltar os 3 fios, o terra por último | os 3 soltos |
| 10 | Largar a Pinça e guardar a Bobina | Bobina na prateleira |
| 11 | Virar a bancada | lado Montar |
| 12 | Encostar Bobina e Cano, tomada com tomada | há sockets frente a frente entre os dois |
| 13 | Pegar o Maçarico e soldar | `SOLDA_LIMPA` entre os dois |
| 14 | Ligar | laudo aberto |
| 15 | Ler função, reações e preço, e guardar | criação na prateleira |

- **Só aceita** o que o passo pede. Guardar vale arrastando, pela etiqueta ou em Segurar. Menu e Pular estão sempre livres. A Empunhadura fica para a pessoa fazer sozinha.
- **`Esc` funciona como hoje** em todo passo: larga a ferramenta e, de mão vazia, abre o Menu.
- **O texto do guia fica só no cartão.** A linha de leitura (`.status`) continua com as frases dela. O teste "digitar R no nome..." em `e2e/game.spec.ts` depende destas duas regras e passa sem mudança.
- **Bobina + Cano** encostados dão sempre 152 créditos e a reação R12. No passo 12, posta a primeira peça, uma casa que serve para a outra fica marcada.
- **Errou:** a mudança que deixaria marca ou junta ruim é recusada. A tela explica e diz "Voltou como estava. Tente de novo.".
- **Destaque:** o próximo botão ou fixador pisca; com menos movimento, fica aceso.
- **Cartão:** frase curta, "3 de 15" e Pular, nunca sobre a bancada nem sobre o alvo.
  - Fica por cima da parte de baixo da prateleira, com a primeira linha livre.
  - No passo 2 sobe para o topo, porque as ponteiras abrem embaixo.
  - No zoom fica no rodapé, e no laudo, dentro dele.

**Lições**, uma por vez, sem travar nada. Vale a da ferramenta na mão; sem ela, a primeira pendente do objeto. O erro daquele gesto é desfeito até o primeiro acerto.

| Objeto | Lições |
|---|---|
| 2 Rádio | inspecionar (acaba na primeira leitura), válvula, fios alienígenas |
| 3 Geladeira | cano atrás da costura, peça viva |
| 4 Drone | fios piratas |
| 5 Motor | crosta, nervos |
| 6 Cofre | pinos |

Em Novo jogo, "Com guia" vem ligado só na primeira vez. Em Opções, "Rever o guia" zera guia e lições.

## Parte C: som

- **Atributos:** 15 polos (Temperatura, Energia e Gravidade têm dois) em 3 faixas, conforme `sinais-atributos.md`. Só o Brilho baixo é mudo: 44 receitas em dados. A faixa muda o ritmo e o timbre, e não só o volume.
- **Gestos:** o som contínuo sai do que a cena já informa, nos dois lados da bancada. Durante o gesto, o som da peça se cala.
  - Estalos na chave, chiado no corte, zumbido na solda, raspagem no polidor, ronronar na peça viva.
  - O núcleo sobe de tom ao esquentar.
  - O assobio da válvula vira zumbido grave na faixa certa.
  - Acima de 60 de tensão, tudo fica áspero.
- **Acontecimentos:** duas funções puras. Uma compara a partida antes e depois: soltou, guardou, encaixou, soldou, errou, achou tesouro. A outra segue a alavanca, tick a tick: ligou, reação acesa, estável, pulsando, fundiu. Ação recusada não faz som.
- **Fundo:** ronco baixo de estação e, às vezes, um estalo distante. Música com acordes longos e notas soltas com eco, sorteados na hora.
- **Aparelho:** as regras de `mobile.md`.
  - Um `AudioContext`, liberado ao soltar o dedo ou apertar tecla, com um buffer mudo.
  - `audioSession` em `ambient`, compressor no fim, um só buffer de ruído, variação de 6%.
  - Até 8 vozes: gesto e acontecimento primeiro, depois a peça, depois o fundo.
  - Para com a página escondida e volta depois da interrupção do iPhone.

**Parada: a página de sons.** Não consigo ouvir, só medir volume e frequência. Então `npm run dev` ganha a página `sons.html`, fora do jogo publicado, com todos os sons e um teste às cegas: toca um, e você diz o atributo e a faixa. O som só entra no jogo depois que você aprovar.

## Parte D: acabamento

- **Opções:** três volumes, com controle de 48 px de altura, e vibração desligada, fraca ou forte. No navegador, a força da vibração é a duração do pulso.
- **Fios:** a regra pede listra **e símbolo**, e hoje três cores não têm nem listra. Os 9 fios ganham símbolo no terminal, sempre. "Fios em alto contraste" troca as cores por preto e branco com padrão, e vem ligado se o aparelho pede mais contraste. O trajeto do fio-gatilho pirata continua visível.
- **Tela acesa** só com a partida aberta e a aba à vista; é solta no menu e pedida de novo ao voltar.
- **Desempenho:** Opções mostra os quadros por segundo e o tempo de cada quadro. Conta só enquanto há gesto ou alavanca, porque parada a bancada desenha 22 vezes por segundo de propósito. Você recebe um backup com 12 peças prontas para ligar no Android. A combinação 1, 5, 6, 7, 8, 9, 10, 15, 16, 18, 19 e 24 é estável e cabe na bancada. Se não chegar a 60, reduzo primeiro a grade da fumaça.

## Arquivos

| Arquivo | Mudança |
|---|---|
| `src/ui/canvas/workbenchRenderer.ts`, `stripRenderer.ts`, `looks.ts` | peça na mão por cima; saída do fogo; mostrador no zoom; símbolo e contraste dos fios |
| `src/ui/hud/Bench.tsx`, `src/ui/input/strip.ts`, `hands.ts` | zoom, ponta que segue o dedo, foco do som, o que o guia aceita, medida de quadros |
| `src/ui/hud/guide.ts`, `Guide.tsx` (novos) | passos e lições, sem DOM; o cartão |
| `src/ui/audio/` (novo): `voices.ts`, `cues.ts`, `synthEngine.ts`, `music.ts`, `iosLifecycle.ts` | receitas; o que tocar em cada mudança; quem toca; fundo; liberar e retomar |
| `src/ui/hud/prefs.ts` (novo), `Options.tsx`, `NewGame.tsx`, `Report.tsx`, `AppShell.tsx`, `app.css` | volumes, vibração, contraste, guia |
| `src/ui/pwa/mobileGuards.ts`, `src/globals.d.ts` | tela acesa; tipo de `audioSession` |
| `src/i18n/pt-BR.ts`, `en.ts` | textos nos dois idiomas |
| `sons.html`, `tools/sons.ts` (novos) | página de escuta |
| `docs/etapas/etapa6/doze-pecas.json` (novo) | backup para medir no Android |
| `e2e/bench.ts`, `e2e/strip.spec.ts` | corte com o dedo pelo zoom; partida nova sem guia |

**Reaproveito:** `alongPath` e `pointOn` (`aim.ts`), `StripScene.active`, `frameAt` (`run.ts`), `seams` (`weld.ts`), `facingJoints`, `faultOf`, `spotOf`, `seal`, o molde de `steady.ts`, e `openGame`, `dismantle`, `finger` e `expectCrisp` dos testes. Nenhuma biblioteca nova. A chave `scrapyard-0g:hold` fica como está.

## Passos

Teste antes do código em cada um.

1. Copiar este plano para `docs/etapas/etapa6/plano.md` e `docs/planos/fase6/plano3.md`. Marcar as etapas 4 e 5 como feitas. Anotar os 30 objetos em "Depois do protótipo" e em `ideias-futuras.md`.
2. Parte A inteira. Já dá para jogar no Android e ver se o corte melhorou.
3. Receitas, motor de som, música e `sons.html`. **Parada: você ouve e aprova.**
4. Som no jogo, volumes e vibração.
5. Fios, tela acesa, medida de quadros e backup de 12 peças.
6. Guia e lições, já com som.
7. Regras (`mobile.md`, `pixel-art.md`, `sinais-atributos.md`, `oficio.md`, `desmonte.md`, `arquitetura.md`, `divergencias.md`), `AGENTS.md`, `README.md` e `PLANO.md`.
8. Entrego com a lista de comandos de git. Commit e push são seus.

## Conferência

**`npm test`**, também com `LC_ALL=en_US.UTF-8`, e `npm run build`:

- Toda peça quente e seca tem saída de fogo dentro do desenho, nos 4 giros; peça fria sem brasa não tem nenhuma.
- Zoom: escala inteira, e as 4 costuras com o mostrador cabem nos 4 celulares. Dedo em qualquer lugar corta igual, também perto da borda. O arraste que abre o zoom não corta nem move a ponta.
- Guia: os 15 passos na ordem, só com ações do motor, com Bobina e Cano em todo encaixe possível. Recarregar em qualquer ponto não perde nada e deixa terminar. Cada erro é recusado, e nada some da partida.
- Cada lição aparece na hora certa e some depois do primeiro acerto. Pular o guia mantém as lições; Pular a lição tira todas.
- Cada mudança da partida e cada tick da alavanca dá o som previsto; ação recusada, nenhum. Nunca mais de 8 vozes.
- 44 receitas, e a do Brilho baixo vazia. O backup de 12 peças passa no validador e liga sem fundir.
- `dist/` sai sem `sons.html`.

**`CI=1 npx playwright test`**, nos três navegadores; dedo e zoom, só no Chromium:

- A peça solta aparece por cima da prateleira enquanto é arrastada.
- As 4 costuras cortadas com o dedo pelo zoom, em pé e deitado, com pixel nítido.
- Partida nova até o laudo pelo guia, com mouse e com dedo, errando uma vez de propósito em cada gesto.
- Cada som, calculado sem alto-falante (`OfflineAudioContext`, que medi funcionar nos três) a partir de um servidor de desenvolvimento: não é mudo, não estoura, e as faixas diferem.
- Volumes e contraste continuam depois de recarregar; pixel nítido com os fios em alto contraste.
- Cartão e Pular, com 48 px, dentro da tela e fora do alvo nos 4 celulares, também no zoom e no laudo.

**Fora da suíte:** meço os quadros com o processador limitado em 4 vezes, e jogo o guia inteiro no navegador do app, em tamanho de computador e de celular.

**Só você:**

- Ouvir a página de sons.
- Ler os quadros por segundo no Android, com o backup de 12 peças.
- Conferir no Android a lista de armadilhas de `mobile.md`.
- Pôr na frente do jogo alguém que nunca o viu.

## Fica de fora

- **Pendente até haver aparelho:** iPhone (aba e instalado), Safari e Edge reais, e a opção de tocar com o iPhone no silencioso. O Edge usa o mesmo motor do Chrome, e o WebKit do Playwright cobre parte do Safari.
- **Depois do protótipo:** mais objetos, balcão, clientes e ferramentas melhores.

## O que você precisa saber

- **O maior risco é o som:** o resultado depende do seu ouvido, e a parada existe para isso. Espere uma ou duas rodadas de ajuste.
- **Você também verá as lições** dos objetos 2 a 6 uma vez, porque o aparelho ainda não sabe que elas foram aprendidas.
- **O guia trava bastante**, como você pediu. Se ficar chato, dá para soltar mudando a lista do que cada passo aceita.
