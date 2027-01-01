# Scrapyard 0G: plano final do jogo

Etapas 7 a 17: tudo o que falta depois do protótipo ([PLANO.md](PLANO.md), etapas 1 a 6). Depois da 17, só polimento. Aprovado por Victor em 30/12/2026.

**Mudou em 01/01/2027.** O jogo é um ferro-velho visto de cima, com um personagem que anda, e a bancada é o que se abre ao chegar numa estação ([ferro-velho.md](regras/mundo/ferro-velho.md)). Entraram as etapas 7C, 7D e 10B, e o conteúdo cresceu para 34 objetos, umas 104 peças e 20 clientes.

Este é o plano geral. Cada etapa ganha um plano próprio em `docs/etapas/etapaN/plano.md` antes de começar, com arquivos, testes e passos. As regras do jogo não se repetem aqui: cada etapa diz o que ler em `docs/regras/`. As decisões de Victor estão em [visao.md](regras/visao.md).

| # | Etapa | Depende de | No fim dá para |
|---|---|---|---|
| 7 | Balcão e dinheiro (**feita em 30/12/2026**) | 6 | comprar sucata, vender criação e fechar o dia |
| 7B | Encomendas e a nave (**código pronto em 31/12/2026**) | 7 | ter o que buscar em dias e em semanas |
| 7C | O ferro-velho (**código pronto em 01/01/2027**) | 7B | andar pelo pátio e pela oficina, e jogar tudo o que já existe chegando às estações |
| 7D | Sucata, mochila e Nível tecnológico (**código pronto em 01/01/2027**) | 7C | catar peça no chão, escolher o que carregar e montar uma bomba |
| **8** | **Consequências: a próxima** | 7D, dossiê 5A | enganar ou avisar o cliente, e ver o que volta |
| 9 | Preparar, e lote A | 8, dossiê 5B | descontaminar e testar antes de abrir 7 objetos novos |
| 10 | Manual, Vitrine e tempo real | 8 | registrar descobertas e expor criações que ajudam a oficina |
| 10B | Habilidades | 8, 9, 10 | escolher o que aprender em Solda, Desmonte e Comércio |
| 11 | Relíquias, encomendas maiores, e lote B | 9, 10 | caçar fragmentos e fundir de propósito |
| 12 | Oficina: energia, ferramentas, prensa | 9, 10 | administrar luz, oxigênio, desgaste e fundição |
| 13 | Crises, mercado, e lote C | 11, 12 | viver temporadas que mudam preço, sucata e perigo |
| 14 | Cartão, eventos e desafios | 13 | trocar peças e disputar com amigos |
| 15 | Guincho, pátio vivo e funcionários | 12 | buscar destroços e delegar o repetido |
| 16 | Setores, história, final, e lote D | todas | mudar de setor, terminar a nave e ver o final |
| 17 | Fechamento | todas | publicar a versão 1.0 |

As pendências da etapa 6 (Android real e alguém que nunca jogou) não travam a 7, mas valem ser feitas antes: o que essa pessoa não entender hoje fica pior com dinheiro em cima.

## Pesquisa

Uma só, em dois prompts que Victor roda no Gemini: [prompt-dossie-5.md](ideias/prompt-dossie-5.md). O 5A chega antes da etapa 8; o 5B, antes da 9. O resto que falta é número de equilíbrio, e sai de simulação.

## Vale para todas as etapas

- Continua valendo a lista de [PLANO.md](PLANO.md): computador e celular iguais, motor puro, textos em `i18n/`, bancos e chaves com `scrapyard-0g`.
- Todo sistema novo leva junto som (`voices.ts`, `cues.ts`), lição, "Segurar", texto em português e inglês, e arte com as 38 cores.
- Mudou o save: `SAVE_VERSION`, passo em `registry.ts` e regra em `validator.ts`. Os ids já publicados não mudam.
- Cada etapa termina jogável. `npm run economia` nasce na 7 e roda em todas.
- **Nas etapas 7, 12 e 15, parar e perguntar:** ainda é gostoso mexer na peça? Se não, conserta antes de seguir. **Com a 7D pronta, também:** andar e carregar peça ainda é gostoso depois de uma semana de jogo? Sem atalho entre estações, é o maior risco do plano.
- Da 7C em diante, o celular é só deitado, e todo sistema novo ganha um lugar no pátio ou na oficina.

