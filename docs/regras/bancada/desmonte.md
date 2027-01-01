# Desmonte: gestos, objetos e tesouros

Como as 24 peças saem dos 6 objetos. Aprovado na etapa 5. Os números dos gestos não existem em nenhuma fonte: são palpite até serem jogados, e ficam no topo de `src/engine/sim/work.ts`. O sentimento buscado e os upgrades estão em [oficio.md](oficio.md).

## Como funciona

- O objeto ocupa a estação **Desmontador**, nos 8×6 blocos. A montagem fica em outra, a **Bancada**. Cada uma fica como estava ao sair.
- As 4 peças ficam no chassi, presas por **fixadores**. Peça com todos soltos sai para a mochila; com ela cheia, fica no objeto.
- Depois das quatro, a bancada mostra a fila dos objetos comprados no Balcão, para escolher. A partida começa com a Pistola do programa de reciclagem do governo. Terminar um objeto libera o próximo: a partir daí os clientes podem trazê-lo.
- A peça nasce ao sair, já com os defeitos que ganhou.
- **Previsto:** na 7D, a peça solta vai para a mochila; cheia, ela fica no objeto até haver espaço. O objeto achado na área de sucata entra na mesma fila, já com marcas ([ferro-velho.md](../mundo/ferro-velho.md)).

## Gestos

Todo gesto tem **avanço** e **tensão**, de 0 a 100. A agulha fica vermelha em 60; em 100 o erro acontece e fica na peça. No máximo 1 erro por fixador.

| Gesto | Como | O que sobe a tensão | Erro | Com "Segurar" |
|---|---|---|---|---|
| Parafuso (`6`) | 2 voltas, em círculo ou na vertical (1 volta = 64 px) | acima de 2 voltas/s; sentido errado; ponteira errada | `PARAFUSO_ESPANADO`; a cabeça só sai com um corte de 0.5 bloco | gira sozinho; soltar ao terminar |
| Corte (`8`) | seguir a costura; no dedo, ela amplia antes ([mobile.md](../tecnico/mobile.md)) | acima de 2 blocos/s; sair mais de 0.2 bloco da linha (0.12 com cano atrás) | `RISCO_CORTE` | anda a 1 bloco/s; soltar no fim |
| Fios e pinos (`9`) | tocar em cada um, na ordem | não há: a ordem errada já é o erro | `PONTA_CHAMUSCADA`; nos pinos, `RISCO_CORTE` | igual |
| Válvula (`6`) | girar até a faixa certa (10% do curso; 6% no Cofre) e manter 0.8 s | forçar o batente | `VALVULA_EMPENADA` | a agulha sobe; soltar na faixa |
| Núcleo (`9`) | erguer 1.5 bloco só no frio. Ciclo de 4 s: 2.2 frio, 0.4 aviso, 1.4 quente. Parado no quente não queima | mover quente; sair do trilho de 1 bloco | `MANCHA_TEMPERA` | sobe a 0.9 bloco/s; soltar no aviso |
| Peça viva (mão) | afagar 2.5 blocos, de 0.5 a 1.5 bloco/s | esfregar depressa; puxar agitada | `CICATRIZ_NECROSADA` | segurar até acalmar |
| Polir (`7`) | 2 passadas limpam; pronto com 90% limpo | 6 passadas no mesmo ponto, em mais de 20% da área | `RISCO_LIXA` | soltar quando brilhar |

- **Ponteiras:** sextavada, fenda-cruz e tri-lobada, em 3 botões com a Chave na mão, ou tecla `T`. A tri-lobada solta no sentido do relógio; as outras, ao contrário.
- **Fios:** humano, terra (preto tracejado) por último. Alienígena, âmbar por último. Orgânico, nervo cintilante por último. Pirata, a cor mente: o fio-gatilho sai primeiro, e quem o acha é o trajeto ou o Geiger. Todo fio tem listra e símbolo além da cor.
- **Pinos da Placa:** em pares opostos na diagonal.
- **Polir:** duas passadas no mesmo ponto só contam separadas com 0.25 s entre elas. Sem isso, o vai e vem natural da mão riscaria sempre.
- **Girar:** pegando na cabeça, deslizar na vertical (subir é contra o relógio); pegando em volta dela, em círculo.
- **Interrupção** do aparelho não causa erro: o fixador volta ao começo.
- A linha de leitura explica cada erro. É assim que se aprende a regra.
- **Com a Pinça na mão, a ordem do objeto aberto fica à vista** (`pliersRule` em `strip.ts`), e continua lá depois de cada corte certo. A lição só aparece uma vez, e Victor errava sempre. No Drone a frase muda quando o gatilho sai, e no Motor, quando a glândula se acalma. Até 39 letras, para caber em 360 px.
- **"Segurar em vez de arrastar"** é uma opção do aparelho (`localStorage`, `scrapyard-0g:hold`). Vale também para a solda (soltar antes de 95% sai torta) e para mover peças: toca nela, toca no destino.

## Guia e lições

Aprovado na etapa 6. O passo é calculado da partida e da tela, e não vai no save (`src/ui/hud/guide.ts`). No aparelho, em `scrapyard-0g:guide`, ficam a partida guiada, se já houve uma e as lições aprendidas.

