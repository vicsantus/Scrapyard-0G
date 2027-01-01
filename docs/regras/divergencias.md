# Divergências, lacunas e propostas

Onde as fontes brigam, o que elas não dizem e o que foi sugerido para fechar os buracos. **Antes de procurar um número que falta, veja a lista de lacunas: se está aqui, não existe na pesquisa.**

Desempate: vale o dossiê especialista. **D1** motor e economia, **D2** bancada, visual e conteúdo, **D3** metas e social, **D4** técnico. Para mudar uma escolha, edite o arquivo da regra e a linha aqui.

## Divergências resolvidas

| # | Assunto | Versões | Vale | Por quê |
|---|---|---|---|---|
| 1 | Plataforma | D2: Godot 4 ou Unity · GDD, D4: Canvas 2D em PWA | Canvas 2D | Decisão de rodar no navegador; os princípios visuais do D2 ficam |
| 2 | Escala dos atributos | GDD, D1, D2: 3 bipolares (-100 a +100) e 9 de 0 a 100 · D3: todos 0 a 100 · D4: 0 a 1023 | D1 no jogo; D4 só ao empacotar | Motor é do D1 |
| 3 | Faixas | D1: 15/40/75 com histerese · D2: 1/34/67 | D1, inclusive nos sinais visuais | O que se vê tem de bater com o que o motor faz |
| 4 | Compradores | D1: 5 perfis com números · D2: 8 clientes · D3: "12 arquétipos" sem lista | D1 para preço, D2 para os 8 primeiros; no fim, 20 | Decisão de Victor em 01/01/2027, que troca a de 30/12 (8, e encerra). Ligação em [clientes-compradores.md](conteudo/clientes-compradores.md). Atenção: a colecionadora do D2 recusa defeito, e o colecionador do D1 paga mais por ele; o pirata do D2 quer silêncio, e o do D1 valoriza Barulho |
| 5 | Reações | D1: R01–R25 · D3: 66 pares + 18 raras, com nomes próprios (Choque Termo-Criogênico em Temp ≥ 55 e Umidade ≥ 55) | D1 é o catálogo, mais a R26 criada por Victor; os 66 pares são o tamanho do Manual | D3 não define as receitas |
| 6 | Supercondutor | GDD: Frio + Energia · D1 (R03): Frio + Magnetismo | D1 | Motor é do D1 |
| 7 | Curto e mutação | GDD: reações comuns · D1: falhas que fundem (R17, R19) | D1 | Idem |
| 8 | Laudo | GDD: soma de parcelas · D1: multiplicação de 7 fatores | D1 | O exemplo do GDD era ilustração |
| 9 | Profundidade de fusão | D1: ilimitada, bônus até 3 · D3: teto D2 a D5 por setor | Teto do D3, bônus do D1 | Progressão é do D3 |
| 10 | Linhagem | D1: resumo fixo com hash de 64 bits · D3: árvore no link · D4: DAG no save, resumo com Merkle de 32 bits no cartão | D1 no cálculo, D4 no save e no cartão | Servem a coisas diferentes |
| 11 | Origem da peça | D1: 6 `TipoOrigem` · D2: 5 escolas · D4: facção (5 bits) + bioma (4 bits) | Escola = quem fez; origem = de onde veio | Dois campos em `Peca` ([dados.md](motor/dados.md)) |
| 12 | Cartão | D3: `#c=`, Base64URL, 107 B · D4: `?i=`, SCRAPBIN, Base62/58/45 · GDD: `?desafio=` | D4 | Decisão de Victor |
| 13 | Peça forjada | D3: re-simula e marca "Contrabando Corrompido" · D4: só CRC32 | D4 | Decisão de Victor; re-simular exigiria a árvore e quebraria cartões a cada mudança de reação |
| 14 | Semente | D3: `xmur3`, chave `SUCATA-v1\|DAILY\|...`, `% N` · D4: `cyrb128`, `v1\|daily\|...`, sorteio sem viés | D4 | Os vetores de teste do D3 não valem mais; há novos em [prng-relogio.md](tecnico/prng-relogio.md) |
| 15 | Conta com vírgula | D1 e D3 usam `tanh`, potência e `exp` · D3 e D4 proíbem no motor | Proibição do D4 | Só `+ - × ÷`, com `tanhDet`, `sqrtDet` e `powInt` ([prng-relogio.md](tecnico/prng-relogio.md)) |
| 16 | Orientação | D2: só paisagem, 480×270 · D4: adapta a retrato e paisagem | Só paisagem, a partir da 7C; até lá, os dois | Decisão de Victor de 01/01/2027, que troca a de 27/12: com o mundo em blocos de 32 px, a oficina não cabe em pé |
| 17 | Peça acima do dedo | D2: +20, +24 a 32 ou +28 px lógicos · D4: 48 a 64 CSS px | D4 | Toque é do D4 |
| 18 | Ferramentas de inspeção | GDD, D2: 5 · D3: cita osciloscópio | As 5 | O osciloscópio é um modo do Estetoscópio ([oficio.md](bancada/oficio.md)) |
| 19 | Mala | GDD: 5 peças · D3: 3 a 6 por setor | D3 | Progressão é do D3 |
| 20 | Relógio atrasado | D3: pausa, tolerância de 5 min · D4: três relógios, crédito zero | D4 | Cobre o D3 e mais |
| 21 | Data-base dos dias | D3: 2025-01-01 · D4: 2026-01-01 | D4 | Formato é do D4 |
| 22 | Retorno do cliente | Conversa: 3 dias · D3: 12 a 48 h reais | D3 | Metas são do D3 |
| 23 | Tamanho do protótipo | Conversa: 3 objetos · GDD: 3 a 6 · D2: 6 | 6 | Decisão de Victor |
| 24 | Nome | GDD: Ferro-Velho Espacial · D3: Ferro-Velho Orbital · D4: Sucata Orbital | Scrapyard 0G | Decisão de Victor |
| 25 | Base da escala de tela | D2: 480×270 · D4: 240×320 para tudo | 480×270 em paisagem e computador, 240×320 em retrato (a de retrato sai na 7C) | Cada base onde foi pensada; a do D4 em paisagem deixa alvos de 5.3 mm no iPhone e 3× no 1080p |
| 26 | Distância do campo | D1: `1 / (1 + λ * d²)` com `d` puro | `max(0, d - 1)`: encostada sente 100% | Com `d` puro a R21 nunca dispara com as 24 peças |
| 27 | Passo do solver | D1: α validado com 0.50, faixa de 0.35 a 0.55 | 0.38 | É o valor que dá os ticks 8 e 7 com a condução escolhida |
| 28 | Tamanho da bancada | D2: ~60% da tela · plano 1: um tamanho por orientação | 8×6 blocos em todo aparelho | Decisão de Victor; girar o celular não pode tirar peça da tela |
| 29 | Totais das 3 montagens | D2: soma bruta · D1: teto suave com pesos 0.55^k | D1 | Motor é do D1; o catálogo mostra os dois |
| 30 | Puro por ESLint | D4: regras de ESLint | Teste em Vitest | `typescript-eslint` só aceita TypeScript abaixo de 6.1; a pilha usa o 7 |
| 31 | Número de partidas | D4: um par A/B · Politia: várias, com pontos de volta | Várias, um par A/B para cada | Decisão de Victor |
| 32 | `display` do manifest | D4: `standalone` | `fullscreen` | Decisão de Victor: com a barra de status, o celular deitado cai para 3× |
| 33 | Teto do canvas | D4: 4096×4096 | Sem teto | O limite é do iOS, e borraria monitor de 5120 px |
| 34 | Prefixo `Neo-` | D1: qualquer peça fundida, mas 4 dos 15 exemplos não levam | 2 ou mais fundidas | Decisão de Victor; os 15 nomes saem iguais |
| 35 | Desempate das reações | Etapa 1: menor id da peça | Ordem das peças: molde, linhagem, posição | Na bancada o id é sorteado, e a mesma montagem mudava de resultado |
| 36 | Prateleira no celular | Etapa 1: faixa mais gaveta · conta da etapa 4: cabem 2 linhas ou mais em qualquer tela | Sempre à vista, 6 colunas. A partir da 7D, quem fica à vista é a mochila | Decisão de Victor |
| 37 | Validador do save | Proposta: conferir sobreposição e alcance | Só a forma e as referências | A geometria do motor não se copia em `persistence/`; a alavanca recusa |
| 38 | Ângulo do desenho | Figura do D2: inclinado, em 3/4 · regra de giro: 90° e encaixe nos 4 lados | Reto, de cima | Decisão de Victor: inclinada, a peça girada fica de cabeça para baixo |
| 39 | Precisão no toque | D4: lupa flutuante de 96 a 112 px · Victor, jogando: a linha do corte é pequena demais | Ampliar a linha na tela inteira, só no corte | Decisão de Victor; a lupa mostra maior, mas o dedo continuaria com a mesma folga |
| 40 | Som procedural | D4: osciladores ao vivo e um buffer de ruído | Trechos calculados uma vez num Worker e tocados em laço | Uma fonte por som custa menos no Android, e dá para testar em Node |
| 41 | O que é o jogo | GDD e plano até a 7B: uma bancada, e o pátio só na 15 · Victor: ferro-velho visto de cima, com personagem | Pátio na 7C; a bancada é uma estação dele | Era a ideia original. O prompt de 01/01/2027 dizia também "ninguém anda" e "passos: não há": caem |
| 42 | Ângulo do mundo | Prompt: "vista reta de cima" · imagem de referência: inclinada | Mundo inclinado, estações retas | Decisão de Victor: de cima, cliente e personagem virariam cabelo e ombros. A 38 continua valendo para a bancada |
| 43 | Tamanho do bloco no mundo | Claude: 32×32 com oficina de 13×8 · Gemini: 16×16 | 32×32, com oficina de 14×7 | Só com o celular deitado ela cabe em todo aparelho; com 16×16 o personagem teria 16×24 px CSS no Android de 720p |
| 44 | Número de atributos | Motor: 12 · prompt: 13, com Nível tecnológico | 13 para o jogador; no motor, 12 mais um número à parte | Ele não reage nem se propaga, então não entra no vetor |
| 45 | Objetos e peças | Plano: 30 e umas 72 · prompt: os mesmos números e, adiante, "mais de 30" e "mais de 100" | 34 e umas 104 | Decisão de Victor |
| 46 | Quando vira bomba | Prompt: "Energia muito alta" · motor: é assim que o bom Gerador funciona | Energia ≥ 75 com instabilidade ≥ 40, em qualquer função | Medido: só com Energia ≥ 75, de 80% a 89% dos Geradores virariam bomba. Com as duas, de 5% a 9% |
| 47 | Tesouro em objeto achado | Gemini: nunca · prompt: "qualquer lixo pode esconder um tesouro" | Pode ter, mais raro que no Balcão | O prompt é de Victor |
| 48 | Chegada do cliente | Gemini: pode vir sozinho · decisão de 30/12: o sino chama | O sino chama, e fica no mundo | No painel não se veria o cliente andar |
| 49 | "Inimigo principal" | Modelo do prompt: uma criatura · jogo: não há combate | O desafio é a instabilidade | O próprio Victor anotou que não é bem um inimigo |
| 50 | Lugar | GDD e planos: pátio no espaço, com astronauta · Victor, ao ver a amostra: um planeta de ferro-velho | Planeta, e personagem sem traje | Decisão de Victor em 01/01/2027. Os clientes já não usavam capacete |