## Tamanho do conteúdo

- **Objetos:** 4 lotes de 7, com umas 20 peças novas e 8 repetidas por lote. No fim, **34 objetos e perto de 104 peças**. Até os setores chegarem na 16, os lotes A, B e C entram aos poucos, conforme os dias passam.
- **Clientes:** 3 novos por lote, de 8 para **20**. Os 12 nomes propostos estão em [clientes-compradores.md](regras/conteudo/clientes-compradores.md).
- **Setor:** de 19 a 25 dias de jogo, com um trecho da nave em cada um, para caber uma crise (7 a 15) e um megaprojeto (3 a 6).
- **Arte, o maior custo.** Falta desenhar, tudo por código:

| O quê | Quanto | Etapa |
|---|---|---|
| Personagens andando, em 3 vistas | 21: o personagem e 20 clientes, sobre um corpo-base | 7C (9), 9, 11, 13 e 16 (3 em cada) |
| Cenário do pátio e da oficina | 1 completo; depois, 7 setores com chão, fundo e destroços próprios | 7C e 16 |
| Nave dos sonhos, inclinada | 4 estados do primeiro trecho; depois, os outros 7 trechos | 7C e 16 |
| Objetos | 28 | 9, 11, 13 e 16 |
| Peças | umas 80 | 9, 11, 13 e 16 |
| Retratos | 48: 12 clientes com 4 expressões | 9, 11, 13 e 16 |
| Funcionários e destroços do guincho | | 15 |

## O que o motor mostrou

Medido em 30/12/2026, com montagens sorteadas das 24 peças:

- Os 13 subsistemas dos megaprojetos de exemplo são alcançáveis, mas 11 deles uma peça bruta sozinha já resolve, o que a regra proíbe. O gerador tira os limites do nosso motor.
- Criação de 2, 3 e 4 peças vale, na mediana, 209, 469 e 713 créditos.
- Com os pesos que faltam valendo 1, o Colecionador é o melhor comprador em 54% das montagens, e o Engenheiro, em 6%.
- Criação guardada, avaliada de novo, vale na mediana 54% do que o laudo prometeu: a peça precisa guardar os dados do laudo.
- Todos os arranjos de duas peças são 1308 e levam 0.6 s num computador. O gerador de contratos sorteia uma amostra, e não varre tudo.

---

## Etapa 7: balcão e dinheiro

**Feita em 30/12/2026.** Plano aprovado: [plano.md](etapas/etapa7/plano.md).

**Ler:** [clientes-compradores.md](regras/conteudo/clientes-compradores.md), [avaliacao.md](regras/motor/avaliacao.md), [tesouros-estoque.md](regras/bancada/tesouros-estoque.md), [mobile.md](regras/tecnico/mobile.md), [save.md](regras/tecnico/save.md), [prng-relogio.md](regras/tecnico/prng-relogio.md).

**Entra:**
- O Balcão, terceiro lado da bancada, e os 8 clientes, com 4 expressões cada e falas. Trazem um objeto para vender, ou querem comprar.
- Inspecionar no balcão com as 5 ferramentas, barganhar, comprar, recusar. Opção de desligar a paciência.
- Fila de objetos fechados. Vender criação, peça solta ou o objeto inteiro sem abrir.
- O laudo mostra quanto cada comprador conhecido pagaria, e a peça guardada leva os dados dele.
- "Fechar oficina": resumo, contas, dívida e dia seguinte. A Pistola do começo vira o primeiro lote do governo, e o guia vai até a primeira venda.
- O objeto comprado já pode vir sem tesouro. O livro de linhagem (`lineageLedger`) e as 12 últimas vendas entram no save.
- `npm run economia`: joga centenas de dias com jogadores simples (cuidadoso, apressado, preguiçoso) e mostra renda, dívida e comprador dominante.

**Fecha:** L2; dinheiro inicial e preço da sucata, da L11.

**Pronto quando:**
- Nenhum jogador simulado fica travado.
- Nenhum cliente é o melhor comprador em mais de 35% das montagens. (Com 20 clientes, o teto proposto é 20%.)
- A criação guardada vale o mesmo que no laudo.

## Etapa 7B: encomendas e a nave

