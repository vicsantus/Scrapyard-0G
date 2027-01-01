# O ferro-velho: mapa, andar, sucata e mochila

O lugar por onde o jogador anda. Decidido por Victor em 01/01/2027. **Nada aqui está em código:** o mundo entra na etapa [7C](../../etapas/etapa7/plano-c.md), e a sucata e a mochila, na 7D ([plano final](../../PLANO-FINAL.md)). O que traz PROPOSTA ainda não foi aprovado em número.

## A ideia

Um pátio de terra a céu aberto, num pedaço de rocha no meio do espaço, com a oficina num canto. O jogador é um **astronauta que anda**. Cada lugar de trabalho é uma **estação**: chegou, abriu, e aparece a tela que já existe (bancada, Balcão, Escritório). Saiu, volta ao pátio.

- **Câmera:** de cima, inclinada, tipo Stardew. Vê-se a frente das coisas. As estações continuam retas, de cima: [pixel-art.md](../bancada/pixel-art.md).
- **Só andando.** Não há botão de atalho entre estações: quem impede o cansaço é a distância.
- **Referência:** [patio.png](../../../arte/referencias/patio.png). Valem a cor, a luz, o desgaste e o ângulo. Não copiar.

## Mapa (PROPOSTA)

42×22 blocos de 32×32. A oficina mede 14×7, com as paredes, e cabe inteira na tela em todo aparelho.

```
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~.................~~~..............~~~~~
~..##############.......................~~
~..#EE,,PPP,,QQ,#......X....XX..XXX..XX..~
~..#,,,,,,,,,,,,#...........X.....X..X...~
~..#DD,,,,,,,BB,=........................~
~..#CCCCCCCS,,,,#........XX..............~
~..#,,,,,,,,,,,,#................XXX..X..~
~..######==######..................X.....~
~........................................~
~........o...............................~
~...................RRRRR...FFF..........~
~...................RRRRR...FFF.....VV...~
~...........V.......RRRRR...FFF.....V....~
~........................................~
~........................................~
~...........................NNNNNNNNN....~
~..KKKKK....................NNNNNNNNN....~
~..KKKKK........VV..........NNNNNNNNN....~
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
| `P` | Prateleira | 7D; na 7C é cenário, e as estações ainda a mostram inteira |
| `X` | Área de sucata: montes e cascos rasgados | 7D |
| `Q` | Quadro de habilidades | 10B |
| `F` | Fornalha: prensa e fundição | 12 |
| `R` | Rebocador com guindaste: guincho | 15 |
| `K` | Doca: de onde vêm os clientes; mudança de setor | 7C; setores na 16 |
| `V` `o` `=` `#` `,` `.` `~` | cabos e painéis soltos; começo do Dia 1; porta; parede; aço; terra; espaço | |

- O que ainda não tem função aparece como cenário desde a 7C, e tocar nele mostra uma frase curta.
- **Medido** por busca de caminho, a 4.5 blocos por segundo: todo lugar livre é alcançável; dentro da oficina, a pior troca de estação leva 2.4 s (da Bancada ao Desmontador ou ao Escritório), e da Prateleira às outras três, de 0.7 a 1.3 s. Do começo do Dia 1 ao Desmontador são 3.1 s.
- O balcão encosta na parede da esquerda de propósito: com um vão ali, o jogador ficava preso do lado dos clientes, e a volta levava 4.2 s.
- Cada setor da etapa 16 tem um pátio próprio, com a mesma oficina.

## Andar

| | Computador | Dedo |
|---|---|---|
| Andar | setas ou `WASD`, ou clicar no chão | tocar no chão: anda até lá pelo caminho mais curto |
| Abrir | `E`, `Enter` ou `Espaço` de frente para a estação, ou clicar nela | tocar na estação: anda até ela **e já abre** |
| Sair | `Esc` ou o botão Sair | botão Sair |