## Fechado na etapa 1 (27/12/2026, aprovado por Victor)

Não existia em nenhuma fonte e foi definido aqui. Prova: [conferir.mjs](../etapas/etapa1/conferir.mjs). Plano: [plano.md](../etapas/etapa1/plano.md).

| Item | O que passou a valer | Onde |
|---|---|---|
| L1 | Vetor-alvo e eixos das 8 funções | [avaliacao.md](motor/avaliacao.md) |
| L2, em parte | `w_linhagem_extra` do Pirata = 0.10 | [clientes-compradores.md](conteudo/clientes-compradores.md) |
| L3 | Função F, instabilidade, oscilação | [atributos-propagacao.md](motor/atributos-propagacao.md) |
| L4 | λ de Umidade 0.65 e de Vivo 0.40 | [atributos-propagacao.md](motor/atributos-propagacao.md) |
| L5 | 6 conflitos, de 0.05 a 0.18 | [avaliacao.md](motor/avaliacao.md) |
| L6 | Reação nova R26 | [reacoes-fusao.md](motor/reacoes-fusao.md) |
| L7 | Valor, forma, sockets e origem das 24 peças | [catalogo-pecas.md](conteudo/catalogo-pecas.md) |
| L9, em parte | 9 defeitos com código e peso | [oficio.md](bancada/oficio.md) |
| L10, em parte | Barra de 4 espaços com dois modos | [oficio.md](bancada/oficio.md) |
| L17 | Esboço de cada tela | [mobile.md](tecnico/mobile.md) |
| P3 | Conta só com `+ - × ÷`, sem tabela inteira | [prng-relogio.md](tecnico/prng-relogio.md) |
| P6 | Preço de referência, que é o `ValorLocal` | [avaliacao.md](motor/avaliacao.md) |
| P8 | Campo `escola` | [dados.md](motor/dados.md) |
| P9 | Nomes em inglês | [idiomas.md](tecnico/idiomas.md) |
| Fora da lista | Vetor final, peça ociosa, quem funde, atributos e forma da peça fundida, uso da volatilidade | [reacoes-fusao.md](motor/reacoes-fusao.md), [avaliacao.md](motor/avaliacao.md) |