**Código pronto em 31/12/2026.** Plano aprovado: [plano-b.md](etapas/etapa7/plano-b.md). Falta Victor jogar uma semana de jogo e aprovar o desenho da nave.

Victor jogou o Balcão e achou legal, mas repetitivo: o dinheiro só compra mais sucata. Em 30/12/2026 ele pôs esta etapa antes da 8. A direção está aprovada; números e telas saem do plano da etapa.

**Ler:** [megaprojetos.md](regras/metas/megaprojetos.md), [prestigio-tempo.md](regras/metas/prestigio-tempo.md), [avaliacao.md](regras/motor/avaliacao.md), [clientes-compradores.md](regras/conteudo/clientes-compradores.md).

**Entra:**
- **Encomendas**, de 3 a 6 dias. São 3 módulos, entregues aos poucos, cada um com duas exigências que se contrariam na sucata, como "Temperatura ≥ 80 com Energia ≤ 20". Aparecem quando o Rádio é liberado, e o jogador escolhe uma entre duas. Sem prazo e sem punição.
- O laudo diz se a criação serve, ou quanto falta. A encomenda paga mais que vender os módulos separados.
- **Nave dos sonhos:** a carcaça à vista no Escritório, a tela nova. O primeiro trecho pedia 3 encomendas e 4500 créditos, uns 15 a 20 dias; na 7D ganhou a lista de peças.
- `npm run economia` passa a cumprir encomendas.

**O que o motor mostrou** (30/12/2026, 1500 montagens ao acaso de cada tamanho, solda limpa):

| Objetos liberados | Pedidos de 2 exigências que peça bruta não resolve | Montagem ao acaso de 4 peças que serve, na mediana |
|---|---|---|
| 1 | 2 | 10.8% |
| 2 | 23 | 3.5% |
| 3 | 29 | 2.1% |
| 6 | 50 | 2.1% |

**Pronto quando:**
- Toda encomenda tem solução com o que já foi liberado, e nenhuma sai com uma peça bruta só.
- O jogador cuidadoso da simulação termina o primeiro trecho em 15 a 20 dias.
- Victor joga uma semana de jogo e diz o que está buscando sem olhar a tela.

## Etapa 7C: o ferro-velho

**Código pronto em 01/01/2027.** Falta Victor jogar e dizer se andar é gostoso. Plano detalhado: [plano-c.md](etapas/etapa7/plano-c.md).

**Ler:** [ferro-velho.md](regras/mundo/ferro-velho.md), [pixel-art.md](regras/bancada/pixel-art.md), [mobile.md](regras/tecnico/mobile.md), [oficio.md](regras/bancada/oficio.md).

**Entra:**
- O pátio e a oficina vistos de cima, com câmera inclinada, e o personagem que anda por teclado, mouse e dedo.
- Os quatro lados da bancada viram estações. Saem os quatro botões da barra e a tecla `M`.
- O sino no mundo, e os clientes que vêm da Doca andando.
- A nave dos sonhos no pátio, em 4 estados. Fornalha, rebocador, área de sucata e Quadro aparecem como cenário.
- Celular só deitado. Guia que começa andando. Menu com o pátio ao fundo.

**Não entra:** nenhuma regra, número ou campo de save.

**Pronto quando:**
- Um dia inteiro se joga só com teclado, só com mouse e só com o dedo.
- A oficina cabe inteira na tela, do Android estreito ao 4K.
- `npm run economia` e o oráculo dão os números da 7B.
- Victor joga e diz se andar é gostoso.

## Etapa 7D: sucata, mochila e Nível tecnológico

**Código pronto em 01/01/2027.** Falta Victor jogar e dizer se carregar peça entre estações é gostoso. O que mudou e o que se mediu: [plano-d.md](etapas/etapa7/plano-d.md).

**Ler:** [ferro-velho.md](regras/mundo/ferro-velho.md), [avaliacao.md](regras/motor/avaliacao.md), [tesouros-estoque.md](regras/bancada/tesouros-estoque.md), [clientes-compradores.md](regras/conteudo/clientes-compradores.md), [save.md](regras/tecnico/save.md), [nomes.md](regras/motor/nomes.md).

