# Etapa 4: bancada (plano 3)

## Contexto

O motor da etapa 3 já está na `main`, mas só roda no terminal. A tela ainda mostra um bloco de teste. Esta etapa liga os dois: pegar peças da prateleira, encaixar, soldar, puxar a alavanca e ver o que virou, no computador e no celular, com arte provisória. No fim dela você joga e decide se montar e ligar é divertido, antes de investir em desmonte e arte.

Este plano junta o `plano1.md` (Claude) e o `plano2.md` (Gemini), com cada ponto divergente conferido nas regras, no código ou rodando.

**Decisões suas:**
- **Separar peças soldadas:** botão Arrancar. As duas ficam com o defeito Solda torta. Fita e arame saem sem marca.
- **Ligou e ficou estável:** laudo, e você escolhe entre Guardar como peça e Desligar. Fusão não tem volta.
- **Peças acabaram:** botão Repor peças, provisório, sai na etapa 5.
- **Sockets desalinhados:** cordão de solda até 2 blocos, arame até 4.
- **Prateleira sempre à vista**, 6 colunas em todo aparelho, sem gaveta. Troca a sua decisão de 27/12.
- **Etiqueta** com três níveis para tudo: "Temperatura alta", "Brilho médio". O lado negativo tem nome próprio: Frio, Dreno, Empuxo.
- **Git:** trabalho direto na `main`; commit e push são sempre seus.

## Plano do Gemini: bate?

Bate no essencial, e achou falhas reais no meu. As suas decisões estão todas lá, menos as palavras da etiqueta, que ele trocou sem avisar. Você já escolheu.

**Ele acertou, e eu mudei:**

| Ponto | Conferência |
|---|---|
| Parar no meio da solda não custava nada | Verdade, simulei: na minha regra, 5 s parado ainda saía limpa. Agora conta distância **e** tempo |
| Faltava a peça subir acima do dedo, e 28 px na ferramenta contraria a divergência 17 | Verdade. Vale 52 px CSS para as duas, só no toque |
| Cortar 8 px de cada lado esconde sockets da borda em telas de 240 px lógicos | Verdade. Fica a rolagem lateral de `mobile.md` |
| `test/save.test.ts` apagaria a migração de verdade ao subir a versão | Verdade: linha 70 |
| Peças presas por fita ou arame também andam juntas | Verdade: eu só falava das soldadas |
| Tirar só a fita sem estragar a solda vizinha | Vale: tocar nela com o Remendo remove só aquela junta |
| Giro na mão só vale ao soltar | Verdade: senão `Esc` não desfaz |
| Guardar a cena de antes da fusão para a animação | Verdade: as peças sumiriam no primeiro quadro |
| Laudo não cabe sobre a prateleira no celular em pé | Verdade: ali ele abre em painel próprio |
| `stroke()` e `fillText()` borram e reprovam o teste de nitidez | Verdade: só `fillRect` |
| Exigência de "tudo preso" fora de `problem()` | Vale: os testes da etapa 3 ligam montagens que ela recusaria |
| `page.clock` nos testes de ritmo | Funciona: testei no Chrome, e o relógio falso controla também a hora dos eventos |
| Prateleira por botões ▲ ▼, ordem do `Esc`, objetos em inglês, "Feita de" também na criação | Vale |

**Ele errou, ou eu não segui:**

| Ponto | Por quê |
|---|---|
| Ímã de encaixe com raio de 0.45 bloco | Não faz nada. A casa mais próxima já fica a no máximo 0.5 em cada eixo: em 200 mil soltadas, nenhuma outra estava ao alcance. Uso 0.8 |
| Miniatura de 8×8 px por célula | A peça 1×1, que são 10 das 24, teria de 8 a 12 px CSS no celular, uns 2 mm. Uso 16 por célula, e 10 só nas de 3 células |
| Solda aceita o ponto tocado **ou** a ponta deslocada | Os dois ficam a cerca de 1 bloco e podem cair em juntas diferentes. Regra única: toque curto vale onde o dedo está; arraste vale na ponta |
| Tirar os 20 px do topo no celular deitado | Contraria `mobile.md` sem avisar, e não precisa: a bancada acaba em 260 de 280 px na tela mais baixa |
| Validador recalcula giro, sobreposição e alcance | Seria a geometria do motor copiada em `persistence/`. Se vier sobreposta num backup forjado, dá para arrastar, e a alavanca recusa com o motivo |
| `Math.max(1, ...)` no valor-base | Você já recusou na etapa 3. Repeti a conta de 1 a 2080: nunca chega a 0 |
| Criação com 0 ou 1 atributo "corromperia saves legítimos" | Não vi nenhuma em 8596 criações, todas com 3. Aceitar de 0 a 3 não custa nada, então aceito |
| `ObjectId` e mudança em `parts.ts` | Sobra: são 4 peças por objeto, na ordem. Basta a lista de nomes em `i18n/` |