## Fechado na etapa 3 (28/12/2026, aprovado por Victor)

Plano: [plano.md](../etapas/etapa3/plano.md). Prova: `npm test`.

| Item | O que passou a valer | Onde |
|---|---|---|
| L21 | 12 modificadores novos: R13 e um para cada polo sem palavra | [nomes.md](motor/nomes.md) |
| Fora da lista | Sufixo das 4 anomalias que faltavam, na ordem de gravidade das falhas | [nomes.md](motor/nomes.md) |
| Fora da lista | Gatilho de cada prefixo e sufixo, empates e corte em 46 caracteres | [nomes.md](motor/nomes.md) |
| Fora da lista | `PROPULSOR` existe: empuxo no Tanque (16) e na Válvula de Alívio (20) | [catalogo-pecas.md](conteudo/catalogo-pecas.md) |
| Fora da lista | Peça volátil que chega a 100 só com gambiarras funde a bancada inteira, como R23 | [reacoes-fusao.md](motor/reacoes-fusao.md) |
| Fora da lista | R17 olha a Energia e a Umidade do momento, não as de nascença | [reacoes-fusao.md](motor/reacoes-fusao.md) |
| Fora da lista | Defeito das juntas passa para a peça nova | [reacoes-fusao.md](motor/reacoes-fusao.md) |
| Fora da lista | Peças, fundidas e palavras novas em inglês | [idiomas.md](tecnico/idiomas.md) |