**Entra:**
- Área de sucata: peças soltas todo dia, riscadas, fundidas ou esgotadas, sempre de tecnologia baixa; e, às vezes, um objeto inteiro muito estragado.
- Mochila de 36 espaços. A prateleira vira estação, e Bancada, Balcão e Escritório passam a ver só a mochila.
- **Nível tecnológico**, o 13º atributo: no preço, na identidade e na Lupa. Não reage.
- **Bomba**, o primeiro tipo de criação por faixa: Energia ≥ 75 com instabilidade ≥ 40.
- O jogador simulado Catador em `npm run economia`.
- A lista de peças dos três reparos da nave.

Nível tecnológico e Bomba mexem no preço. Ficam na mesma etapa para reequilibrar a economia uma vez só.

**Fechou:** P10 a P14 em [divergencias.md](regras/divergencias.md).

**Pronto quando:**
- Quem só cata nunca trava, e ganha menos que quem compra.
- O cuidadoso termina o primeiro trecho entre os dias 19 e 25.
- Partida da versão 5 abre na 6 sem perder peça.
- Sem Bomba e com Nível tecnológico 50 em tudo, o oráculo dá os números de hoje.
- Victor joga uma semana de jogo e diz se carregar peça é gostoso.

## Etapa 8: consequências

**Ler:** [tesouros-estoque.md](regras/bancada/tesouros-estoque.md), [clientes-compradores.md](regras/conteudo/clientes-compradores.md), [catálogo](regras/conteudo/catalogo-pecas.md), [prng-relogio.md](regras/tecnico/prng-relogio.md), [prestigio-tempo.md](regras/metas/prestigio-tempo.md), dossiê 5A.

**Entra:**
- Avisar o cliente do tesouro ou calar. As 3 reputações: honesto, contrabandista e colecionador.
- Papelada verdadeira e falsa, peça roubada, suspeita e fiscalização surpresa, em número de ações.
- Módulos de nave entre as encomendas, que podem falhar na viagem. Clientes que voltam: gratos, furiosos ou só com notícia. Validade da gambiarra.
- Os outros 18 tesouros do catálogo e o prêmio do conjunto (peças 5, 13 e 22). Cada objeto sorteia um dos seus, ou nenhum.
- Três relógios (`engine/clock/threeClocks.ts`), usados daqui em diante.
- O fiscal e os clientes que voltam chegam andando pelo pátio. Vender bomba a quem não devia é um dos casos que voltam.

**Fecha:** a validade da gambiarra, da L10.

**Pronto quando:**
- Todo retorno e toda batida têm causa que o jogador viu.
- Relógio mexido nunca tira nada.
- Os 24 tesouros se descobrem por 2 pistas e 1 ferramenta.

## Etapa 9: preparar, e lote A

**Ler:** [desmonte.md](regras/bancada/desmonte.md), [oficio.md](regras/bancada/oficio.md), [sinais-atributos.md](regras/bancada/sinais-atributos.md), [pixel-art.md](regras/bancada/pixel-art.md), dossiês 5A e 5B.

**Entra:**
- Descontaminar antes de abrir: raspar fungo, drenar refrigerante, medir radiação.
- Bancada de testes: ligar a peça e achar o defeito por tensão, temperatura, vibração e ouvido.
- Gestos novos: cofre por cliques, placa queimada, afinar motor.
- Lote A: 7 objetos de frio, umidade e lixo comum (S1 e S2), e 3 clientes novos. Com mais de 8 conhecidos, Lupa e laudo passam a mostrar só os 5 que pagam mais.
- O fixador passa a ser do objeto, e não da peça, para a mesma peça caber em vários objetos.

**Pronto quando:**
- Os 7 objetos se desmontam com mouse, dedo e "Segurar".
- A ordem errada deixa a marca prevista.
- A partida salva no meio de um objeto abre igual.

## Etapa 10: Manual, Vitrine e tempo real

**Ler:** [manual-vitrine.md](regras/metas/manual-vitrine.md), [prestigio-tempo.md](regras/metas/prestigio-tempo.md), [prng-relogio.md](regras/tecnico/prng-relogio.md).