**O que nenhum dos dois dizia:** com 52 px fixos acima do dedo, a **última linha da bancada fica fora de alcance** no Android deitado dentro do navegador. Ela vai de 228 a 260 px, e a ponta só chega a 228. O deslocamento passa a encolher até zero perto da borda de baixo.

**Correção do que eu disse na pergunta da prateleira:** não são 3 linhas em qualquer tela. No Android de 720p em pé, dentro do navegador, cabem 2. Nas outras 11 telas que calculei cabem 3 ou mais.

**Cabos não quebram o equilíbrio.** Em 120 trios sorteados, o melhor preço de cada um: 2.29 × o valor-base com peças encostadas, 2.32 com solda de até 2 blocos e 1.67 com arame de até 4.

## Números e regras que você aprova aqui

Não existem em nenhuma fonte. Os da solda ficam no topo de `weld.ts`, para ajustar jogando.

| Regra | Valor |
|---|---|
| Ritmo bom | de 0.6 a 2 blocos por segundo, medido a cada 100 ms |
| `SOLDA_LIMPA` | 70% da distância **e** 70% do tempo no ritmo bom; senão, `SOLDA_TORTA`. Na simulação, um gesto natural de 1 bloco sai limpo entre 0.9 e 1.7 s |
| Fim da linha | aos 95% do caminho a solda se completa |
| Soltar no meio | antes de 1/4, nada acontece; depois, sai `SOLDA_TORTA`. `Esc` conta como soltar |
| Sistema interrompe o toque, ou a aba fecha | a solda não acontece e nada se perde |
| Chama | dourada no ritmo bom, branca rápida demais, fumacenta devagar demais |
| Alcance | em linha reta, entre os pontos dos sockets |
| Ímã ao soltar | até 0.8 bloco, para qualquer par de sockets frente a frente; no empate, energia com energia e fluido com fluido. O fantasma aparece antes de soltar |
| Toque × arraste | 8 px CSS no dedo, 4 no mouse |
| Arrancar | cada peça ganha 1 `SOLDA_TORTA` (0.06) por solda desfeita |
| Ligar exige | 2 peças ou mais, todas presas umas às outras. Se faltar, a tela diz qual está solta |
| Fundiu | a peça nova vai para a primeira vaga livre; as que escaparam ficam na bancada, sem juntas |
| Repor peças | uma de cada peça do catálogo que não estiver na prateleira nem na bancada |

## Como vai ser

**Mão (padrão).** Arrastar pega a peça, com tudo que estiver preso nela. Soltar na prateleira guarda ou muda de vaga. Soltar em lugar inválido devolve à origem. Tocar seleciona e fixa a etiqueta; pairar 0.35 s só mostra, e segurar 0.35 s no dedo também abre. Setas movem a peça selecionada.

**Girar:** botão direito, roda ou `R`; no toque, o botão ⟳, com peça na mão ou selecionada. Sobre a prateleira, a roda troca as linhas.

**Maçarico (`8`).** Os lugares soldáveis ficam marcados. Entre sockets frente a frente, a linha é a borda de 1 bloco; entre desalinhados, a reta entre eles. Começa por qualquer ponta. Se duas linhas saem do mesmo socket, vale a da direção do movimento.

**Remendo (`9`).** Tocar numa junta livre passa fita; tocar em fita ou arame remove; puxar de um socket a outro estica arame. Sempre `GAMBIARRA`, sem ritmo.