**Para vigiar ao ajustar** (`npm run ligar -- --sortear 3`, 3000 montagens de cada tamanho):

| Peças | Fundem | Preço ÷ valor-base: mediana (máximo) | `PROPULSOR` | Função mais comum |
|---|---|---|---|---|
| 2 | 10.7% | 1.43 (2.94) | 4.8% | `MUSICA_ALERTA` 22.8% |
| 3 | 19.1% | 1.94 (3.25) | 2.4% | `ARTE_BIZARRA` 25.3% |
| 4 | 25.1% | 2.33 (3.14) | 1.6% | `ARTE_BIZARRA` 37.2% |

`PROPULSOR` continua o mais raro ao acaso, mas dá para buscar: 56 trios com peça de empuxo chegam a ele em algum arranjo, e 46 dão lucro. O melhor visto é Antena + Tanque + Ventrículo (5, 16, 17), a 2.63 ×. As quatro peças de empuxo juntas (11, 13, 16, 20) dão `ARTE_BIZARRA`, porque trazem fumaça, brilho e barulho demais.

## Fechado na etapa 4 (28/12/2026, aprovado por Victor)

Plano: [plano.md](../etapas/etapa4/plano.md). Prova: `npm test` e `npm run e2e`.

| Item | O que passou a valer | Onde |
|---|---|---|
| Fora da lista | Ritmo da solda, alcance, ímã, remendo, arrancar | [oficio.md](bancada/oficio.md) |
| Fora da lista | Prateleira sem gaveta, arranjos, deslocamento do dedo que encolhe embaixo | [mobile.md](tecnico/mobile.md) |
| Fora da lista | Etiqueta em três níveis, vagas, Repor | [tesouros-estoque.md](bancada/tesouros-estoque.md) |

