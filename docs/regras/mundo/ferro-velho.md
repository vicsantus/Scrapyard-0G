# O ferro-velho: mapa, andar, sucata e mochila

O lugar por onde o jogador anda. Decidido por Victor em 01/01/2027. O mapa, o andar e as estações são da [7C](../../etapas/etapa7/plano-c.md); a sucata, a mochila e a Prateleira, da [7D](../../etapas/etapa7/plano-d.md). Tudo em código.

## A ideia

Um pátio de terra a céu aberto, num **planeta de ferro-velho**, com a oficina num canto e montanhas de sucata em volta. Dá para respirar: ninguém usa traje. O jogador é um **personagem que anda**. Cada lugar de trabalho é uma **estação**: chegou, abriu, e aparece a tela que já existe (bancada, Balcão, Escritório). Saiu, volta ao pátio.

- **Câmera:** de cima, inclinada, tipo Stardew. Vê-se a frente das coisas. As estações continuam retas, de cima: [pixel-art.md](../bancada/pixel-art.md).
- **Só andando.** Não há botão de atalho entre estações: quem impede o cansaço é a distância.
- **Referência:** [patio.png](../../../arte/referencias/patio.png). Valem a cor, a luz, o desgaste e o ângulo. Não copiar.

## Mapa

42×22 blocos de 32×32. A oficina mede 14×7, com as paredes, e cabe inteira na tela em todo aparelho.

```
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~.................~~~..............~~~~~
~..##############.......................~~
~..#EE,,PPP,,QQ,#%.....X....XX.XXXX.XXX..~
~..#,,,,,,,,,,,,#...........X..XXXX......~
~..#DD,,,,,,,BB,=........................~
~..#CCCCCCCS,,,,#.......XXX.....XXXX.....~
~..#,,,,,,,,,,,,#%..............XXXX..X..~
~..######==######..................X.....~
~...%%......%%...........................~
~........o...............................~
~...................RRRRR...FFF..........~
~...................RRRRR...FFF....%%%...~
~...........V.......RRRRR%..FFF%...%%%...~
~........................................~
~........................................~
~...........................NNNNNNNNN....~
~..KKKKK.......%%%..........NNNNNNNNN....~
~..KKKKK.......%%%..........NNNNNNNNN....~
~~......................................~~
~~.....................................~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
```

| Letra | O que é | Função a partir de |
|---|---|---|
| `D` | Desmontador: o objeto no chassi | 7C |
| `B` | Bancada: montar e ligar | 7C |
| `C` `S` | Balcão, e o sino em cima dele | 7C |
| `E` | Escritório: encomendas e conserto da nave; depois, Manual e rádio | 7C |
| `N` | Nave dos sonhos, em 4 estados | 7C, para ver; o conserto se paga no Escritório |
| `P` | Prateleira: guardar e escolher o que carregar | 7D |
| `X` | Área de sucata: os cascos são pesados demais; o que dá para levar aparece solto em volta deles, em 8 lugares | 7D |
| `Q` | Quadro de habilidades | 10B |
| `F` | Fornalha: prensa e fundição | 12 |
| `R` | Rebocador com guindaste: guincho | 15 |
| `K` | Doca: de onde vêm os clientes; mudança de setor | 7C; setores na 16 |
| `%` | tralha encostada na oficina: não se passa | 7C, só enfeite |
| `V` `o` `=` `#` `,` `.` `~` | cabos e painéis soltos; começo do Dia 1; porta; parede; aço; terra; amontoado que fecha o pátio | |

- O que ainda não tem função aparece como cenário desde a 7C, e tocar nele mostra uma frase curta.
- **Medido** por busca de caminho, a 4.5 blocos por segundo: todo lugar livre é alcançável; dentro da oficina, a pior troca de estação leva 2.3 s; do começo do Dia 1 ao Desmontador, 3 s. `test/walk.test.ts` cobra.
- O balcão encosta na parede da esquerda de propósito: com um vão ali, o jogador ficava preso do lado dos clientes, e a volta levava 4.2 s.
- Cada setor da etapa 16 tem um pátio próprio, com a mesma oficina.

## Andar

| | Computador | Dedo |
|---|---|---|
| Andar | setas ou `WASD`, ou clicar no chão | tocar no chão: anda até lá pelo caminho mais curto |
| Abrir | `E`, `Enter` ou `Espaço` de frente para a estação, ou clicar nela | tocar na estação: anda até ela **e já abre** |
| Sair | `Esc` ou o botão Sair | botão Sair |