- Para teclado e leitor de tela há uma lista de botões, "Ir até o Balcão" e os outros. Eles também andam.
- **`Esc` na estação** segue a ordem de sempre ([oficio.md](../bancada/oficio.md)) e, no último degrau, sai para o pátio. No pátio, abre o Menu. A tecla `M` e os quatro botões da barra deixam de existir.
- **Barra do pátio:** menu, dia, dinheiro, dívida e avisos: cliente na Doca, encomenda nova, reparo para pagar.
- Sair de uma estação não desfaz nada: a barganha, a montagem, o objeto aberto e a peça escolhida ficam como estavam.
- Passos soam diferente no aço e na terra. Com "reduzir movimento" ligado, a câmera não desliza.
- **Dia 1:** começa no pátio, perto da porta, e o guia aponta o Desmontador com uma seta. Nas outras vezes, a partida abre na frente de onde há trabalho.

## Clientes

- O próximo da fila espera na Doca. **O sino o chama**, e ele anda até o Balcão; ao fim, vai embora andando.
- O sino fica **no mundo**, em cima do balcão, e não dentro do painel: lá dentro não se veria o cliente chegar. Se o jogador estiver ali quando ele chega, o atendimento abre.
- O balcão, ao lado do sino, abre o painel: com cliente, a barganha; sem ele, o resumo e "Fechar oficina", que vale mesmo com gente na fila.
- Ninguém tem pressa de relógio: a paciência continua caindo só por ferramenta e oferta.
- Com "reduzir movimento", o cliente aparece já no Balcão.

## Mochila e prateleira (7D)

- **Mochila de 36 espaços.** Bancada, Balcão e Escritório só enxergam o que está nela. A **prateleira** continua infinita e vira estação: é lá que se escolhe o que carregar.
- PROPOSTA:
  - 1 peça ou criação ocupa 1 espaço. A que está na bancada guarda o dela, então ligar ou guardar nunca trava por falta de espaço.
  - São 6×6 vagas, a largura da prateleira de hoje. Na Prateleira, as duas aparecem lado a lado, e um toque passa a peça de uma para a outra. "Guardar tudo" deixa na mochila as que têm pino.
  - O que se desmonta cai na mochila. Cheia, a peça fica no objeto, e o achado, no chão. Nada se perde.
  - O que volta de fora (cliente, Corvo, Viajante) com a mochila cheia vai para a prateleira.
  - Objeto inteiro, comprado ou achado, vai direto para a fila do Desmontador.
  - Partida antiga: tudo vai para a prateleira, menos o que estava na bancada.

## Área de sucata (7D)

Sempre tem item, e ele sempre vem estragado e de tecnologia baixa. É de graça.

- **Peças soltas**, algumas por dia, em um destes estados:

| Estado | O que é |
|---|---|
| Riscada | peça comum com um ou mais dos 9 defeitos de [oficio.md](../bancada/oficio.md) |
| Fundida | peça anômala pequena, já com instabilidade |
| Esgotada | perdeu a força: PROPOSTA de atributos fortes pela metade, nunca abaixo de 15, e valor baixo |

- **Objeto inteiro**, às vezes, muito estragado: já vem com marcas e parafusos espanados, e só dos que foram liberados. Pode esconder tesouro, mais raro que no Balcão.
- **Esgotada não é "morta".** Morta é a peça do arquétipo 3 de [tesouros-estoque.md](../bancada/tesouros-estoque.md), que só parece inerte e desperta no conserto.
- O sorteio sai da semente da partida e do dia: recarregar não muda o que há no chão.
- O que não foi pego continua lá no dia seguinte. PROPOSTA: até um máximo, e aí os mais velhos dão lugar aos novos.
- **Economia:** quem só cata nunca trava, e ganha menos que quem compra. É o jogador **Catador** do `npm run economia` que prova. Com isso, PROPOSTA: o lote grátis do governo fica só como a Pistola do começo.

## Nível tecnológico (7D)

O 13º atributo, de 0 a 100: quanto a peça é avançada. Fica fixo nela, não passa para a vizinha e não acende reação. Pesa no preço e na identidade ([avaliacao.md](../motor/avaliacao.md)). Mede avanço, e não idade: uma relíquia pode ser alta.

## O desafio não é um inimigo

Não há combate, perseguição nem morte. O que aperta é a **instabilidade** da sucata, que cresce quando a criação é ligada e funde as peças que não deviam estar juntas ([atributos](../motor/atributos-propagacao.md), [reações](../motor/reacoes-fusao.md)).

---
Origem: prompt de Victor de 01/01/2027 e a imagem de referência. Decisões em [visao.md](../visao.md), trocas em [divergencias.md](../divergencias.md).