**Para vigiar:** o ritmo da solda saiu de simulação, não de jogo. Cabos não mudam o equilíbrio: em 120 trios sorteados, o melhor preço de cada um tem mediana de 2.29 × o valor-base com peças encostadas, 2.32 com solda de até 2 blocos e 1.67 com arame de até 4.

## Fechado na etapa 5 (29/12/2026, aprovado por Victor)

Plano: [plano.md](../etapas/etapa5/plano.md). Prova: `npm test` e `npm run e2e`.

| Item | O que passou a valer | Onde |
|---|---|---|
| Fora da lista | Números dos 7 gestos do desmonte, fixadores e ordem de cada objeto | [desmonte.md](bancada/desmonte.md) |
| Fora da lista | Um tesouro por objeto e quanto vale; réplica vale metade sempre | [desmonte.md](bancada/desmonte.md) |
| Fora da lista | Desenho reto de cima, chassi com peças, criação feita das peças dela | [pixel-art.md](bancada/pixel-art.md) |
| Fora da lista | Fogo e fumaça por simulação | [pixel-art.md](bancada/pixel-art.md) |

**Para vigiar:** os números dos gestos são palpite, não saíram de jogo.

## Fechado na etapa 6 (30/12/2026, aprovado por Victor)

Plano: [plano.md](../etapas/etapa6/plano.md). Prova: `npm test` e `npm run e2e`.

| Item | O que passou a valer | Onde |
|---|---|---|
| Fora da lista | Receitas dos sons, limite de vozes, volumes, vibração, o que soa e quando | [mobile.md](tecnico/mobile.md), [sinais-atributos.md](bancada/sinais-atributos.md) |
| Fora da lista | Corte ampliado no celular | [mobile.md](tecnico/mobile.md) |
| Fora da lista | Guia de 15 passos e 9 lições | [desmonte.md](bancada/desmonte.md) |
| Fora da lista | Símbolo e padrão em preto e branco dos 9 fios | [oficio.md](bancada/oficio.md) |

**Para vigiar:** Victor ouviu os sons e aprovou, mas o teste às cegas dele teve só 4 tentativas (3 certas; Barulho baixo passou por Temperatura alta). Quadros por segundo no Android ainda não foram lidos.

## Fechado no plano final (30/12/2026, aprovado por Victor)

Plano: [PLANO-FINAL.md](../PLANO-FINAL.md). As decisões estão em [visao.md](visao.md).

| Item | O que passou a valer | Onde |
|---|---|---|
| P1 | Ligação dos 8 clientes com os 5 perfis de preço | [clientes-compradores.md](conteudo/clientes-compradores.md) |
| P2, L15 | Atributo negativo no cartão | [cartao.md](tecnico/cartao.md) |
| P4 | Osciloscópio é um modo do Estetoscópio | [oficio.md](bancada/oficio.md) |
| P5, L11 em parte | Lucro e custo do setor multiplicam depois da fórmula | [prestigio-tempo.md](metas/prestigio-tempo.md), [avaliacao.md](motor/avaliacao.md) |
| P7 | Desafio em `?d=` | [cartao.md](tecnico/cartao.md) |

**Para vigiar:** nos exemplos de [megaprojetos.md](metas/megaprojetos.md), 11 dos 13 subsistemas uma peça bruta sozinha já resolve. Na 7B os limites passaram a sair do nosso motor, medidos por `tools/encomendas.ts`.

## Fechado na etapa 7 (30/12/2026)

Plano: [plano.md](../etapas/etapa7/plano.md). Prova: `npm test` e `npm run economia`.