**Alavanca (`Espaço`).** Os ticks passam a 4 por segundo, com a instabilidade subindo e as reações acendendo nas peças. Tocar pula para o fim. Depois vem o laudo: nome, função, reações, conflitos, defeitos, cada multiplicador e preço.

**`Esc`, nesta ordem:** devolve a peça, encerra a solda ou o arame, fecha o laudo, volta à mão, fecha a etiqueta, abre o menu.

**Etiqueta:** nome, objeto de origem e dia (ou "Feita de: ..."), níveis dos atributos, `Blindado` ou `Isolante`, "instável" se fundida, defeitos e o botão que couber: Travar, Guardar na prateleira, Soltar juntas (só fita e arame) ou Arrancar.

**Arte provisória:** retângulos na cor da escola, com o número do catálogo em pixels, o mesmo do `npm run ligar`. Sockets de energia, fluido e comuns diferem em cor e forma. Solda limpa, torta, fita e arame têm desenhos diferentes, e os defeitos aparecem na peça.

| Tela | Arranjo |
|---|---|
| Computador | bancada à esquerda, prateleira à direita, ferramentas embaixo |
| Celular deitado (altura até 500 px CSS) | igual, com as ferramentas em coluna à esquerda |
| Celular em pé | bancada, linha de leitura, prateleira, ferramentas |

O CSS posiciona tudo; o canvas lê onde ficaram a bancada e a prateleira e desenha em pixel inteiro. Cada vaga mede 36 px lógicos e nunca menos de 44 px CSS.

## Save

```ts
interface Owned  { peca: Peca; slot: number; day: number; pinned: boolean }
interface Placed { id: string; x: number; y: number; turns: Turns }
// GameState perde testBlock e ganha:
nextId: number; stock: Owned[]; bench: Placed[]; joints: Conexao[];
```

- Toda peça mora **uma vez só** em `stock`, e a bancada guarda apenas o `id`. Fechar a aba a qualquer momento não some nem duplica peça.
- A fusão é gravada **antes** da animação. O laudo estável não é gravado: reabrir e puxar de novo dá o mesmo resultado.
- `SAVE_VERSION` 2. A partida nova nasce com as 24 peças. A migração apaga `testBlock` e abre com a prateleira vazia e o botão Repor, porque `persistence/` não pode importar o catálogo.
- O validador confere a forma de cada peça, ids conhecidos (um defeito ou nome inventado quebraria a tela), números na faixa, `id` e vaga únicos, `nextId` maior que todos os ids, posição dentro da grade, e bancada e juntas apontando para o que existe.

## Arquivos

| Arquivo | Mudança |
|---|---|
| `src/engine/types/schema.ts` | estado acima; listas de ids para o validador; `pecas_consumidas_resumo` (até 6) em criação e fundida; `historico_reacoes` no `Resultado` |
| `src/engine/sim/worldState.ts` | saem `moveBlock` e `rotateBlock`; entram mover e girar em bloco, guardar, travar, juntar, soltar, arrancar, conferir se pode ligar, ligar, guardar criação, repor |
| `src/engine/sim/weld.ts` (novo) | números da solda, lugares soldáveis e o julgamento do ritmo |
| `src/engine/sim/workbench.ts` | preenche os dois campos novos |
| `src/persistence/migrations/registry.ts`, `validator.ts` | versão 2 |
| `src/ui/input/pointerController.ts` | toque × arraste × segurar, `8`, `9`, `Espaço`, ordem do `Esc` |
| `src/ui/canvas/workbenchRenderer.ts` | peças, sockets, juntas, prateleira, chama, números 3×5 e destaques |
| `src/ui/hud/Bench.tsx`; `Report.tsx` e `Tag.tsx` (novos); `app.css` | tela, laudo, etiqueta e os 3 arranjos |
| `src/i18n/pt-BR.ts`, `en.ts` | textos novos, níveis com gênero certo e os 6 objetos |
| `test/`, `e2e/` | os que usam o bloco de teste passam a usar peças; `save.test.ts` devolve a migração original em vez de apagar |