**Entra:**
- No Escritório, o Manual de 5 categorias, quase vazio. Partida antiga entra com o que a prateleira prova.
- Vitrine de 4 vagas, com os 12 efeitos. O que depende de sistema futuro fica declarado e passa a valer quando ele chega.
- Maturação de peça viva e entregas orbitais.
- **Regras do dia:** o motor recebe um pacote de modificadores, o mesmo para Vitrine, crises, desafios e setores.

**Pronto quando:**
- Com o pacote vazio, `test/oracle.test.ts` dá os números de hoje.
- 30 dias fora não estragam nada.

## Etapa 10B: habilidades

**Ler:** [habilidades.md](regras/metas/habilidades.md), [oficio.md](regras/bancada/oficio.md), [manual-vitrine.md](regras/metas/manual-vitrine.md).

**Entra:**
- O Quadro da oficina, com as árvores de Solda, Desmonte e Comércio, de uns 20 nós cada.
- Pontos ganhos no ofício, de um tipo só, que o jogador põe na árvore que quiser.
- Os efeitos entram pelas Regras do dia, da etapa 10. Por isso vem depois dela; e depois da 8 e da 9, que dão assunto a Comércio e a Desmonte.

**Pronto quando:**
- Nenhum nó faz o gesto sozinho, nem repete um efeito da Vitrine, de ferramenta ou do Manual.
- Com nenhum nó aberto, o oráculo dá os números de hoje.
- O jogador simulado com as árvores cheias não quebra a economia.

## Etapa 11: relíquias, encomendas maiores, e lote B

**Ler:** [megaprojetos.md](regras/metas/megaprojetos.md), [reliquias.md](regras/metas/reliquias.md), [reacoes-fusao.md](regras/motor/reacoes-fusao.md), dossiê 5B.

**Entra:**
- Encomendas de 4 e 5 módulos que pedem peça fundida de propósito, no formato da 7B. O gerador é desta etapa: na 7B os módulos vêm de uma tabela medida por `tools/encomendas.ts`.
- Relíquias em 4 a 6 fragmentos, com as três recuperações: desfazer a venda, o Corvo da Doca e separar de volta uma peça fundida. Osciloscópio.
- Gestos novos: desamassar e fazer adaptadores.
- Lote B: 7 objetos de magnetismo, gravidade e coisas vivas (S3 e S4), e 3 clientes novos.

**Fecha:** L8, trocando as receitas que não existem também em [crises.md](regras/metas/crises.md) e [prestigio-tempo.md](regras/metas/prestigio-tempo.md).

**Pronto quando:**
- Em 500 contratos, todos têm solução e nenhum sai com uma peça bruta só.
- Gerar um contrato não trava o celular.

## Etapa 12: oficina, com energia, ferramentas e prensa

**Ler:** [oficio.md](regras/bancada/oficio.md), [manual-vitrine.md](regras/metas/manual-vitrine.md), dossiê 5A.

**Entra:**
- Conta de luz e oxigênio: ligar a fundição pode apagar a loja.
- Ferramentas que se desgastam, consertadas com sucata, e as 8 melhorias já citadas nas regras.
- Prensa e fundição: a fornalha do pátio passa a funcionar. O que não presta vira cubo, e a pureza da liga define o preço.

**Fecha:** o resto da L11.

**Pronto quando:**
- Prensar nunca rende mais que montar com as mesmas peças.
- Toda dívida simulada tem saída.

## Etapa 13: crises, mercado, e lote C

**Ler:** [crises.md](regras/metas/crises.md), dossiês 5A e 5B.

**Entra:**
- As 10 crises, com presságio, três saídas e ressaca. Boletim de rádio no Escritório.
- Mercado que reage a guerra, embargo, acidente e modelo fora de linha.
- Lote C: 7 objetos de radiação, calor e silêncio (S5 e S6), e 3 clientes novos.

**Fecha:** L12, com metas tiradas de simulação.

**Pronto quando:** as três saídas de cada crise são possíveis, e ignorar nunca pune.

## Etapa 14: cartão, eventos e desafios

**Ler:** [cartao.md](regras/tecnico/cartao.md), [eventos-desafios.md](regras/social/eventos-desafios.md), [prng-relogio.md](regras/tecnico/prng-relogio.md).

**Entra:**
- Cartão de Sucata em imagem, link e código. O Viajante traz a peça importada ao balcão.
- Contêiner do Dia, Leilão do Dia, Desafio Semanal, desafio por link e card de resultado. Leilão às cegas também na partida.

