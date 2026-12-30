# Etapa 7: balcão e dinheiro

**Feita em 30/12/2026.** Victor jogou o Balcão, gostou, e pediu metas de médio e longo prazo: viraram a etapa 7B do [plano final](../../PLANO-FINAL.md). Os defeitos que ele achou ao jogar ainda vão ser contados.

Aprovado por Victor em 30/12/2026, depois de duas revisões do Gemini. Onde o texto de antes e a seção [Regras fechadas](#regras-fechadas) brigarem, vale ela.

## Contexto

Hoje a criação ganha um preço no laudo e ninguém paga. Os objetos são grátis e sem limite, e o dia nunca passa do 1. No fim desta etapa, dá para comprar sucata, vender o que se montou e fechar o dia, e o preço do laudo passa a ser dinheiro.

O tema é da [etapa 7 do plano final](../../PLANO-FINAL.md). As decisões estão em [visao.md](../../regras/visao.md).

## O que a simulação mostrou

Medi com o motor real e três jogadores de mentira: o **cuidadoso** testa 8 montagens antes de escolher e quase não erra; o **apressado** testa 3 e erra bastante; o **preguiçoso** só revende peça solta. Foram 12 partidas de 60 dias para cada um.

| Jogador | Dia 20 | Junta 4500, a taxa do setor 2 | Lotes do governo em 60 dias | Travou |
|---|---|---|---|---|
| Cuidadoso | 4846 cr | no dia 18 (de 12 a 29) | 0 | nunca |
| Apressado | 1996 cr | metade das partidas não junta em 60 dias | 1 | nunca |
| Preguiçoso | 283 cr | nunca | 17 | nunca |

São os 15 a 20 dias por setor que o plano final pede. Os números de partida:

| Número | Valor |
|---|---|
| Dinheiro inicial | 150 cr |
| Visitas por dia | 3: uma traz objeto, duas compram |
| Preço pedido por um objeto | 1.1 × a soma dos valores-base, ±10%: de 277 a 726 cr. Era 1.2: com ele, só 33% das partidas do apressado juntavam os 4500 |
| Conta de luz | 40 cr por dia |
| Dívida | metade de cada venda paga |

Com os 32 pesos que faltavam ajustados, o melhor comprador muda de verdade: a Colecionadora é a melhor em 22% das montagens, e ninguém passa disso. O limite pedido é 35%.

**Três coisas para vigiar:**

- **A dívida quase nunca acontece.** Nenhum dos três jogadores ficou devendo. Ela começa a pesar na etapa 12, com ferramentas e fundição.
- **O apressado cresce devagar demais.** Se você sentir isso jogando, o preço pedido desce.
- **A simulação ainda não conta** tesouros nem os 30% a mais que o Cientista paga por anomalia. Entram no passo 3.

## Como fica o Balcão

O cliente senta do outro lado da bancada. O arranjo aproveita o que já existe: a área de 8×6 blocos mostra **o objeto** quando ele vende, e **o cliente** quando ele compra.

**Cliente vendendo**, no computador:

```
┌────────────────────────────────────────────────────┐
│ ≡  Oficina 1   Dia 3   412 cr   [BALCÃO][Desm][Mont]│
├─────────────────────────────┬──────────────────────┤
│                             │  (o_o) Contrabandista │
│     O objeto fechado,       │  "Isso aí? Peça boa." │
│     no tamanho de sempre,   │  Pede       340 cr    │
│     com as pistas à vista   │  Você    [-] 280 [+]  │
│                             │  Paciência ■ ■ ■ □ □  │
│                             │  [Oferecer] [Aceitar] │
│                             │  [Recusar]            │
├─────────────────────────────┴──────────────────────┤
│ 1 2 3 4 5  inspeção                                │
└────────────────────────────────────────────────────┘
```

**Cliente comprando**, no celular em pé (360 px):

```
┌──────────────────────┐
│ ≡ 412 [B][D][M]      │ 48
├──────────────────────┤
│ (^_^) Cultivadora    │
│ "Tem algo vivo?"     │
│ Mostrou: Estufa Neo  │ lugar da bancada
│ Você    [-] 390 [+]  │
│ Paciência ■■■■■□□    │
│ [Oferecer] [Outra]   │
├──────────────────────┤
│ ▣  ▣  ▣  ▣  ▣  ▣     │ a prateleira: toque na peça
│ ▣  ▣  ▣  ▣  ▣  ▣     │ para mostrar
└──────────────────────┘
```

- `M` passa ao próximo lado. Na barra, os três lados viram três botões de 48 px. Em 360 px cabem junto do dinheiro; o nome da oficina sai da barra ali.
- Se o cliente traz objeto no celular, o painel dele fica embaixo, no lugar da prateleira.
- Os objetos comprados esperam na fila. No lado Desmontar, a lista de hoje passa a mostrar a fila.
- **Sem cliente:** o Balcão mostra o sino (próximo cliente) e **Fechar oficina**.

## Regras do balcão

**Dia.** Três visitas sorteadas com o `world` da partida, sem repetir cliente no mesmo dia, sempre na ordem compra, vende, compra. O sino chama cada uma. "Fechar oficina" vale a qualquer hora; se ainda houver visita, avisa antes. O resumo mostra vendas, compras, conta de luz, dívida e saldo.

**Paciência.** Pegar uma ferramenta de inspeção gasta 1 ponto, e ela serve para o objeto inteiro. Cada oferta gasta 1; oferta absurda, 2. Acabou, ele vai embora. Com a paciência desligada em Opções, só vale o limite de 3 rodadas.

**Barganha.** Cada cliente tem um limite, que sobe um pouco por rodada. A cara dele diz onde você está:

| Expressão | Vendendo a ele, o seu preço está |
|---|---|
| Olhos brilhando | abaixo de 90% do limite: fechou, e você pediu pouco |
| Sorriso | até o limite: fechou |
| Suspiro | até 15% acima: quase |
| Raiva | mais que isso: gasta 2 pontos |

Ao comprar dele, é o mesmo ao contrário.

| Cliente | Paga até | Cede por rodada | Paciência | Recusa |
|---|---|---|---|---|
| Caminhoneiro | 1.00 | +4%, +2% | 3 | Barulho ou Vibração ≥ 85 |
| Colecionadora | 1.20 | nada | 4 | qualquer defeito |
| Contrabandista | 1.00 | +5%, +5% | 3 | |
| Bio-Cultivadora | 0.95 | +5%, +3% | 7 | |
| Inspetor | 1.00 | +3%, nada | 5 | Radiação ≥ 15 |
| Novato | 0.90 | +10%, +10% | 6 | Radiação ou Vivo > 50 |
| Cientista | 1.05, varia ±8% | +5%, nada | 5 | |
| Revendedor | 0.95 | nada, +10% | 5 | |

"Paga até" multiplica o preço que o motor calcula para ele. O Cientista paga ainda 30% a mais por anomalia.

Dois números mudam o que já estava escrito nas regras:

- **Todos os limites desceram 15%.** A Colecionadora ia até 140%, e o Caminhoneiro tinha 15% de urgência. Com esses valores cheios, o cuidadoso tem 6900 créditos no dia 20, em vez de 4900, e o setor acaba cedo demais.
- **O Inspetor recusa Radiação a partir de 15**, e não acima de zero. O laudo só mostra atributo a partir de 15, e uma recusa por algo que não aparece na tela pareceria injusta.

**O que se vende.** Criação, peça solta e objeto fechado, sempre da prateleira ou da fila. Peça travada pelo pino não aparece. Objeto fechado sai por menos do que custa: revender sem abrir nunca dá lucro.

**Laudo.** Abaixo do preço de referência, uma linha para cada cliente que você já atendeu, do que paga mais ao que paga menos. Quem recusa aparece com o motivo.

**Tesouro.** Metade dos objetos vem sem segredo. Sem segredo, não há pista na tela. Contar ou calar fica para a etapa 8: nesta, quem acha só compra barato.

**Governo.** Se o dia começa sem objeto, com menos de 4 peças, sem criação e sem dinheiro para o objeto mais barato, chega um lote grátis do programa de reciclagem: uma Pistola ou, se já liberado, um Rádio, por sorteio, sem segredo. Ele vai direto para a bancada.

**Luz cortada.** Com dívida, a oficina escurece um pouco. Nesta etapa, nada para de funcionar; isso vem com a prensa, na 12.

## Dia 1 e guia

A Pistola chega do programa do governo, e os 15 passos continuam iguais. Entram três:

| # | O cartão pede | Conclui quando |
|---|---|---|
| 16 | Ir ao Balcão | lado Balcão |
| 17 | Tocar o sino, mostrar a criação ao Contrabandista e oferecer | vendida |
| 18 | Fechar oficina | dia 2 |

Bobina e Cano dão uma arma improvisada: no laudo, 152 créditos. O Contrabandista é quem mais paga por ela, até 219, e o Novato oferece 68. É a primeira lição de escolher o comprador, e ela só aparece no laudo depois de conhecer os dois.

## O save, versão 4

| Campo | Para quê |
|---|---|
| `money`, `debt` | dinheiro e dívida, em inteiros |
| `client`, `visits` | quem está no balcão, com paciência, rodada, ferramentas já usadas e o objeto que trouxe; e quem ainda vem hoje |
| `queue` | objetos comprados e fechados |
| `sales` | os vetores das 12 últimas vendas, para a saturação |
| `met` | clientes já atendidos, para o laudo |
| `today` | entradas e saídas do dia, para o resumo |
| `lineageLedger` | cada criação e fusão: de que veio, em que dia e a quem foi vendida |
| `Salvage.seed`, `Salvage.secret` | o sorteio dos fios e válvulas daquele objeto, e se ele tem segredo |
| `Peca.laudo` | os dados que o motor usou no preço: uns 200 bytes por criação |

- O objeto do cliente já nasce como um `Salvage`. As mesmas funções que inspecionam e desenham o objeto na bancada servem para o Balcão.
- O laudo guardado não leva os defeitos: eles saem da própria peça, que pode ganhar marca depois. Nada disso muda o que a criação vale como ingrediente.
- **Partidas de hoje:** ganham 150 créditos, mantêm tudo, e o objeto aberto continua com o segredo dele. O primeiro dia não tem visitas: é só fechar a oficina. Criação guardada antes não tem laudo, e é vendida como peça comum, por cerca de metade.

## Regras fechadas

Decisões de Victor em 30/12/2026, e as contas que faltavam.

| Assunto | Regra |
|---|---|
| Visita | Um comprador leva **uma coisa**. Fechou, vai embora. "Outra" não gasta paciência nem volta a rodada |
| O que trazem | Só objeto **já liberado**; terminar um libera o próximo. Caminhoneiro 2, 3 · Colecionadora 6 · Contrabandista 1, 4 · Cultivadora 4, 5 · Cientista 5, 6 · Revendedor 1, 2, 3 · Inspetor e Novato, todos. Quem não tem nada liberado não vende |
| Dia 1 | Uma visita só, o Contrabandista, comprando. O sino vale desde aí |
| Ferramenta no Balcão | Gasta 1 ponto na primeira vez, e vale para o objeto inteiro, mesmo depois de recarregar. O último ponto é das ofertas: a ferramenta é recusada com um aviso |
| Vendendo a ele | Limite = preço do cliente × humor × (1 + o que já cedeu). Fecha até o limite. Até 15% acima, suspiro; mais que isso, raiva |
| Comprando dele | Mínimo = pedido × (0.95 - o que já cedeu). Fecha do mínimo para cima. Até 15% abaixo, suspiro; menos que isso, raiva. Sem dinheiro, não há oferta |
| Cede | Soma por rodada: na segunda, o primeiro número da tabela; na terceira, os dois |
| Humor | 92% a 108% no Cientista, sorteado com a visita e guardado nela; 100% nos outros |
| Objeto fechado | 0.6 × a soma dos valores-base × o limite do cliente. Não conta na saturação |
| Valor que já aparece | Vendendo, o preço de referência; comprando, 85% do pedido. `[-]` e `[+]` andam 5% |
| O que se vende | O que está na prateleira, sem pino e fora da bancada |
| Peça sem laudo | Vale como uma montagem de uma peça só, com a regra normal de peça ociosa: das 24, 8 não fazem nada sozinhas e valem metade |
| Recusa | Lê o vetor do laudo, com os 12 atributos. A peça guardada só tem os 3 mais fortes, e a recusa mudaria em 30% das criações |
| Anomalia do Cientista | Peça fundida, ou criação que leva uma |
| Dívida | Metade de cada venda, arredondada para cima, até zerar |
| Barra em tela estreita | Só o número do saldo. Em inglês, "Switch on" vira "Power" para caber |

**A peça solta foi decidida no simulador**, a pedido de Victor: 60 dias, 536 partidas de cada lado, com os mesmos sorteios.

| Jogador | Dia 20: sem desconto / com a regra | Junta 4500 em 60 dias | Lotes do governo |
|---|---|---|---|
| Cuidadoso | 4681 / 4640 | 100% / 100% | 0 / 0 |
| Misto, que monta e vende sobras | 2685 / 2601 | 93% / 93% | 0 / 0 |
| Apressado | 1294 / 1242 | 43% / 36% | 0 / 0 |
| Preguiçoso, que só revende | 227 / 215 | nunca | 18 / 21 |
| Atravessador, que barganha perfeito | 235 / 215 | nunca | 4 / 8 |

## Arquivos

| Arquivo | Mudança |
|---|---|
| `src/engine/content/clients.ts` (novo) | os 8 clientes e os 5 perfis: gostos, limite, paciência, recusas, o que trazem |
| `src/engine/sim/counter.ts` (novo) | visitas do dia, oferta, compra, venda, reação |
| `src/engine/sim/day.ts` (novo) | fechar o dia: contas, dívida, governo |
| `src/engine/sim/appraisal.ts` | `entryOf(peca)`: os dados do preço, guardados ou refeitos |
| `src/engine/sim/worldState.ts`, `salvage.ts`, `workbench.ts` | partida nova, fila no lugar do objeto grátis, sorteio por objeto, laudo na peça, livro de linhagem |
| `src/engine/types/schema.ts`, `registry.ts`, `validator.ts` | versão 4 |
| `src/ui/hud/Counter.tsx` (novo) | o painel do cliente e o resumo do dia |
| `src/ui/hud/Bench.tsx`, `pointerController.ts`, `app.css` | três lados, dinheiro na barra |
| `src/ui/canvas/stripRenderer.ts`, `src/ui/input/strip.ts` | objeto só para olhar; pistas só com segredo |
| `src/ui/hud/Report.tsx`, `Options.tsx`, `prefs.ts`, `guide.ts` | compradores no laudo; paciência; passos 16 a 18 |
| `src/ui/audio/voices.ts`, `cues.ts` | sino, moedas, uma voz sem palavras por cliente, 4 reações |
| `src/i18n/pt-BR.ts`, `en.ts` | cerca de 70 falas em cada idioma |
| `arte/fontes/`, `src/ui/canvas/art/clients/` | 8 retratos de 64×64, com 4 expressões |
| `tools/economia.ts` (novo), `package.json` | `npm run economia` |

**Reaproveito:** `price`, `detect` e `Buyer` (`appraisal.ts`), `whole`, `inspect`, `inside` e `measure`, `drawStrip`, o painel e o CSS do `Report`, `Confirm`, `Sfc32Stream`, o molde de `prefs.ts`, e `openGame`, `finger` e `mouse` dos testes. Nenhuma biblioteca nova.

**Economia de arte:** cada retrato é uma cabeça, e só olhos, sobrancelhas e boca trocam entre as 4 expressões.

## Passos

Teste antes do código em cada um. **Todos prontos em 30/12/2026.** Os números que valem estão em [clientes-compradores.md](../../regras/conteudo/clientes-compradores.md) e em [divergencias.md](../../regras/divergencias.md); os da simulação no começo deste plano são de antes do código.

1. Clientes, preço, laudo guardado, livro de linhagem e save 4, sem tela.
2. Visitas, barganha, dia, dívida e governo, sem tela.
3. `npm run economia` com as ações de verdade. Ajusto pesos e preços até os critérios passarem.
4. Balcão com retrato provisório, fila, resumo, laudo com compradores e opção de paciência. **Parada: você joga alguns dias no computador e no Android.** A pergunta é se ainda é gostoso mexer na peça.
5. Retratos. **Parada: mostro os 32 antes de entrarem no jogo.**
6. Falas, sons e passos 16 a 18 do guia.
7. Regras (`clientes-compradores.md`, `dados.md`, `save.md`, `mobile.md`, `desmonte.md`, `arquitetura.md`, `divergencias.md`), `AGENTS.md`, `README.md` e `PLANO-FINAL.md`.
8. Entrego com a lista de comandos de git. Commit e push são seus.

## Conferência

**`npm test`**, também com `LC_ALL=en_US.UTF-8`, e `npm run build`:

- Os 10 exemplos de preço e o gabarito continuam iguais: só os pesos que faltavam mudam.
- O preço da criação guardada é igual ao do laudo, para todos os clientes, e continua certo depois de ganhar uma marca.
- Vender e comprar o mesmo objeto fechado nunca dá lucro, com nenhum par de clientes.
- Cada cliente, em cada rodada, aceita no limite e recusa um crédito acima. Paciência nunca fica negativa.
- Dia igual com a mesma semente; recarregar no meio de uma oferta não muda o cliente nem devolve paciência.
- Save das versões 1, 2 e 3 abre na 4. Dinheiro, visita ou venda inventados são recusados.
- Simulação curta dos três jogadores: ninguém trava, e nenhum cliente é o melhor em mais de 35%.
- Toda fala existe nos dois idiomas e cabe no painel do menor celular.

**`CI=1 npx playwright test`**, nos três navegadores; com o dedo, só no Chromium:

- Comprar, desmontar, montar, vender e fechar o dia, com mouse, com teclado e com dedo.
- O Balcão e os três botões dentro da tela nos 4 celulares e no computador, com alvos de 48 px.
- Partida nova pelo guia até o dia 2.

**Só você:** jogar uns 5 dias seguidos, e dizer se a barganha é legível e se o dia tem bom tamanho.

## O que mudou ao fazer

- **Falas:** 10 por cliente, e não 7. As 4 caras tinham a mesma frase ao comprar e ao vender, e várias ficavam sem sentido.
- **Guia:** pedir demais ao Contrabandista mostra a cara dele e não gasta nada. É ali que se aprende a ler o cliente.
- **Som:** fechar a oficina ganhou o seu, a porta de aço que desce.
- **Retrato:** cresce com a bancada no computador, porque a cara é o que orienta a barganha.
- **Defeito corrigido:** com o celular deitado, a frase do que acabou de acontecer cobria os botões do Balcão.

## Fica de fora

- **Etapa 8:** contar ao cliente, reputação, papelada, clientes que voltam, encomendas, os outros 18 tesouros.
- **Etapa 12:** preço de ferramentas e o que para quando a luz é cortada.
- Escolha entre mais de um objeto no mesmo dia. Com duas pessoas trazendo sucata, a renda dobra; dá para testar na parada do passo 4.

## O que você precisa saber

- **A partida grátis acaba.** Quem gosta de montar à vontade perde a lista de objetos. Suas partidas antigas mantêm as peças.
- **O nome do programa do governo e a papelada dele são provisórios** até o dossiê 5A.
- **Limites, paciência e o quanto cada um cede são palpite meu**, partindo do pouco que as fontes dizem da Colecionadora, do Cientista e do Caminhoneiro. A simulação garante que ninguém trava, e não que a barganha é divertida. Isso só você jogando.