| Item | O que passou a valer | Onde |
|---|---|---|
| L2 | Os 32 pesos que faltavam, um peso para sucata, e `s_limpo` 0.25 do Bio-Contrabandista | [clientes-compradores.md](conteudo/clientes-compradores.md) |
| L11, em parte | Dinheiro inicial 150, luz 40 por dia, objeto a 1.1 × a soma dos valores-base | [clientes-compradores.md](conteudo/clientes-compradores.md) |
| Fora da lista | Barganha, paciência, o que cada cliente traz, recusa e nicho de cada um | [clientes-compradores.md](conteudo/clientes-compradores.md) |
| Fora da lista | Guia até a primeira venda, em 18 passos | [desmonte.md](bancada/desmonte.md) |
| Fora da lista | Sons do Balcão, tela e tamanho dos retratos | [mobile.md](tecnico/mobile.md) |

| Jogador simulado, 60 dias | Dia 20 | Junta 4500, a taxa do setor 2 | Lotes do governo |
|---|---|---|---|
| Cuidadoso | 5739 cr | sempre, no dia 16 | 0 |
| Misto | 3447 cr | sempre, no dia 25 | 0 |
| Apressado | 1944 cr | em 88% das partidas, no dia 45 | 0 |
| Preguiçoso, que só revende | 190 cr | nunca | 19 |
| Atravessador, que barganha perfeito | 246 cr | nunca | 4 |

**Para vigiar:** limites, paciência e o quanto cada um cede são palpite, e a simulação só garante que ninguém trava. A dívida quase não acontece; ela pesa a partir da etapa 12. Victor jogou o Balcão e gostou, mas achou repetitivo sem metas de médio e longo prazo: por isso a etapa 7B vem antes da 8.

## Fechado na etapa 7B (31/12/2026)

Plano: [plano-b.md](../etapas/etapa7/plano-b.md). Prova: `npm test`, `npm run economia` e `node tools/encomendas.ts`.

| Item | O que passou a valer | Onde |
|---|---|---|
| Fora da lista | Encomendas de 3 módulos: exigências, prêmio de 1.2×, 10 temas, sorteio | [megaprojetos.md](metas/megaprojetos.md) |
| Fora da lista | Primeiro trecho da nave: 3 reparos de uma encomenda e 1500 créditos, e um comprador a mais por dia | [megaprojetos.md](metas/megaprojetos.md) |
| Fora da lista | O Escritório é o quarto lado da bancada, e não uma tela à parte | [mobile.md](tecnico/mobile.md) |
| Fora da lista | A ordem dos fios fica à vista com a Pinça na mão | [desmonte.md](bancada/desmonte.md) |

| Jogador simulado | Reparos nos dias (mediana) | Dias por encomenda | Dia 20 |
|---|---|---|---|
| Cuidadoso, 72 partidas | 6, 12 e 19 | 5 | 5561 cr |

O critério de juntar 4500 créditos entre os dias 15 e 20 saiu: agora ele gasta esse dinheiro na nave, no mesmo prazo. No lugar, o dinheiro do dia 20 não pode passar de 5739, o de antes da nave: senão o conserto não pesaria.

**Para vigiar:** 1 em cada 10 partidas do cuidadoso só termina a nave no dia 29 ou depois. Os nomes e as falas dos temas são proposta.

## Fechado em 01/01/2027: o ferro-velho visto de cima

O prompt de Victor foi comparado com os planos, e o Gemini revisou duas vezes. Só documentos mudaram. As decisões estão em [visao.md](visao.md), e as etapas, em [PLANO-FINAL.md](../PLANO-FINAL.md).

| Item | O que passou a valer | Onde |
|---|---|---|
| Fora da lista | Mapa, estações, controles, sino no mundo, área de sucata e mochila | [ferro-velho.md](mundo/ferro-velho.md) |
| Fora da lista | Três árvores de habilidades e a regra de que nenhuma faz o gesto sozinha | [habilidades.md](metas/habilidades.md) |
| Fora da lista | Plano da 7C | [plano-c.md](../etapas/etapa7/plano-c.md) |

**Medido para decidir:** 6143 montagens estáveis ao acaso, de 2, 3 e 4 peças encostadas.

| Regra para virar bomba | Das criações | Dos Geradores |
|---|---|---|
| Energia ≥ 75 | 12.8% a 15.2% | 80% a 89% |
| Energia ≥ 90 | 3.1% a 6.1% | 46% a 56% |
| Energia ≥ 75 e Temperatura ≥ 60 | 5.5% a 7.6% | 37% a 41% |
| **Energia ≥ 75 e instabilidade ≥ 40** | **0.4% a 1.0%** | **5% a 9%** |