- **Guia:** 17 passos, do pátio e da Pistola à primeira venda, com Bobina e Cano, que encostados dão sempre 139 créditos no laudo e a reação R12. Trava tudo o que o passo não pede, menos o Menu e Pular. A Empunhadura fica para a pessoa fazer sozinha.
- **No Balcão** (etapa 7): 16, ir até lá; 17, tocar o sino, mostrar a criação ao Contrabandista e oferecer; 18, fechar a oficina. Ele paga até 199 créditos por ela. Pedir demais mostra a cara e a fala dele, mas não gasta oferta nem paciência. Dispensar fica travado: é o único cliente do dia. Partida de antes do Balcão, sem visita no dia 1, termina o guia no laudo.
- **No pátio:** cada passo do guia tem o seu lugar. Fora dele, o cartão manda andar, com uma seta na estação, ou sair, com o botão piscando. Estação que o passo não pede não abre. Tocado o sino, ele espera o cliente chegar.
- **O erro não acontece:** a marca, a junta ruim ou a ordem errada são recusadas, a linha de leitura explica, e o cartão diz "Voltou como estava. Tente de novo.".
- **Lições**, uma por gesto que a Pistola não tem: inspecionar, válvula, fios alienígenas, cano atrás da costura, peça viva, fios piratas, crosta, nervos e pinos. Não travam nada. Aparece a da ferramenta na mão ou, sem ela, a primeira pendente do objeto. O erro daquele gesto é recusado até o primeiro acerto.
- **Duas lições não são de gesto:** a da estante, na primeira vez na Prateleira, e a da sucata, no pátio, enquanto houver algo no chão. Cada uma se aprende ao passar ou ao pegar a primeira peça.
- **✓** só tira a lição da frente. **Pular** no guia encerra o guia; numa lição, dispensa todas. "Rever o guia", em Opções, zera tudo.
- "Com guia" vem ligado só no primeiro jogo novo do aparelho. As frases têm até 82 letras, para caber no menor celular, e mudam com o dedo e com "Segurar".

## Os 6 objetos

`→` trava: antes da hora nada acontece, e a tela diz o que falta. `⚠` deixa fazer antes, e causa o erro. Sai da coluna "Risco no desmonte" do [catálogo](../conteudo/catalogo-pecas.md).

| Objeto | Fixadores por peça |
|---|---|
| 1 Pistola | **2 Célula:** tri-lobado → núcleo · **1 Cano:** costura, depois de tirar a Célula, que o aquece (⚠ `RISCO_CORTE`) · **3 Empunhadura:** sextavado e fenda-cruz, este meio espanado (começa com tensão 40) · **4 Bobina:** 3 fios humanos |
| 2 Rádio | **5 Antena:** sextavado e fenda-cruz · **6 Válvula de Áudio:** válvula · **7 Caixa-Preta:** 3 fios alienígenas · **8 Carcaça:** costura torta |
| 3 Geladeira | **9 Serpentina:** costura com cano atrás · **10 Compressor:** fio do dreno, depois 2 sextavados (⚠ `RISCO_LIXA`) · **11 Estabilizador:** tri-lobado · **12 Bandeja:** viva |
| 4 Drone | **13 Rotor:** 2 sextavados · **14 Lâmpada:** tri-lobado · **15 Bulbo:** viva · **16 Tanque:** 3 fios piratas, depois válvula (⚠ `RISCO_CORTE`) |
| 5 Motor | **17 Ventrículo:** viva, depois núcleo (⚠ `CICATRIZ_NECROSADA`) · **18 Glândula:** viva, depois 3 nervos (⚠ `CICATRIZ_NECROSADA`) · **19 Brânquia:** crosta para polir · **20 Válvula de Alívio:** válvula, depois costura (⚠ `VALVULA_EMPENADA`) |
| 6 Cofre | **23 Núcleo:** núcleo · **24 Selo:** tri-lobado, depois de tirar o Núcleo (⚠ `MANCHA_TEMPERA` no Núcleo) · **22 Fechadura:** válvula fina · **21 Placa:** 4 pinos |

O efeito de cada defeito está em [oficio.md](oficio.md). Dois casos do catálogo: a Lâmpada com o parafuso espanado perde 30% do Brilho (95 vira 67), e a Placa com um pino fora de ordem ganha 10 de Radiação (65 vira 75, já faixa alta).

## Tesouros do protótipo

Um por objeto, na regra 2+1 de [tesouros-estoque.md](tesouros-estoque.md). Só conta se for confirmado **antes de tirar a peça** e se ela sair **sem defeito novo**. No Cano e na Placa também é preciso polir a crosta, antes ou depois de confirmar; ela não prende a peça.

| Objeto | Peça | `TesouroId` | Pistas na tela | Confirma | Valor-base |
|---|---|---|---|---|---|
| 1 | Cano | `LIGA_RARA` | pixel dourado na quina; pintura fosca | Lupa ou Balança | 60 → 90 |
| 2 | Caixa-Preta | `IA_PRESA` | LED em código; calor leve com tudo desligado | Estetoscópio ou Geiger | 120 → 180 |
| 3 | Compressor | `REPLICA` (pegadinha) | brilho novo demais; névoa de solvente | Lupa ou Balança | 50 → 25 |
| 4 | Tanque | `CONTRABANDO` | parafuso de outra escola; base torta | Balança ou Estetoscópio | 35 → 53 |
| 5 | Glândula | `SIMBIONTE` | gotas; tremor irregular | Estetoscópio ou Termômetro | 120 → 180 |
| 6 | Placa | `BRASAO` | relevo sob a crosta; quina turquesa | Lupa ou Balança | 130 → 195 |

- Tesouro vale 1.5 × o valor-base, arredondado: o save só aceita valor inteiro.
- **A réplica vale metade sempre.** A ferramenta só revela, senão compensaria não olhar. Quem não olhou descobre no laudo.
- **A confirmação é um aviso, não um número.** A agulha treme e a linha de leitura diz o que foi achado. O número mostrado é o verdadeiro, e em 6 das 12 combinações ele é zero.
- **Metade dos objetos comprados vem sem tesouro**, e aí não há pista na tela. A Pistola do governo nunca tem. Os outros 18 tesouros do catálogo entram na etapa 8, e o tesouro passa a variar no mesmo objeto.