- Para teclado e leitor de tela há uma lista de botões, "Ir até o Balcão" e os outros. Eles também andam.
- **`Esc` na estação** segue a ordem de sempre ([oficio.md](../bancada/oficio.md)) e, no último degrau, sai para o pátio. No pátio, abre o Menu. 
- **Barra do pátio:** menu, dia, dinheiro, dívida e avisos: cliente na Doca, encomenda nova, lista da nave completa.
- **Quina:** quem anda reto pelo teclado e raspa na parede escorrega para o meio do vão. A porta da direita tem um bloco só.
- Sair de uma estação não desfaz nada: a barganha, a montagem, o objeto aberto e a peça escolhida ficam como estavam.
- Passos soam diferente no aço e na terra. Com "reduzir movimento" ligado, a câmera não desliza.
- **Dia 1:** começa no pátio, perto da porta, e o guia aponta o Desmontador com uma seta. Nas outras vezes, a partida abre na frente de onde há trabalho.

## Clientes

- O próximo da fila espera na Doca. **O sino o chama**, e ele anda até o Balcão; ao fim, vai embora andando.
- O sino fica **no mundo**, em cima do balcão, e não dentro do painel: lá dentro não se veria o cliente chegar. Se o jogador estiver ali quando ele chega, o atendimento abre.
- O balcão, ao lado do sino, abre o painel: com cliente, a barganha; sem ele, o resumo e "Fechar oficina", que vale mesmo com gente na fila.
- Ninguém tem pressa de relógio: a paciência continua caindo só por ferramenta e oferta.
- Com "reduzir movimento", o cliente aparece já no Balcão.

## Mochila e prateleira

- **Mochila de 36 espaços.** Desmontador, Bancada, Balcão e Escritório só enxergam o que está nela. A **prateleira** é infinita e é uma estação: lá se escolhe o que carregar.
- 1 peça ou criação ocupa 1 espaço. A que está na bancada guarda o dela, então ligar e guardar nunca travam por falta de espaço.
- **Na estação,** a prateleira fica à esquerda, com 30 vagas por tela, e a mochila 6×6, à direita. Um toque passa a peça; arrastar escolhe a vaga; segurar abre a etiqueta, com o pino. "Guardar tudo" deixa na mochila as que têm pino.
- O que se desmonta cai na mochila. Cheia, a peça fica no objeto, e o achado, no chão, com aviso. Nada se perde.
- Objeto inteiro, comprado ou achado, vai direto para a fila do Desmontador.
- Partida antiga: tudo foi para a prateleira, menos o que estava na bancada.
- PROPOSTA: o que voltar de fora (cliente, Corvo, Viajante) com a mochila cheia vai para a prateleira.

## Área de sucata

Sempre tem item, e ele sempre vem estragado e de tecnologia baixa. É de graça. Números em `src/engine/content/scrap.ts`.

- **Como se pega:** tocar na coisa, ou `E` ao lado dela. O personagem anda até lá e a põe na mochila, e a barra diz o que era.
- **1 a 2 peças por dia**, das 9 com Nível tecnológico até 30, sempre com metade do valor-base:

| Estado | Quantas | O que é |
|---|---|---|
| Riscada | 50% | 1 a 3 dos 9 defeitos de [oficio.md](../bancada/oficio.md), com o efeito deles |
| Esgotada | 40% | perdeu a força: cada atributo pela metade, com o mesmo sinal, nunca abaixo de 15. As cores dela se apagam |
| Fundida | 10% | peça anômala, já com instabilidade, de uma destas falhas: R16, R17, R18, R22, R23. Pode fechar um módulo de encomenda, de propósito |

- **Objeto inteiro**, um a cada 20 dias, em média, e nunca no Dia 1: só dos já liberados, com 3 marcas e 1 parafuso espanado. Um em 4 esconde tesouro, contra metade no Balcão. Revendido fechado, perde 10% por marca, e a Colecionadora o recusa.
- **Esgotada não é "morta".** Morta é a peça do arquétipo 3 de [tesouros-estoque.md](../bancada/tesouros-estoque.md), que só parece inerte e desperta no conserto.
- O sorteio sai de `v1|scrap|<semente>|<dia>`: recarregar não muda o que há no chão.
- O que não foi pego continua lá. Cabem 8 coisas; cheio, a mais velha dá lugar.
- **Economia:** quem só cata nunca trava, e ganha menos que quem compra: é o jogador **Catador** do `npm run economia`. O lote grátis do governo continua, e peças que juntas valem menos de 150 créditos não o seguram.

## Nível tecnológico

O 13º atributo, de 0 a 100: quanto a peça é avançada. Fica fixo nela, não passa para a vizinha e não acende reação. Pesa no preço e na identidade ([avaliacao.md](../motor/avaliacao.md)). Mede avanço, e não idade: uma relíquia pode ser alta. Os 24 valores estão no [catálogo](../conteudo/catalogo-pecas.md).

## O desafio não é um inimigo

Não há combate, perseguição nem morte. O que aperta é a **instabilidade** da sucata, que cresce quando a criação é ligada e funde as peças que não deviam estar juntas ([atributos](../motor/atributos-propagacao.md), [reações](../motor/reacoes-fusao.md)).

---
Origem: prompt de Victor de 01/01/2027 e a imagem de referência. Decisões em [visao.md](../visao.md), trocas em [divergencias.md](../divergencias.md).