**Reaproveito:** `powerOn`, `problem`, `lay`, `facingJoints` e `sqrtDet` (`engine/`), `newPart` e `PARTS` (`engine/content/parts.ts`), `writeName` (`i18n/names.ts`), os textos `t.report`, `watchCanvas`, `turned`, e a gravação de `AppShell.tsx`, que não muda. Nenhuma biblioteca nova.

## Fica de fora

- **Etapa 5:** chave e parafuso, polidor, cortador, inspeção, modo Desmontar (`M`, `1` a `7`), encaixar com dois toques em vez de arrastar.
- **Etapa 6:** som, sinais dos atributos, cabo que balança (aqui a curva é fixa), contorno único.
- **Sem etapa ainda:** filtro por escola; cliente na etiqueta, que depende do balcão; lupa flutuante, porque a regra aceita ponta deslocada **ou** lupa.
- **Sai do plano:** tecla `P`, que abria a gaveta.

## Passos

Teste antes do código em cada um.

1. Copiar este plano para `docs/etapas/etapa4/plano.md` e `docs/planos/fase4/plano3.md`.
2. Regras: `oficio.md`, `mobile.md`, `tesouros-estoque.md`, `dados.md`, `arquitetura.md`, `visao.md`, `divergencias.md`.
3. Motor: estado, ações da bancada, solda.
4. Save: versão 2, migração, validador.
5. Tela: arranjos, prateleira, pegar, mover, girar e encaixar, etiqueta.
6. Maçarico e remendo. **Paro aqui para você testar o ritmo no celular** e pedir ajuste.
7. Alavanca, ticks, laudo, fusão, guardar e repor.
8. Testes de navegador, `AGENTS.md`, `README.md` e `PLANO.md`.
9. Entrego os arquivos com a lista de comandos de git para você. Commit e push na `main` publicam o site.

## Conferência

**`npm test`:**
- Mover e girar em bloco, inclusive com arame; fora da grade ou por cima de outra, nada muda. Peça travada não sai.
- Ritmo: bom, rápido, lento, parada no meio, metade rápida, 69% e 70%, solto antes e depois de 1/4, toque interrompido.
- Alcance de 2 e 4 blocos no limite e logo acima; socket ocupado não aceita outra junta.
- Arrancar marca as duas peças; tirar fita não marca nem mexe na solda vizinha.
- Em 300 sequências sorteadas de ações, nenhuma peça some, duplica, sobrepõe ou reprova no validador.
- Guardar uma criação e usá-la em outra; o mesmo com uma peça fundida.
- Save da versão 1 abre na 2; backup com peça impossível é recusado.

**`npm run e2e`:**
- As 3 montagens do catálogo, do começo ao fim: com mouse e teclado nos 3 navegadores do CI, e só com o dedo no Chromium, o único que o Playwright controla por toque. Nome e preço iguais aos do `npm run ligar`.
- Solda ruim de propósito baixa o preço e muda o desenho.
- Recarregar no meio da montagem, da solda e da fusão.
- Redimensionar e girar a tela com peça na mão; segundo dedo não rouba a peça.
- **O dedo alcança as 48 casas da bancada** nas telas pequenas, em pé e deitado.
- Botões de 48 px ou mais e ao menos 2 linhas de prateleira na menor tela; nitidez nas 12 telas de hoje e em 360×560.

Para terminar mais cedo, `npm test`, `tsc` e `conferir.mjs` rodam ao mesmo tempo. O e2e vem depois, porque refaz o build, e já divide os testes entre processos.

**Na tela:** jogo as 3 montagens no navegador do app, em tamanho de computador e de celular.

**Só você pode conferir:** jogar no computador e no Android e decidir se continua. A etapa só fica "feita" no `PLANO.md` depois disso.

## O que você precisa saber

- **O ritmo da solda é um palpite.** Os números saíram de simulação, não de jogo. É o que mais deve mudar no passo 6.
- **iPhone real continua sem teste.** O WebKit do CI cobre só mouse e teclado.
- **Suas criações se acumulam na prateleira**, porque ainda não há venda. Repor só completa o catálogo, sem duplicar.