**Fecha:** L9, L13, L14 e L16. A licença e o setor já vão no formato, e valem a partir da 16. As bibliotecas de QR são conferidas na hora: as da pesquisa podem ter mudado.

**Pronto quando:**
- O cartão sobrevive ao WhatsApp e ao Telegram em aparelho real.
- A mesma data dá o mesmo desafio nos três navegadores.
- Revender peça de amigo nunca dá lucro.

## Etapa 15: guincho, pátio vivo e funcionários

**Ler:** [tesouros-estoque.md](regras/bancada/tesouros-estoque.md) (pátio vivo), [ideias-futuras.md](ideias/ideias-futuras.md), dossiê 5A.

**Entra:**
- O pátio já existe desde a 7C. O rebocador passa a funcionar: guincho de planejar e puxar, com massa, distância e combustível.
- Pátio vivo, só na área de fora e nunca na prateleira: bateria perto de ímã descarrega, tanque no sol incha, pilha demais começa a orbitar.
- Funcionários e drones com manias, que andam pelo pátio, só no que o jogador já domina, e a IA de nave que se recusa a ser desligada.

**Fecha:** o resto da L10.

**Pronto quando:**
- Delegar rende menos por objeto que fazer à mão com cuidado.
- O pátio nunca estraga nada com o jogo fechado.

## Etapa 16: setores, história, final, e lote D

**Ler:** [prestigio-tempo.md](regras/metas/prestigio-tempo.md), [ideias-futuras.md](ideias/ideias-futuras.md), dossiês 5A e 5B.

**Entra:**
- Os 8 setores, cada um com o seu pátio, regra própria, mala de 3 a 6 peças e taxa de mudança. Os 34 objetos e os 20 clientes distribuídos entre eles. A Doca é por onde se muda.
- Nave dos sonhos: os outros 7 trechos, um por setor, e ela vai com o jogador. O primeiro é da 7B. Caixas-pretas: vender, devolver ou chantagear. A peça sem valor do começo que importa no fim.
- Três finais, conforme a reputação, e a oficina segue aberta.
- Lote D: 7 objetos de fumaça, contrabando e anomalias (S7 e S8), e 3 clientes novos.

**Pronto quando:** o simulador chega ao S8 pelos três caminhos, em 19 a 25 dias de jogo por setor, e o jogo continua depois do final.

## Etapa 17: fechamento

Equilíbrio geral, guia e lições, desempenho com pátio cheio, revisão do inglês, alguém que nunca jogou e aparelhos reais. Depois disso, só polimento.

---

## Onde o código muda

| Etapa | Mudança |
|---|---|
| 7 | `bring` em `salvage.ts` deixa de ser grátis; `Side` em `pointerController.ts` ganha o balcão; `keep` em `worldState.ts` guarda na peça a entrada de `price()`, sem mudar o que ela vale como ingrediente; `SAVE_VERSION` vai a 4 |
| 7C | `AppShell.tsx` guarda onde o jogador está, e `Side` deixa de ser estado de `Bench.tsx`; o sino sai de `Counter.tsx`; nascem `content/yard.ts`, `sim/walk.ts` e `ui/world/`; sai tudo de `orientation: portrait` |
| 7D | `Owned` ganha o lugar (mochila ou prateleira) e a peça, o Nível tecnológico; `price()` ganha um oitavo fator; `FuncaoEmergente` ganha a Bomba, com núcleo em `nomes.md` e `idiomas.md`; `SAVE_VERSION` vai a 6 |
| 8 | o tesouro sai de `objects.ts` e passa a ser de cada objeto comprado, em `Salvage` |
| 9 | `ClientId` cresce, e as listas de compradores mostram só os 5 melhores; `OBJECT_IDS`, `FIXADOR_IDS` e `partsOf` em `schema.ts` deixam de supor 4 peças exclusivas por objeto; saem `PIRATE`, `OPPOSITE` e o teto 6 |
| 10 | `exp` e potência quebrada ganham versão própria em `engine/math.ts` |
| 10B | os nós entram pelo mesmo pacote de modificadores da 10 |
| 11 | `tools/arrangements.ts` sobe para `engine/sim/`, porque o motor não pode importar de `tools/` |
