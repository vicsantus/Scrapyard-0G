# Etapa 7D: sucata, mochila, Nível tecnológico e Bomba

**Código pronto em 01/01/2027.** Falta Victor jogar e dizer se carregar peça entre estações é gostoso. A 7C está em [plano-c.md](plano-c.md); o que passou a valer está nas [regras](../../regras/mundo/ferro-velho.md), e aqui fica o porquê.

## Decisões de Victor (01/01/2027)

- **A nave inteira leva de 15 a 20 dias reais**, os 8 trechos somados, para quem fecha a oficina umas 10 vezes por dia (ele fecha de 5 a 18). Cada trecho, um por setor, leva de 19 a 25 dias de jogo.
- **Só turnos, sem espera em tempo real:** quem se empenha mais termina antes, e isso é o prêmio.
- Cada reparo pede uma lista de peças específicas, e mais dinheiro.
- Na Prateleira, o toque passa a peça; segurar abre a etiqueta, com o pino.
- O lote grátis do governo fica como está (a proposta P14 caiu).

## O primeiro trecho da nave

| Reparo | Encomendas, somadas | Lista | Instalação por item |
|---|---|---|---|
| Casco | 1 | Carcaça | 1500 |
| Motor | 2 | Célula | 2500 |
| Luzes | 3 | Lâmpada UV, e uma criação com Brilho ≥ 75, Energia ≥ -30 e Fumaça ≤ 20 | 2500 |

A peça da lista vem sem defeito e sem desgaste. Cada item se entrega no Escritório, um por vez, em qualquer ordem, e paga a instalação na hora. Com a lista e as encomendas completas, "Consertar" é grátis. A criação segue a regra das encomendas: aceita defeito e peça fundida.

**O que se mediu para chegar nela**, com 36 partidas do jogador cuidadoso:

| Lista das Luzes | Mediana | 9 em 10 até |
|---|---|---|
| Lâmpada UV e criação com Brilho ≥ 80, Energia ≥ -30, Fumaça ≤ 10 | 29 | 42 |
| Bobina e a mesma criação | 26 | 40 |
| Bobina e a criação escolhida | 22 | 32 |
| **Lâmpada UV e a criação escolhida** | **23** | **31** |
| Mais a Bobina no Motor, e a Válvula de Áudio nas Luzes | 25 | 35 |

Com 6 peças na lista o trecho ia ao dia 36 a 43, e com criações que só 1% a 2% das montagens cumprem, ao dia 76. `node tools/encomendas.ts --nave` diz que parte das montagens cumpre a criação: de 6% a 10% com três objetos liberados ou mais.

## Economia

`npm run economia`, 208 partidas:

| Jogador | Dia 20, na mediana | Primeiro trecho |
|---|---|---|
| cuidadoso | 3383 créditos (eram 5561) | dia 24, de 16 a 33 |
| apressado | 2272 | dia 34 |
| **catador**, que nunca compra objeto | 749 | |

- **A dose é de 1 a 2 peças por dia.** Com 2 a 3, o dinheiro do dia 20 passava de 6 para 14 mil e desalinhava os setores.
- Ninguém passa 5 dias sem negócio, e cada cliente é o melhor comprador em 5% a 35% das criações.
- **Apareceu ao medir:** a sucata na mochila contava como "tem 4 peças" e tirava o lote grátis de quem estava sem dinheiro. Agora, peças que juntas valem menos de 150 créditos não seguram o lote.
- **Ficou pior para quem só revende peça solta**, sem montar nada: a dívida dele chegou a 570 créditos em 60 dias, contra 63 antes, porque as peças baratas são de tecnologia baixa. Ele continua tendo negócio todo dia.

## Onde está no código

| Assunto | Arquivo |
|---|---|
| O que aparece no chão | `src/engine/content/scrap.ts` (números) e `src/engine/sim/scrap.ts` (`drawScrap`, `pickUp`) |
| Mochila e prateleira | `Owned.place`, e `receive`, `move`, `store`, `stow` em `src/engine/sim/worldState.ts` |
| Nível tecnológico | `tecnologia` em `content/parts.ts`; `techOf` e `m_tecnologia` em `sim/appraisal.ts` |
| Bomba | `isBomb` em `sim/appraisal.ts`; recusas em `sim/counter.ts` |
| Lista da nave | `REPAIRS` em `content/orders.ts`; `fitPart` em `sim/orders.ts` |
| Save 6 | `MIGRATIONS[5]` em `src/persistence/migrations/registry.ts` |
| Estação Prateleira | lado `shelf`: `hands.ts`, `workbenchRenderer.ts` (`RACK`) |
| Sucata no pátio | `SCRAP_SPOTS` em `content/yard.ts`; `world/Yard.tsx` e `yardRenderer.ts` |

## Conferido

- `conferir.mjs` ganhou o nível e a Bomba, e o motor bate com ele em todos os arranjos das três montagens de referência. Os 10 exemplos da pesquisa continuam com nível 50 e sem Bomba.
- Save da 7B com mais de 36 peças na bancada: o que passa da mochila volta para a prateleira, com as juntas desfeitas, e nada some.
- Peça fundida nunca vira Bomba, mesmo com Energia e volatilidade altas.

## Falta

- Victor jogar uma semana de jogo e dizer se carregar peça entre estações é gostoso. Se cansar, a velocidade está em `walk.ts`, e o mapa, em `yard.ts`.
- Quadros por segundo no Android real.
- O custo dos trechos 2 a 8 da nave sai na etapa 16. Até lá só o ritmo está decidido.
