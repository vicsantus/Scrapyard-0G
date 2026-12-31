# Etapa 7B: 4 consertos, encomendas e a nave

**Código pronto em 31/12/2026.** Falta Victor jogar uma semana de jogo e aprovar os 4 desenhos da nave. O que mudou ao fazer está no [fim](#o-que-mudou-ao-fazer).

Junta o plano 1, as revisões do Gemini (guardadas no computador de Victor) e as do DeepSeek. Cada afirmação deles foi conferida no código, no motor ou no site.

## Contexto

A primeira metade da etapa 7 (Balcão e dinheiro) está publicada, com CI verde. Falta a **parte B**. Victor jogou e achou repetitivo: o dinheiro só compra mais sucata. A 7B dá uma meta de dias (a encomenda) e uma de semanas (a nave). Antes dela entram 4 consertos: 3 defeitos achados no site e a ordem dos fios, que Victor sempre erra.

**Decisões de Victor (31/12/2026):**
- Escritório é o quarto botão da barra.
- Tema escrito, com módulos sorteados.
- 3 reparos no caminho, cada um com 1 encomenda e 1500 cr.
- Prêmio do trecho: um comprador a mais por dia.
- A regra dos fios fica sempre à vista com a Pinça na mão. Cortar errado continua danificando.
- A encomenda paga 1.2×, e o cuidadoso, já pagos os reparos, não passa no dia 20 do dinheiro de hoje (5739 cr).
- O primeiro trecho continua em 15 a 20 dias de jogo para o cuidadoso.

**Em aberto:** os outros defeitos que Victor viu em 30/12. Os que ele contar entram no passo 1.

## O que mudou com as revisões

**Aceito:** o teste que o teto da compra quebra; não zerar a última fala quando o cliente sai; frases de fio mais curtas e que mudam depois do gatilho; arredondar igual na tela e na conta; laudo de fusão lendo a peça que nasceu; tecla `M` pulando lado proibido; ferramentas, dica e etiqueta desligadas no Escritório; nave de 224×64; 5 celulares nos 2 idiomas; encomenda pagando **mais** que o Balcão. Do DeepSeek, os cinco ajustes da primeira revisão e, da segunda, o rateio proporcional, a altura da prateleira, o critério do dia 20 perguntado a Victor e os detalhes que tinham sumido do texto.

**Mudado ou recusado:**

| Ponto | O que medi | Fica |
|---|---|---|
| Gemini: nenhuma das **24** peças brutas pode resolver um módulo | No nível do Rádio sobram 3 módulos, todos de calor: as duas ofertas sairiam iguais | Nenhuma peça bruta **dos objetos já liberados** resolve |
| Gemini: prêmio de 1.35× | O prêmio não muda o ritmo da nave. No dia 20 sobram 6600 cr, contra 5660 com 1.2× | **1.2×**, confirmado por Victor |
| Gemini: um valor só por módulo | O mesmo módulo vale 416 cr com 2 objetos e 845 com 6 | Exigência e valor **por nível** |
| DeepSeek: gravar o cliente na encomenda | Nome, frase e cliente saem todos do tema. Gravar só o cliente deixaria a fala de um com a cara de outro | O tema publicado não troca de cliente, como os outros ids. Mudou o cliente, é tema novo |
| Planos 1 e 3: nave pronta no dia 16 | Conta minha, com uma lista folgada demais. Com os módulos de verdade, dia 22 | Ver a próxima seção |
| Gemini: `⚡` como texto | O desenho do emoji muda de aparelho para aparelho | Ícone em pixel, em `Icon.tsx`, como os outros |
| Plano 1: "uns 50 px para o saldo" | Em 360 px, com o quarto lado, 99.999 cabe sem folga em português, e em inglês a barra passa 7 px da tela | "Ligar" vira ícone em tela estreita: sobram 56 px para 43 |

## O que a simulação mostrou

Protótipo com as ações de verdade do motor, os 10 temas, o quarto comprador e prêmio de 1.2×. 18 partidas por jogador:

| Jogador | Reparos nos dias (mediana) | Dias por encomenda (mediana) |
|---|---|---|
| Cuidadoso | 8, 17 e 22 | 6 |
| Misto | 5, 11 e 18 | 6 |
| Apressado | 7, 19 e 25 | 6 |

- **Falta trazer o cuidadoso de 22 para 15 a 20 dias.** O que mexe no ritmo é a folga das exigências: exigir que 3% das montagens ao acaso sirvam, em vez de 1.5%, já baixou de 27 para 22.
- **Mais de 1 em 10 partidas do cuidadoso não termina em 45 dias:** o jogador simulado nunca desiste de um pedido encalhado. No passo 3 ele desiste depois de 8 dias sem entregar.
- **Só funciona se o jogador guarda a peça que serve.** Por isso o pedido fica sempre fácil de consultar.

## Passo 1: os 4 consertos

1. **Teto da compra.** `buyFrom` (`counter.ts`) recusa acima de `c.ask`; em `Counter.tsx`, `[+]` para no menor entre o dinheiro e o pedido. `test/cues.test.ts` passa a comprar por `ASK`.
2. **Barganha que sobrevive à troca de lado.** `closed`, `bid`, `last` e a peça mostrada sobem de `Counter.tsx` para `Bench.tsx`.
   - `closed`, `bid` e a peça zeram ao mudar de cliente, dia ou partida. Na volta, a peça é conferida contra `stock`, e `closed`, contra `queue`.
   - `last` só zera com o sino, Dispensar, dia ou partida nova. Zerar quando o cliente sai apagaria a fala de despedida.
   - O destaque na prateleira e `ui.shown` do guia leem essa mesma peça.
3. **Dica do vendedor cortada em 360 px.** `counter.look`: "Cada ferramenta cansa o cliente." / "Each tool tires the client."
4. **Regra dos fios.** `pliersRule(s)`, em `strip.ts` ao lado de `heldBy`, entra no lugar de `hints.pliers` em `Bench.tsx` e em `hint()`. Até 39 letras, para caber ao lado do contador de páginas.

| Objeto | Frase, enquanto houver fio ou pino preso |
|---|---|
| Pistola | Terra (amarelo/preto) por último. |
| Rádio | Âmbar por último. |
| Geladeira | Corte o fio antes dos parafusos. |
| Drone | A cor mente: o de trás sai primeiro. Depois do gatilho: Gatilho fora: corte os outros. |
| Motor | Acalme antes; o que cintila por último. Depois de calma: O que cintila sai por último. |
| Cofre | Pinos em pares opostos, na diagonal. |

   Sem fio nem pino, com núcleo preso: "Núcleo: só no frio." Sem nada disso, a dica de hoje. Depois de cada corte certo, a linha diz "Fio solto." **e** a regra, enquanto a peça não estiver livre. Guia e lições não mudam.

**Testes:** `counter`, `cues` e `strip` em `test/`; `e2e/counter.spec.ts`; e a linha de leitura sem corte em 360 px, com o contador à vista, nos dois idiomas.

## Passo 2: encomendas e nave, sem tela

**Regras**

- Ofertas chegam de manhã, com o Rádio liberado, sem encomenda aberta e sem oferta na mesa. São duas, de temas diferentes, e ficam até o jogador escolher.
- 3 módulos diferentes por encomenda. O sorteio só repete um pedido (dois de calor, por exemplo) se o tema não tiver 3 diferentes, e nunca passa de 2. Cada um tem duas exigências que se contrariam na sucata.
- Vale criação ou peça fundida, nunca peça bruta. A conta usa `Math.round(v) || 0` sobre `entryOf(peca).vector`, e o laudo passa a escrever o mesmo número.
- Sem prazo. Desistir pede confirmação, perde só o bônus, e as novas ofertas chegam na manhã seguinte.
- As manias de recusa do cliente não valem aqui: só as exigências.

**Pagamento.** Base = **soma dos 3 preços medianos do melhor comprador**, um por módulo, no nível em que a encomenda nasceu. O total é 1.2× a base, com 60% nas entregas e 40% no bônus. As entregas são **proporcionais**: cada módulo paga 0.72 × o preço **dele**, e o bônus, 0.48 × a base. Assim toda entrega sozinha rende menos que o Balcão, inclusive a do módulo mais barato, e a encomenda completa rende mais. Entrega não satura o mercado.

**Conteúdo**, em `src/engine/content/orders.ts` (novo): os módulos de cada nível (exigências e preço), os temas e `SHIP = { repairs: 3, cost: 1500 }`. Um tema só é oferecido no nível em que consegue sortear 3 módulos com a regra acima, e em todo nível há 2 temas ou mais. A coluna "a partir do objeto" é o mínimo:

| Tema | Cliente | A partir do objeto | Pede |
|---|---|---|---|
| Cabine para a rota longa | Caminhoneiro | 2 | calor, brilho, ímã |
| A primeira oficina | Novato | 2 | calor, barulho, brilho |
| Estufa de bordo | Bio-Cultivadora | 3 | umidade, brilho, calor |
| Posto de alarme | Inspetor | 3 | barulho, brilho, dreno |
| Carga que não aparece | Contrabandista | 3 | dreno, empuxo |
| Sala de exposição | Colecionadora | 3 | brilho, empuxo, umidade |
| Lote de mostruário | Revendedor | 3 | brilho, calor, ímã |
| Experimento sem nome | Cientista | 4 | empuxo, radiação, vibração, vivo |
| Berço vivo | Bio-Cultivadora | 5 | vivo, umidade, brilho |
| Âncora de doca | Cientista | 6 | ímã, empuxo, dreno |

Caminhoneiro e Contrabandista não pedem mais barulho: no Balcão os dois fogem dele. Nomes e frases são proposta.

**Tipos e save 5** (`schema.ts`, `registry.ts`, `validator.ts`)

```ts
interface Rule { attr: AtributoId; op: '>=' | '<='; value: number }
interface OrderModule { rules: Rule[]; pay: number; done: boolean }
interface Order { theme: ThemeId; modules: OrderModule[]; bonus: number }
// GameState: offers: Order[] (0 ou 2) · order: Order | null · filled: number · repairs: 0..3
```

- Exigências e valores vão gravados na encomenda: mudar a tabela depois não muda a que está aberta, e a etapa 11 usa o mesmo formato. O cliente sai do tema, e um tema publicado não troca de cliente.
- `THEME_IDS` mora em `schema.ts`, porque `persistence/` e `i18n/` não podem importar `engine/content/`.
- O validador cobra: 0 ou 2 ofertas, de temas distintos, e nenhuma com encomenda aberta; 3 módulos de 2 exigências cada; `attr` e `op` conhecidos; `value` inteiro, de -100 a 100 nos 3 atributos com sinal e de 0 a 100 nos outros; `pay` e `bonus` inteiros a partir de 1; oferta sem módulo feito, e encomenda com ao menos um por fazer; `filled` a partir de 0 e `repairs` de 0 a 3.
- Partida antiga entra vazia e recebe ofertas na próxima manhã. `visits` aceita até 4.

**Motor**, em `src/engine/sim/orders.ts` (novo). Ação recusada devolve o próprio estado.

- `drawOffers`: fluxo próprio, `v1|orders|<semente>|<dia novo>`, sem mexer no sorteio das visitas.
- `accept`, `quit`, `gaps` (quanto falta no piso, quanto passou no teto).
- `deliver(s, id, módulo)`: exige `sellable`, criação ou fundida, e exigências cumpridas. Anota cliente, dia e o valor do módulo no livro de linhagem.
- `canRepair` e `repair`: pedem `repairs < SHIP.repairs`, `filled > repairs` e 1500 cr, e somam em `today.spent`. Sem o primeiro, a quarta encomenda acenderia o ponto do botão e levaria a um quarto reparo, que o validador recusa ao abrir a partida.
- `earn(s, valor)`, tirada de `sellTo` (`counter.ts`): metade paga a dívida, e o resumo do dia conta. Serve às duas.
- `closeDay` chama `drawOffers`; `drawVisits` ganha a quarta visita, comprando, com `repairs === 3`.

**Prova:** `tools/encomendas.ts` (novo, pequeno) mede os módulos por nível e imprime a tabela. Ele substitui os roteiros avulsos que deram os números deste plano, e a partir daí qualquer um refaz a conta. O ponto de partida está no [anexo](#anexo-módulos-medidos). `test/orders.test.ts` cobra: nenhuma peça bruta liberada resolve; 2 conjuntos de peças ou mais, com solução estável, em todo nível; 3 módulos sorteáveis em todo nível em que o tema é oferecido, já com o limite de 2 da mesma coisa, e 2 temas ou mais por nível; e as duas contas do pagamento.

## Passo 3: `npm run economia`

Os jogadores que montam passam a guardar peça útil, cumprir encomendas e consertar a nave. Ajusto até valer:

- o cuidadoso termina os 3 reparos entre os dias 15 e 20, na mediana (**troca** o critério de juntar 4500, já que agora ele gasta);
- 9 em cada 10 partidas do cuidadoso terminam os reparos em até 30 dias;
- encomenda leva de 3 a 6 dias, na mediana do cuidadoso;
- o dinheiro dele no dia 20, já pagos os reparos, não passa do de hoje, 5739 cr;
- com a quarta visita, ninguém trava; quem só revende não junta 4500 nem termina a nave;
- cada cliente continua sendo o melhor comprador em 5% a 35%.

Quem entra na conta desiste depois de 8 dias sem entregar. Se o ritmo não couber em 15 a 20, afrouxo primeiro as exigências, e nunca abaixo da regra de nenhuma peça liberada resolver.

## Passo 4: o Escritório, com nave provisória

**Lado novo** (`pointerController.ts`, `Bench.tsx`, `strip.ts`)

- `office` no fim de `SIDES`, sem ferramentas. `M` vai ao próximo lado que o guia deixa.
- Para o desenho e a mão, é um Balcão sem objeto: `seenFrom` e as 3 checagens de `'counter'` em `strip.ts`.
- Inspeção desligada, dica própria, e a etiqueta ao tocar não abre no Escritório inteiro, nem nas ofertas: ela cobriria os botões.
- Ponto aceso no botão quando há oferta esperando ou reparo pronto para pagar. Não muda o nome lido pelo leitor de tela.

**Tela**, em `src/ui/hud/Office.tsx` (novo)

```
┌ ≡ 412 ─ [B][D][M][E•] ───┐
│  ~~ nave, 4 estados ~~   │
│ Reparo 2 de 3            │
│ 1/2 encomendas · 1500 cr │
│              [Consertar] │
├──────────────────────────┤
│ Cultivadora: Estufa ...  │
│ ✓ Umidade ≥ 85 · Vivo ≤ 10
│ □ Brilho ≥ 75 · Rad. ≤ 10│  tocou na criação:
│ □ Temp. ≥ 80 · Energia ≤ 25  "serve no 2", "falta Brilho 12",
│ [Entregar no 2] [Desistir]│  "Radiação 8 acima"
├──────────────────────────┤
│ ▣ ▣ ▣  prateleira        │
└──────────────────────────┘
```

- Sem encomenda: as duas ofertas, com `Portrait`, frase, exigências, valor e **Aceitar**. Antes do Rádio: a nave e o que falta. Peça bruta ou com pino explica o motivo.
- A criação tocada ganha um botão **Entregar no N** para **cada** módulo aberto que ela satisfaz.
- Com os 3 reparos feitos, no lugar de Consertar: a nave está pronta, e um comprador a mais vem todo dia. As encomendas continuam.
- O painel usa as classes do comprador (`client buying`) e herda o que elas já resolvem deitado: a coluna das ferramentas e a frase da linha de leitura embaixo, sem ficar atrás do painel. `.office` troca só o alinhamento, no computador e em pé: conteúdo no alto e esticado, em vez de no meio.
- A bancada em pé tem só 256 px de altura em 360×740. Em pé, a linha do Escritório cresce, e a da prateleira guarda 2 linhas inteiras: o mínimo é 2 × a vaga, com a mesma conta da largura (`max(var(--unit) * 36, 44px + var(--unit))`). São 96 px em 360×740 e 108 em 360×560, mais 1 px de folga, porque a conta de linhas arredonda para baixo; deitado, 2 colunas: nave à esquerda, encomenda à direita.

**Barra** (`app.css`): até 480 px, "Ligar" vira ícone com o mesmo nome acessível, folgas de 2 px e saldo em 14 px. Conferir também 740×360 com dívida e nome comprido, onde os quatro nomes por extenso ficam no limite; se apertar, a folga da barra diminui ali também.

**Laudo** (`Report.tsx`): uma linha por módulo aberto, "serve" ou o que falta, lendo `entryOf(r.peca)`. É o único lugar que mostra um valor abaixo de 15 que estourou o teto.

**Som** (`cues.ts`, antes da checagem de `today`): entrega, encomenda completa e reparo. Só o reparo pede som novo, em `voices.ts`, `buzz.ts` e `tools/sons.ts`.

**Textos** nos dois idiomas; função de texto só recebe número ou frase, por causa de `test/i18n.test.ts`. A manhã em que chegam ofertas avisa na linha de leitura. É esta a lição: o guia não ganha passo.

**Parada: Victor joga uma semana de jogo**, no computador e no Android. Pronto quando ele diz o que está buscando sem olhar a tela.

## Passo 5: desenho da nave

`arte/fontes/nave.py` (novo): 4 PNGs de **224×64**, fundo transparente, margem de 2 px, até 24 das 32 cores: carcaça, casco fechado, motor no lugar, luzes acesas. Ficam em `src/ui/canvas/art/ship/`, fora do `glob` de `loadArt.ts`, com conferência em `tools/paleta.ts` e `test/art.test.ts`. Na tela, sempre um número inteiro de pixels do aparelho, com conta própria ao lado de `faceSize`.

**Parada: mostro os 4 antes de entrarem no jogo.**

## Passo 6: documentos

- Este plano vira `docs/etapas/etapa7/plano-b.md`.
- Regras: `desmonte.md`, `megaprojetos.md`, `clientes-compradores.md` (quarta visita, teto do pedido), `dados.md`, `save.md`, `mobile.md`, `arquitetura.md`, `pixel-art.md` e `arte/prompts.md` (a nave), `divergencias.md`, e as decisões em `visao.md`.
- `PLANO-FINAL.md`: 7 e 7B feitas. A etapa 11 deixa de contar com um gerador pronto: na 7B os módulos vêm de tabela provada.
- `AGENTS.md` e `README.md`.

## Conferência

1. Em paralelo: `npm test` em português e com `LC_ALL=en_US.UTF-8`, `npm run build`, `node tools/paleta.ts --conferir`. À parte, `npm run economia`.
2. `test/orders.test.ts`: sorteio igual com a mesma semente, oferta que não muda de um dia para o outro, entrega no limite e um ponto fora (com `.5` negativo), peça bruta, pino, fundida, dívida, desistir, reparo sem dinheiro, sem encomenda ou com a nave já pronta (4 encomendas, 3 reparos). Save 1 a 4 abrindo na 5, e estado inventado recusado, uma regra do validador por vez. Mudam também os testes de `save`, `worldState`, `day`, `guide` e `art`.
3. `e2e/office.spec.ts`: da oferta ao reparo e às 4 visitas, com mouse, teclado e, no Chromium, dedo. `misplaced()` nos 5 celulares e no computador, nos 2 idiomas, com 99999 cr e dívida. Ajustar `strip`, `counter`, `chrome` e `counter.chrome`.
4. Passos do `ci.yml` numa cópia limpa, em inglês e `TZ=UTC`: `CI=1 npx playwright test --workers=6`, sem outro teste pesado junto.
5. No navegador, em 360×740, 740×360 e 1280×720: jogar da oferta ao primeiro reparo.

**Git:** nada de commit nem push. No fim, entrego a lista de comandos para Victor.

## Fica de fora

- Encomendas de 4 e 5 módulos, com fusão de propósito (11); módulo que falha na viagem (8); os outros 7 trechos (16); Manual e rádio no Escritório (10 e 13).
- Vendedor trazendo sucata sob medida para a encomenda: a simulação não precisou.

## O que mudou ao fazer

- **O ritmo entrou no alvo.** Com as ações de verdade e o jogador que desiste do pedido encalhado, o cuidadoso termina a nave no dia 19 (de 15 a 29), com 5 dias por encomenda e 5561 créditos no dia 20. Os 7 critérios de `npm run economia` passam.
- **O cuidadoso joga 72 partidas**, e não 24: com 24, a mediana do dinheiro dele variava uns 10%, e o teto do dia 20 passava ou falhava por sorte.
- **O jogador simulado só guarda peça se tem dinheiro para o próximo objeto.** Sem isso, um deles passou 7 dias parado.
- **Temas:** cada um só aparece nos níveis em que tem 3 módulos. A lista está em [megaprojetos.md](../../regras/metas/megaprojetos.md).
- **Barra deitada:** em 740×360, com saldo e dívida grandes, os quatro nomes passavam 25 px da tela. Ali o nome da oficina sai, e a folga diminui.
- **Resumo do dia:** "Compras" virou "Gastos", porque o reparo entra ali.
- **Desenho da nave:** feito antes da tela, então não houve nave provisória.

## Anexo: módulos medidos

2500 montagens ao acaso por nível, de 2 a 4 peças, solda limpa, sem fusão. Entram os pares em que alguma peça liberada chega perto do pedido e estoura o limite, nenhuma cumpre os dois, e 3% ou mais das montagens servem. Entre parênteses, o preço mediano no melhor comprador. Foi o ponto de partida. A tabela que vale está em `src/engine/content/orders.ts`, e sai de `node tools/encomendas.ts`.

| Objetos liberados | Módulos |
|---|---|
| 2 | Temp. ≥ 80, Energia ≤ 25 (416) · Temp. ≥ 80, Radiação ≤ 10 (416) · Temp. ≥ 90, Fumaça ≤ 30 (1081) · Umidade ≥ 50, Fedor ≤ 30 (213) · Barulho ≥ 55, Brilho ≤ 10 (659) · Barulho ≥ 55, Vibração ≤ 30 (281) · Brilho ≥ 50, Fumaça ≤ 30 (775) · Magnetismo ≥ 75, Energia ≥ -15 (699) |
| 3 | Umidade ≥ 85, Vivo ≤ 10 (486) · Barulho ≥ 90, Brilho ≤ 10 (540) · Barulho ≥ 55, Vibração ≤ 30 (518) · Barulho ≥ 85, Energia ≥ -30 (850) · Brilho ≥ 75, Temp. ≤ 30 (1026) · Brilho ≥ 75, Fumaça ≤ 30 (1172) · Brilho ≥ 70, Temp. ≥ -30 (1056) · Brilho ≥ 70, Gravidade ≥ -30 (804) · Vibração ≥ 75, Energia ≥ -30 (691) · Fedor ≥ 55, Vivo ≤ 10 (246) · Energia ≤ -60, Temp. ≤ 10 (630) · Gravidade ≤ -50, Temp. ≥ -30 (1224) |
| 4 | Barulho ≥ 90, Brilho ≤ 30 (576) · Barulho ≥ 55, Vibração ≤ 30 (518) · Barulho ≥ 85, Energia ≥ -30 (810) · Barulho ≥ 90, Gravidade ≥ -30 (652) · Brilho ≥ 75, Radiação ≤ 10 (956) · Brilho ≥ 75, Energia ≥ -30 (1026) · Vibração ≥ 75, Energia ≥ -30 (650) · Fedor ≥ 80, Vivo ≤ 10 (374) · Energia ≤ -60, Temp. ≤ 15 (697) · Energia ≤ -65, Radiação ≤ 10 (453) · Gravidade ≤ -75, Temp. ≥ -30 (1108) |
| 5 | Temp. ≥ 80, Energia ≤ 30 (865) · Temp. ≥ 80, Radiação ≤ 10 (840) · Barulho ≥ 90, Temp. ≤ 25 (690) · Barulho ≥ 90, Brilho ≤ 30 (485) · Barulho ≥ 85, Energia ≥ -30 (834) · Barulho ≥ 90, Gravidade ≥ -30 (711) · Brilho ≥ 75, Radiação ≤ 10 (1158) · Brilho ≥ 75, Energia ≥ -30 (1187) · Vibração ≥ 85, Energia ≥ -30 (1204) · Vivo ≥ 75, Temp. ≤ 30 (1168) · Vivo ≥ 75, Vibração ≤ 30 (780) · Gravidade ≤ -85, Temp. ≤ 30 (993) · Gravidade ≤ -85, Fumaça ≤ 30 (996) · Gravidade ≤ -75, Brilho ≤ 30 (650) · Gravidade ≤ -85, Vibração ≤ 10 (778) · Gravidade ≤ -75, Temp. ≥ -30 (1064) |
| 6 | Barulho ≥ 90, Temp. ≤ 30 (882) · Barulho ≥ 90, Brilho ≤ 30 (749) · Barulho ≥ 75, Vibração ≤ 30 (692) · Barulho ≥ 85, Energia ≥ -25 (920) · Barulho ≥ 90, Gravidade ≥ -30 (945) · Brilho ≥ 75, Radiação ≤ 10 (1153) · Brilho ≥ 75, Energia ≥ -30 (1252) · Magnetismo ≥ 75, Vibração ≤ 30 (679) · Vibração ≥ 85, Energia ≥ -25 (1118) · Vivo ≥ 75, Temp. ≤ 30 (1176) · Gravidade ≤ -85, Temp. ≤ 30 (990) · Gravidade ≤ -75, Temp. ≥ -30 (1168) |
