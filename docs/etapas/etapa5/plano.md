# Etapa 5: ligar, desmontar e arte (plano 3)

## Contexto

A etapa 5 do `docs/PLANO.md` é o desmonte: tirar as 24 peças dos 6 objetos à mão. Ao conferir o código, achei a etapa 4 parada no passo 6 de 9. O motor sabe ligar a criação (`switchOn` e `keep`, em `worldState.ts`), mas nenhuma tela chama essas funções: não há alavanca, laudo, fusão nem guardar. Por isso você não consegue dizer se o jogo é bom: hoje são só blocos numerados que se unem e se separam.

Este plano fecha as três coisas juntas: ligar, desmontar e a arte de verdade. Ele junta o `plano1.md` (Claude) e o `plano2.md` (Gemini), com cada ponto divergente conferido nas regras, no código ou medindo.

**Decisões suas:**

- **Etapa 4:** o que falta entra aqui, primeiro.
- **Dois lados da bancada:** `M` vira entre Desmontar (o objeto, nos 8×6 blocos) e Montar. Cada lado fica como estava.
- **Objetos em ordem:** começa na Pistola; terminar um libera o próximo; o liberado volta sem limite. O botão Repor sai.
- **Tesouro:** marca e valor-base × 1.5. Pegadinha: × 0.5.
- **Ponteira:** o jogador escolhe entre 3.
- **Acessibilidade:** uma opção, "Segurar em vez de arrastar".
- **Chave no modo Montar** une peças com parafuso.
- **Arte toda agora**, com a skill [pixels-for-ai](https://github.com/vicsantus/pixels-for-ai). Era o PixelLab até 29/12/2026: Victor comparou os dois na Pistola e escolheu a skill, que não custa a mais. Objeto com até 256×192 px; peça com 32×32 por bloco.
- **Desenho reto, visto de cima**, no estilo da referência mas sem a inclinação.
- **Criação guardada** aparece feita das peças dela, em miniatura.
- **Paradas:** só a amostra da Pistola, e depois o fim.

## Plano do Gemini: bate?

Bate no essencial, e achou falhas reais no meu. Duas decisões suas ele mudou sem avisar; estão marcadas com ⚠.

**Ele acertou, e eu mudei:**

| Ponto | Conferência |
|---|---|
| Tanque 35 × 1.5 = 52.5 estraga o save | Verdade: rodei o validador, e ele recusa 52.5 e aceita 53. Agora arredonda |
| Desenho inclinado não gira | Verdade, e era a falha mais séria. Você escolheu o reto |
| Tirar uma peça precisa mostrar o interior do objeto | Verdade: um PNG por objeto não basta. Agora é um chassi, com os sprites das peças por cima |
| Faltava a cara das criações e das peças fundidas | Verdade. Você escolheu a miniatura das peças |
| Faltava onde escolher o próximo objeto | Verdade |
| A Placa tinha 4 pinos sem gesto, e nenhum objeto tinha fios piratas | Verdade. Pinos definidos; o Tanque ganha 3 fios piratas |
| A réplica não descoberta perdia essa informação ao sair do objeto | Verdade: o campo na peça agora guarda se foi revelada |
| `persistence/` não pode ler o catálogo de objetos | Verdade: `purity.test.ts` reprova. Os ids ficam em `schema.ts` |
| Segurar parado não gera ação hoje | Verdade: depois de 350 ms, soltar não emite nada (`pointerController.ts:34`) |
| Inspeção no celular não tem pairar | Verdade: toca ou desliza, com a ponta 52 px acima do dedo |
| Botões estouram 360 px por causa do indicador `1/3` | Verdade: dá 404 px. O indicador sobe para a linha de leitura |
| Parafuso espanado é desenhado igual a solda torta | Verdade |
| Contorno, troca de cor e miniatura pedem o sprite em índices de paleta | Vale: resolve os três de uma vez |
| Fogo com redemoinho reforçado, desviando das peças, e respeito a "reduzir movimento" | Vale: testei, e sem o reforço a chama sobe reta |

**Ele errou, ou eu não segui:**

| Ponto | Por quê |
|---|---|
| ⚠ Segundo caminho grátis, para comparar na amostra | Você pediu uma ferramenta só. E ele não diz quem gera as imagens: seria você, no Gemini |
| ⚠ Objetos reduzidos a 192×160 para caber no plano grátis | Você decidiu até 256×192 |
| Dá para fazer tudo com as 40 gerações grátis | O tamanho cabe, a quantidade não. Pela documentação, cada imagem com paleta fixa gasta de 5 a 9 gerações: uma tentativa de cada já passa de 170 |
| Cortar o Cano antes da hora dá `MANCHA_TEMPERA` | O catálogo diz "risco queimado" e "estoura fumaça": é `RISCO_CORTE`, que soma Fumaça |
| Placa ganha +10 de Radiação "conforme catálogo" | O catálogo não traz número. Mantive o +10 como proposta, na tabela abaixo |
| Polidor em Montar limpa sujeira, só no visual | Nada disso vai no save, então a sujeira voltaria ao recarregar. Em Montar ele fica apagado |
| Campo `copy` no save | Sempre igual a `opened`. Saiu |
| Pinos como oitavo gesto | É a mesma mecânica dos fios: tocar na ordem certa. Continuam 7 |
| Desenhar o fogo é "arriscado a 60 quadros" | Ele é redesenhado 22 vezes por segundo, não 60. Medi 0.11 ms, e 0.03 pulando o vazio |
| Trocar a grade do fogo sozinho se o celular pesar | Fica para quando houver medida no Android |

**Segunda rodada dele, sobre o plano 3:** cinco cuidados, todos conferidos e aceitos.

| Cuidado | O que mudou |
|---|---|
| Criação dentro de criação não tem desenho próprio | Entra um ícone padrão de criação, que eu desenho |
| Ligar sem réplica precisa devolver o mesmo estado | Verdade: `worldState.test.ts:180` cobra. Só muda quando há réplica oculta, e aí a tela grava |
| O Termômetro lê 0 na Glândula | Verdade, e é mais geral: 6 das 12 leituras que confirmam tesouro dão tudo zero. A confirmação virou um aviso próprio |
| O validador deve recusar fixador repetido e objeto com as 4 peças fora | Entrou |
| A etiqueta só lê a prateleira, e o leque taparia a última linha | Verdade: `Tag.tsx:22` quebraria a tela. As duas correções entraram |

**O que nenhum dos dois dizia:**

- **O PixelLab não tem câmera reta de cima.** Nenhum valor do parâmetro de ângulo serve. O caminho da documentação é a ferramenta sem esse parâmetro (`create_image_pro_flash`), pedindo a vista no texto. A amostra prova se funciona.
- **"Depois de" tem dois sentidos:** ou trava, ou deixa fazer e causa erro. A tabela dos objetos agora separa.
- **O reforço de redemoinho tem dose:** forte demais, a chama se desmancha e perde altura. Ajusto na amostra.

## Parte A: ligar

Tudo do plano da etapa 4 que não foi feito, com as regras já aprovadas lá.

- Botão Ligar no topo e tecla `Espaço`, que não vale com o foco num botão. Falta prender alguma peça: a tela diz qual.
- 4 ticks por segundo, com a instabilidade subindo e as reações acendendo nas peças. Tocar pula para o fim. Nada mais recebe entrada enquanto roda.
- `Report.tsx`: nome, função, reações, conflitos, defeitos, tesouro, cada multiplicador e preço, com Guardar como peça e Desligar. No celular em pé, painel próprio.
- A fusão é gravada antes da animação. `Esc` fecha o laudo.

## Parte B: desmontar

O objeto mostra as 4 peças no chassi, presas por **fixadores**. Peça com todos soltos sai: arrastar até a prateleira, ou tocar em Guardar. Depois das quatro, a bancada mostra os 6 objetos para escolher, com os bloqueados apagados.

### Números que você aprova aqui

Não existem em nenhuma fonte e são palpite até você jogar. Ficam no topo de `src/engine/sim/work.ts`. Todo gesto tem a mesma leitura: o quanto **avançou** e a **tensão**, de 0 a 100. A agulha fica vermelha em 60; em 100 o erro acontece e fica na peça. No máximo 1 erro por fixador.

| Gesto | Como | O que sobe a tensão | Erro | Com "Segurar" |
|---|---|---|---|---|
| Parafuso (`6`) | 2 voltas, em círculo ou na vertical (1 volta = 64 px) | acima de 2 voltas/s; sentido errado; ponteira errada | `PARAFUSO_ESPANADO`; a cabeça só sai com um corte de 0.5 bloco | gira sozinho; soltar ao terminar |
| Corte (`8`) | seguir a costura | acima de 2 blocos/s; sair mais de 0.2 bloco da linha (0.12 com cano atrás) | `RISCO_CORTE` | anda a 1 bloco/s; soltar no fim |
| Fios e pinos (`9`) | tocar em cada um, na ordem | não há: a ordem errada já é o erro | `PONTA_CHAMUSCADA`; nos pinos, `RISCO_CORTE` | igual |
| Válvula (`6`) | girar até a faixa certa (10% do curso; 6% no Cofre) e manter 0.8 s | forçar o batente | `VALVULA_EMPENADA` | a agulha sobe; soltar na faixa |
| Núcleo (`9`) | erguer 1.5 bloco só no frio. Ciclo de 4 s: 2.2 frio, 0.4 aviso, 1.4 quente. Parado no quente não queima | mover quente; sair do trilho de 1 bloco | `MANCHA_TEMPERA` | sobe a 0.9 bloco/s; soltar no aviso |
| Peça viva (mão) | afagar 2.5 blocos, de 0.5 a 1.5 bloco/s | esfregar depressa; puxar agitada | `CICATRIZ_NECROSADA` | segurar até acalmar |
| Polir (`7`) | 2 passadas limpam; pronto com 90% limpo | 6 passadas no mesmo ponto, em mais de 20% da área | `RISCO_LIXA` | soltar quando brilhar |

- **Ponteiras:** sextavada, fenda-cruz e tri-lobada, em 3 botões quando a Chave está na mão, ou tecla `T`. A tri-lobada solta no sentido do relógio.
- **Fios:** humano, terra (preto tracejado) por último. Alienígena, âmbar por último. Orgânico, nervo cintilante por último. Pirata, a cor mente: o fio-gatilho sai primeiro, e quem o acha é o trajeto ou o Geiger. Todo fio tem listra e símbolo além da cor.
- **Pinos da Placa:** em pares opostos na diagonal.
- **Efeito dos defeitos:** a tabela de `oficio.md`, aplicada quando a peça sai. Dois casos do catálogo: a Lâmpada perde 30% do Brilho (95 vira 67), e a Placa ganha 10 de Radiação (65 vira 75, já faixa alta).
- **"Segurar" vale também** para a solda (soltar antes de 95% sai torta) e para mover peças: toca nela, toca no destino.
- **Interrupção** (ligação, aba fechada) não causa erro: o fixador volta ao começo.
- A linha de leitura explica cada erro, e é assim que se aprende a regra.

### Os 6 objetos

`→` trava: antes da hora nada acontece, e a tela diz o que falta. `⚠` deixa fazer antes, e causa o erro.

| Objeto | Fixadores por peça |
|---|---|
| 1 Pistola | **2 Célula:** tri-lobado → núcleo · **1 Cano:** costura, depois de tirar a Célula, que o aquece (⚠ `RISCO_CORTE`) · **3 Empunhadura:** sextavado e fenda-cruz, um meio espanado (começa com tensão 40) · **4 Bobina:** 3 fios humanos |
| 2 Rádio | **5 Antena:** sextavado e fenda-cruz · **6 Válvula de Áudio:** válvula · **7 Caixa-Preta:** 3 fios alienígenas · **8 Carcaça:** costura torta |
| 3 Geladeira | **9 Serpentina:** costura com cano atrás · **10 Compressor:** fio do dreno, depois 2 sextavados (⚠ `RISCO_LIXA`) · **11 Estabilizador:** tri-lobado · **12 Bandeja:** viva |
| 4 Drone | **13 Rotor:** 2 sextavados · **14 Lâmpada:** tri-lobado · **15 Bulbo:** viva · **16 Tanque:** 3 fios piratas, depois válvula (⚠ `RISCO_CORTE`) |
| 5 Motor | **17 Ventrículo:** viva, depois núcleo (⚠ `CICATRIZ_NECROSADA`) · **18 Glândula:** viva, depois 3 nervos (⚠ `CICATRIZ_NECROSADA`) · **19 Brânquia:** crosta para polir · **20 Válvula de Alívio:** válvula, depois costura (⚠ `VALVULA_EMPENADA`) |
| 6 Cofre | **23 Núcleo:** núcleo · **24 Selo:** tri-lobado, depois de tirar o Núcleo (⚠ `MANCHA_TEMPERA` no Núcleo) · **22 Fechadura:** válvula fina · **21 Placa:** 4 pinos |

### Tesouros

Duas pistas à vista e uma confirmação por ferramenta. Só conta se for confirmado **antes de tirar a peça** e se ela sair **sem defeito novo**. No Cano e na Placa também é preciso polir a crosta, antes ou depois de confirmar; ela não prende a peça.

| Objeto | Peça | Tesouro | Pistas na tela | Confirma | Valor-base |
|---|---|---|---|---|---|
| 1 | Cano | Liga rara sob fuligem | pixel dourado na quina; pintura fosca | Lupa ou Balança | 60 → 90 |
| 2 | Caixa-Preta | IA presa | LED em código; calor leve com tudo desligado | Estetoscópio ou Geiger | 120 → 180 |
| 3 | Compressor | **Réplica (pegadinha)** | brilho novo demais; névoa de solvente | Lupa ou Balança | 50 → 25 |
| 4 | Tanque | Contrabando no fundo falso | parafuso de outra escola; base torta | Balança ou Estetoscópio | 35 → 53 |
| 5 | Glândula | Organismo simbiótico | gotas; tremor irregular | Estetoscópio ou Termômetro | 120 → 180 |
| 6 | Placa | Brasão dinástico | relevo sob a crosta; quina turquesa | Lupa ou Balança | 130 → 195 |

**A confirmação é um aviso, não um número.** A agulha treme e a linha de leitura diz o que a ferramenta achou ("um ponto quente se mexe lá dentro"). O número mostrado continua o verdadeiro, mesmo quando é zero.

**Um ajuste no que você escolheu.** Se desmascarar a réplica baixasse o valor, valeria mais a pena não olhar. Então ela vale metade **sempre**, e a ferramenta só revela: quem não olhou descobre no laudo.

### Ferramentas e tela

- **Inspeção (`1` a `5`):** pairar no computador; tocar ou deslizar no celular. Vale no objeto, na bancada e na prateleira. Mostra o número exato do que a ferramenta mede. A etiqueta continua em três níveis.
- **Chave em Montar:** só entre sockets encostados, com qualquer ponteira. Limpo dá `SOLDA_LIMPA`; tensão 100, `PARAFUSO_ESPANADO`.
- **`M`** não vira durante um gesto, a alavanca ou o laudo.
- **Topo:** Menu, nome, dia, `M` e Ligar (só em Montar). Em tela estreita, em versão curta.
- **Celular em pé (360 px):** Inspecionar ou Girar, `6` a `9`, ▲ e ▼: 7 botões de 48 px com folga de 2 somam 352.
- **Celular deitado:** ferramentas em 2 colunas e 3 linhas, com 98 px de largura. Em 740×360 sobram 100.
- **Ponteiras e leque de inspeção:** faixa por cima da última linha da prateleira, nunca da bancada. O leque fecha ao escolher a ferramenta, e as ponteiras somem ao largar a Chave.
- **Etiqueta, inspeção e desenho da peça no objeto** leem de uma função só em `salvage.ts`, que monta a peça com os defeitos que ela já tem. É a mesma que a faz nascer ao sair.

## Parte C: arte

### PixelLab (trocado pela skill em 29/12/2026)

Ficou só para as 4 peças da Pistola, no teste grátis. O resto está em `arte/prompts.md`.

Gera pixel art já no tamanho certo, com a nossa paleta, e eu uso direto por MCP. Teste grátis: 40 gerações. Um mês de US$ 12: 2000. São 30 desenhos (24 peças e 6 chassis) mais o fundo da bancada; com 4 tentativas para cada, cerca de 720 gerações.

Julguei pela página e pela documentação: não rodei, e os exemplos são bichos, não máquinas.

**A amostra, no teste grátis:** a Pistola em até 200×200, as 4 peças dela giradas nos 4 sentidos, a paleta de 32 cores e o fogo saindo do Cano, ao lado da referência. São cerca de 26 gerações. Se o teste grátis não liberar a ferramenta que preciso, uso a mais simples, de 1 geração. Se a amostra não agradar, a reserva é o Retro Diffusion.

Parafusos, fios, válvulas, ferramentas e ponteiras têm 16×16 ou menos: esses eu desenho. Os prompts descrevem só o objeto, sem nome do jogo nem seu.

### No jogo

- Um PNG por peça e por chassi em `src/ui/canvas/art/`, que você pode retocar no Piskel. A pesquisa não traz cor em número: a paleta nasce aqui, e você a aprova na amostra.
- Na carga, cada PNG vira uma matriz de índices da paleta. Dela saem a troca de cor a 12 passos por segundo, o contorno único de 1 px em volta da engenhoca e a miniatura da prateleira.
- **Criação guardada:** chapa na cor da escola com as peças usadas em miniatura (até 6, já guardadas em `pecas_consumidas_resumo`); criação dentro de criação vira um ícone padrão. **Peça fundida:** o mesmo, com a cicatriz por cima. Nenhuma imagem nova.
- As 6 camadas de `pixel-art.md` e os sinais dos 12 atributos nas 3 faixas.
- Com "reduzir movimento" ligado no aparelho, o tremor vira ícone e a fumaça fica parada.

### Fogo e fumaça simulados

A técnica do [vídeo que você mandou](https://www.instagram.com/reel/DhX3NeJv0rb/): "Stable Fluids", de Jos Stam, 1999. A bancada vira uma grade; cada casa guarda calor e vento, e dois passos se repetem: **mover** e **equilibrar**. Ninguém desenha o fogo.

| Efeito | Como | Atributo |
|---|---|---|
| Fogo, fumaça, vapor, névoa fria, nuvem de fedor | simulação, com um só vento para todos | Temperatura +/-, Fumaça, Umidade com calor, Fedor |
| Faísca, gota, mosca, poeira, neve de radiação | partículas de 1 a 3 px | Energia, Umidade, Fedor, Gravidade, Radiação |
| Halo, geada, tremor, contração | paleta e deslocamento de 1 px | Brilho, frio, Vibração, Vivo |

- **Força:** o valor do atributo decide quanto a peça solta, então as 3 faixas saem naturais. O frio desce, o resto sobe.
- **Peças são obstáculo:** a fumaça nasce na borda e desvia, sem tapar parafuso nem fio.
- **Visual:** grade de 64×48 casas, suavizada até 1 px e cortada em faixas duras de cor.
- **Só enfeite:** fica em `ui/`, não muda número nem save. Roda a 22 passos por segundo, só quando alguma peça solta algo.
- **Custo medido no seu computador:** 0.44 ms por passo com tudo ligado, cerca de 1% de um núcleo. No Android não medi.

## Save, versão 3

```ts
// Em GameState. Peça dentro do objeto ainda não existe em `stock`: nasce ao sair.
salvage: { object: ObjectId; loose: FixadorId[]; stripped: FixadorId[]; out: PartId[]; marks: { part: PartId; defect: DefectId }[]; found: boolean; polished: boolean } | null;
opened: number;      // quantos objetos já abriu: semente dos fios piratas e das válvulas
unlocked: ObjectId;  // 1 a 6
// Em Peca:
tesouro?: { id: TesouroId; revelado: boolean };
```

- A migração de 2 para 3 mantém prateleira, bancada e criações, e começa com a Pistola.
- O sorteio usa o fluxo `v1|bench|<worldSeed>|<partId>|<step>` que `prng-relogio.md` já reserva, com `opened` no passo.
- O validador recusa objeto, fixador ou tesouro inventado, fixador repetido ou em `loose` e `stripped` ao mesmo tempo, peça de outro objeto em `out`, 4 peças em `out` (aí `salvage` é `null`) e objeto acima de `unlocked`.
- A posição de cada cicatriz no sprite é calculada, não salva.
- A opção "Segurar" é do aparelho: `localStorage`, chave `scrapyard-0g:hold`.

## Arquivos

| Arquivo | Mudança |
|---|---|
| `src/engine/types/schema.ts` | estado acima e as listas de ids |
| `src/engine/content/objects.ts` (novo) | os 6 objetos: posição das peças, fixadores, ordem, tesouro |
| `src/engine/sim/work.ts` (novo) | números e julgamento dos 7 gestos, no molde de `advance` e `finishOf` de `weld.ts` |
| `src/engine/sim/salvage.ts` (novo) | soltar fixador, marcar erro, inspecionar, tirar peça, trazer objeto |
| `src/engine/sim/worldState.ts` | `newGame` com prateleira vazia e Pistola; ligar revela a réplica; sai `restock`, que vai para `test/helpers.ts` |
| `src/persistence/migrations/registry.ts`, `validator.ts` | versão 3 |
| `src/ui/input/pointerController.ts`, `hands.ts` | apertar e soltar parado; teclas `1` a `9`, `M`, `T`, `Espaço` |
| `src/ui/input/strip.ts` (novo) | gestos do lado Desmontar |
| `src/ui/canvas/fluid.ts` (novo) | a simulação. Sem DOM, testada em Node |
| `src/ui/canvas/palette.ts`, `sprites.ts`, `effects.ts` (novos); `workbenchRenderer.ts`; `art/` | paleta, sprites em índices, partículas, camadas |
| `src/ui/hud/Report.tsx` (novo); `Bench.tsx`, `Tag.tsx`, `Options.tsx`, `app.css` | alavanca, laudo, escolha do objeto, barra, leitura exata, opção |
| `src/i18n/pt-BR.ts`, `en.ts` | textos novos nos dois idiomas |
| `tools/paleta.ts` (novo), `arte/prompts.md` | acerta a imagem gerada na paleta; os prompts usados |

**Reaproveito:** `switchOn`, `keep`, `loose`, `join`, `seams`, `newPart`, `lay`, `Sfc32Stream.fromDomain`, os textos `t.report`, `toCode` e `seal`. Nenhuma biblioteca nova no jogo.

## Fica de fora

- **Etapa 6:** som, volumes, vibração, primeiros minutos, 60 quadros por segundo medidos, aparelhos reais.
- **Depois do protótipo:** upgrades das ferramentas, jato criogênico (aqui se espera o frio), clientes, os outros 18 tesouros do catálogo.

## Passos

Teste antes do código em cada um.

1. Copiar este plano para `docs/etapas/etapa5/plano.md` e `docs/planos/fase5/plano3.md`. Atualizar as regras: `oficio.md`, `catalogo-pecas.md`, `tesouros-estoque.md`, `pixel-art.md`, `mobile.md`, `dados.md`, `arquitetura.md`, `visao.md`, `divergencias.md`.
2. Parte A inteira. A partir daqui dá para montar e ligar em `npm run dev`, se quiser espiar.
3. Paleta, `tools/paleta.ts`, `fluid.ts` e prompts. **Parada: amostra da Pistola.** O código segue com formas simples até a arte ser aprovada.
4. Motor do desmonte: objetos, gestos, defeitos, tesouros, save 3.
5. Tela: dois lados, barra, ponteiras, inspeção, escolha do objeto.
6. Gestos na Pistola, depois nos outros cinco, e a opção Segurar.
7. Chave no modo Montar. Sai o Repor.
8. Arte aprovada no jogo: sprites, camadas, sinais, fogo e fumaça. Feito em 29/12/2026, com o fundo da bancada.
9. Testes de navegador, `AGENTS.md`, `README.md` e `PLANO.md` (a etapa 6 perde a arte).
10. Entrego com a lista de comandos de git. Commit e push são seus.

## O que depende de você

Nada na arte: não precisa assinar o PixelLab. O texto de antes da troca: criar a conta grátis e conectar pelo comando da [página deles](https://www.pixellab.ai/mcp), com a sua chave. Ela não vai para o repositório nem para a conversa. Se aprovar a amostra, assinar um mês (US$ 12) e cancelar depois.

## Conferência

**`npm test`:**
- Cada gesto: certo, rápido demais, errado, interrompido e no modo Segurar. Cada erro grava o defeito previsto e o efeito no atributo, uma vez só.
- Os 6 objetos rendem as 24 peças; todo `→` trava e todo `⚠` causa o erro dele; fixadores a 1 bloco ou mais um do outro.
- Fios piratas mudam de um objeto para o outro, e são os mesmos ao recarregar.
- Tesouro: confirmado e limpo vale; não confirmado, com defeito ou tirado antes, não. As 6 peças passam no validador, com o Tanque em 53. Réplica vale 25 sempre.
- Cada confirmação avisa, inclusive nas 6 em que o número é zero.
- Ligar sem réplica devolve o mesmo estado; com réplica oculta, revela e grava.
- 300 sequências sorteadas de ações: nada some, duplica nem reprova no validador.
- Save das versões 1 e 2 abre na 3. `purity.test.ts` passa.
- Cada PNG: tamanho certo, só cores da paleta, até 15 cores, margem de 2 px.
- Simulação: equilibrar reduz o ar acumulado; sem fonte, tudo se apaga; nenhum número estoura em 10 mil passos; pular o vazio dá a mesma imagem.
- `tsc` e `node docs/etapas/etapa1/conferir.mjs`.

**`CI=1 npx playwright test`**, nos três navegadores:
- As 3 montagens do catálogo até o laudo, com nome e preço iguais aos do `npm run ligar`. Fusão, e recarregar no meio dela.
- Os 6 objetos desmontados do começo ao fim com mouse; com o dedo e com Segurar, no Chromium.
- Defeito, tesouro e réplica continuam depois de recarregar.
- Botões de 48 px dentro da tela nos 4 celulares, nos dois lados, com ponteiras e leque abertos.
- Nitidez nas telas de hoje, com a arte e o fogo. Os testes que usam as 24 peças passam a importar uma partida pronta.

**Na tela:** jogo os 6 objetos e as 3 montagens no navegador do app, em tamanho de computador e de celular.

**Só você:** jogar no computador e no Android e decidir se continua. As etapas 4 e 5 só ficam "feitas" depois disso.

## O que você precisa saber

- **É a maior etapa até aqui.** Com parada só na amostra, um gesto ruim só aparece no fim.
- **Peça de 1 bloco não chega ao detalhe da referência:** lá cada desenho tem cerca de 75×75 pixels, e aqui são 32×32.
- **O maior risco é a vista reta de cima no PixelLab**, que ele não oferece como opção pronta. A amostra decide isso antes de você pagar.
- **Pelos termos do PixelLab, a imagem é sua**, também para vender o jogo. A única proibição que achei é treinar outra IA com ela. Não li a licença Open RAIL-M que eles citam.
- **iPhone real continua sem teste.**