Das 44 que a regra escolhida deu, 31 seriam Gerador, e 13, outra função.

**Para vigiar:** andar sem atalho e carregar peça entre estações, juntos, são o maior risco. Por isso Victor joga e diz, com a 7D pronta.

### Etapa 7D (01/01/2027)

Aprovadas por Victor com o plano, e medidas em `npm run economia`:

| Item | O que passou a valer | Onde |
|---|---|---|
| P10 | O mapa do pátio | [ferro-velho.md](mundo/ferro-velho.md) |
| P11 | Nível tecnológico: 1 em 50, de 0.7 a 1.4 nas pontas; criação e fundida levam a média, pesada pelo valor | [avaliacao.md](motor/avaliacao.md) |
| P12 | Esgotada: metade da força, nunca abaixo de 15, com o sinal mantido, e metade do valor | [ferro-velho.md](mundo/ferro-velho.md) |
| P13 | Mochila de 36, 1 peça por espaço; a da bancada guarda o dela; cheia, a peça fica onde está | [ferro-velho.md](mundo/ferro-velho.md) |
| P14 | **Recusada:** o lote grátis do governo continua. Peças que juntas valem menos de 150 créditos não o seguram | [clientes-compradores.md](conteudo/clientes-compradores.md) |
| Fora da lista | Dose da sucata, 1 a 2 peças por dia; objeto inteiro a cada 20 dias | [ferro-velho.md](mundo/ferro-velho.md) |
| Fora da lista | Lista de peças da nave e instalação por item | [megaprojetos.md](metas/megaprojetos.md) |
| Fora da lista | Bomba: 0.77% das montagens; pesos dos perfis; recusam Inspetor, Novato e Bio-Cultivadora | [avaliacao.md](motor/avaliacao.md) |
| Trocado | O cuidadoso terminava o primeiro trecho entre os dias 15 e 20, com 9 em 10 até o 30. Agora, entre 19 e 25, com 9 em 10 até o 35 | [plano-d.md](../etapas/etapa7/plano-d.md) |

## Lacunas (não existem em nenhuma fonte)

Cada uma fecha na etapa indicada do [plano final](../PLANO-FINAL.md).

**Motor**
- Nenhuma.

**Conteúdo**
- L8 (11). Receitas das anomalias citadas nos megaprojetos do D3.
- L9 (14). Níveis de raridade e de `craftingTier`, lista de facções e biomas.
- L10 (8 e 15). Prazo de validade da gambiarra; números do pátio vivo.

**Economia e metas**
- L11 (12). Preço de ferramentas e upgrades.
- L21 (16). Custo e listas dos trechos 2 a 8 da nave. Só o ritmo está decidido: 19 a 25 dias de jogo cada.
- L12 (13). Metas de pontos e especificações das 7 crises sem exemplo.
- L13 (14). Fórmula da licença mínima da peça viajante.
- L14 (14). Regras do leilão: rivais, lances e pistas.

**Técnico**
- L16 (14). Sobras congeladas no formato do D4.
- L18. Save no iPhone: o D4 não traz as seções 1.2 e 1.3, só um link quebrado entre dois códigos. **Preenchido** com fontes oficiais em [save.md](tecnico/save.md).
- L19. Idiomas: nenhuma fonte trata. Regras em [idiomas.md](tecnico/idiomas.md).
- L20. 16 linhas dos prompts estão cortadas na margem do PDF do Gemini. Não afeta os dossiês.

## Propostas (aguardam aprovação de Victor; não são regra)

De 01/01/2027. A direção está aprovada; os números saem de simulação no plano de cada etapa.

| # | Etapa | Proposta | Onde |
|---|---|---|---|
| P15 | 9 em diante | 12 clientes novos, e cada um o melhor comprador em 1% a 20% das criações quando forem 20 | [clientes-compradores.md](conteudo/clientes-compradores.md) |
| P16 | 10B | Os 60 nós das árvores, como se ganha ponto, e habilidades que ficam para sempre ao mudar de setor | [habilidades.md](metas/habilidades.md) |
