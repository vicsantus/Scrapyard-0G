# Scrapyard 0G: visão do jogo

Simulador 2D em pixel art de ferro-velho espacial, **visto de cima**. Você é um sucateiro que anda por um pátio de sucata e pela oficina: cata e compra lixo, desmonta à mão, junta pedaços de coisas diferentes, liga para ver o que virou, vende e conserta a nave dos sonhos.

**O que já está em código** vai até a etapa 7C: o pátio, o personagem e as estações, com a bancada, o Balcão e o Escritório ([ferro-velho.md](mundo/ferro-velho.md)).

**Fantasia:** dominar um ofício manual no espaço. Reconhecer peça boa pelo som, peso e aparência, achar tesouro em lixo e fazer engenhocas únicas com sobras improváveis.
**Estética:** "used future", sujo, industrial e esquisito. Calma, solidão e curiosidade: qualquer lixo pode esconder um tesouro.
**O desafio:** a instabilidade da sucata, e nunca um inimigo. Não há combate, morte nem falência.
**Plataforma:** computador e celular, com a mesma importância; no celular, só deitado. PWA offline no GitHub Pages, sem servidor.

## Pilares

1. **Trabalho com as mãos.** A bancada é o coração; o pátio em volta é o lugar, e dá sentido a ela.
2. **Você vê antes de medir.** A peça mostra o que é; a ferramenta só confirma o número.
3. **O erro fica na peça.** Solda torta e gambiarra ficam visíveis e mexem no preço. Montagem que falha não some: funde em uma peça nova.
4. **Nada se perde, tudo tem memória.** Toda sobra lembra de onde veio. Toda invenção pode virar peça de outra.
5. **Longevidade sem servidor.** Metas de vários dias, descoberta e troca por link e imagem.

## Ciclo do dia

Andar pelo pátio e catar sucata → Balcão e leilões → desmonte → prateleira e mochila → montagem livre → ligar e descobrir → avaliar e vender (ou expor na vitrine) → **Fechar oficina**.

## Ciclo de semanas e meses

[Megaprojetos](metas/megaprojetos.md) · [Crises de Setor](metas/crises.md) · [Relíquias](metas/reliquias.md) · [Manual e Vitrine](metas/manual-vitrine.md) · [Habilidades](metas/habilidades.md) · [Prestígio](metas/prestigio-tempo.md) · [Eventos e cartões](social/eventos-desafios.md)

## Decisões de Victor

A mais nova vale. A que foi trocada depois traz a data da troca.

| Data | Decisão |
|---|---|
| 26/12/2026 | Simulador, com trabalho manual como centro e **todas** as outras ideias em volta |
| 26/12/2026 | Pixel art 2D; sobras montam coisas novas, no espírito do Quimera de Bolso |
| 26/12/2026 | Encaixe à mão, com 12 atributos em valores numéricos |
| 26/12/2026 | Montagem que falha vira outra coisa, nunca some |
| 26/12/2026 | Clientes às vezes vendem algo valioso sem saber |
| 27/12/2026 | Sem servidor: GitHub Pages, navegador e celular |
| 27/12/2026 | Nome oficial: **Scrapyard 0G** |
| 27/12/2026 | Primeiro protótipo com os **6 objetos e 24 peças** |
| 27/12/2026 | O dia acaba no botão **"Fechar oficina"**; 1 dia = 1 turno |
| 27/12/2026 | **Jogável no computador também**, como o Politia |
| 27/12/2026 | **Retrato e paisagem** no celular (trocada em 01/01/2027: só deitado) |
| 27/12/2026 | Cartão de Sucata leva o **resumo da peça**, sem re-simular a montagem |
| 27/12/2026 | **Vários idiomas** desde a base; português primeiro, inglês já incluído |
| 27/12/2026 | Conflito entre dossiês: vale o especialista ([divergencias.md](divergencias.md)) |
| 27/12/2026 | Etapa 1 fechada: valores do motor, das 24 peças e dos defeitos aprovados |
| 27/12/2026 | Reação nova **R26, Fumaça em Órbita** |
| 27/12/2026 | Bancada de **8×6 blocos** em todo aparelho; em pé, faixa da prateleira mais gaveta (a gaveta saiu em 28/12) |
| 27/12/2026 | Barra de 4 ferramentas: chave e polidor fixos, e um botão troca as outras duas |
| 27/12/2026 | Peça fundida deixa instável a montagem que a usar |
| 27/12/2026 | **Várias partidas**, cada uma com o nome da oficina; um save por partida, sem voltar a um ponto anterior |
| 27/12/2026 | **Backup de uma partida por vez**, em arquivo ou código |
| 27/12/2026 | Instalado no Android, o jogo ocupa a **tela inteira** |
| 27/12/2026 | Trocar de idioma **recarrega** a página |
| 27/12/2026 | Testes em navegador com **Playwright** a cada push |
| 28/12/2026 | Prateleira **sempre à vista**, 6 colunas em todo aparelho, sem gaveta (troca a faixa mais gaveta de 27/12; trocada em 01/01/2027: à vista fica a mochila) |
| 28/12/2026 | Peça soldada se separa com **Arrancar**, que deixa marca dos dois lados |
| 28/12/2026 | Criação estável mostra o laudo, e o jogador escolhe guardar ou desligar. Fusão não tem volta |
| 28/12/2026 | Cordão de solda até 2 blocos, arame até 4 |
| 29/12/2026 | A bancada tem **dois lados**, Desmontar e Montar |
| 29/12/2026 | Objetos em ordem, da Pistola ao Cofre; o liberado volta sem limite. A prateleira começa vazia |
| 29/12/2026 | Tesouro: marca na peça e valor-base × 1.5. Réplica vale metade |
| 29/12/2026 | O jogador escolhe entre 3 ponteiras |
| 29/12/2026 | Uma opção, "Segurar em vez de arrastar", cobre todos os gestos |
| 29/12/2026 | A arte entra na etapa 5, vista reta de cima. Som continua na 6 |
| 29/12/2026 | A arte é desenhada com a skill [pixels-for-ai](https://github.com/vicsantus/pixels-for-ai), sem assinar o PixelLab. As 4 peças da Pistola, do teste grátis, ficam |
| 29/12/2026 | Criação guardada aparece feita das peças dela, em miniatura |
| 30/12/2026 | Montar e ligar é divertido: o projeto segue. Mais objetos (uns 30) ficam para depois do protótipo |
| 30/12/2026 | Só a peça em foco soa. Música gerada por código, calma, com volume próprio |
| 30/12/2026 | **Guia passo a passo**, que trava o resto e desfaz o erro; depois, uma lição na primeira vez de cada gesto |
| 30/12/2026 | No celular, o corte amplia a linha antes. Só o Cortador |
| 30/12/2026 | A vibração começa desligada, e o som, ligado |
| 30/12/2026 | A etapa 6 fecha com iPhone, Safari e Edge reais pendentes |
| 30/12/2026 | O resto do jogo entra num **plano final**, etapas 7 a 17, com todas as ideias futuras. Depois, só polimento |
| 30/12/2026 | Objeto para desmontar **só comprando**, de clientes e lotes (trocada em 01/01/2027: também na área de sucata). Sem dinheiro, chega um lote grátis do programa de reciclagem do governo |
| 30/12/2026 | **Barganha:** propor o valor e ler a cara do cliente, em até 3 rodadas |
| 30/12/2026 | **Paciência** do cliente cai por ação (ferramenta ou oferta), nunca por relógio |
| 30/12/2026 | Conta sem dinheiro **vira dívida**: a luz é cortada e parte de cada venda paga. Não há falência |
| 30/12/2026 | O jogo tem **final**, que muda com a reputação (honesto, contrabandista ou colecionador), e a oficina continua aberta |
| 30/12/2026 | **Funcionários** só fazem o que o jogador já domina, em objetos comuns, e a mania deixa marca. Esteiras ficam de fora |
| 30/12/2026 | **Guincho** visto de cima: planejar a força e o combustível, puxar e frear |
| 30/12/2026 | Objetos novos em 4 lotes de 6, pelo caminho, até 30 (trocada em 01/01/2027: 4 lotes de 7, até 34) |
| 30/12/2026 | O **tesouro varia** a cada objeto, e nem sempre há. As pistas mostram sempre a verdade |
| 30/12/2026 | **8 clientes**, e encerra: a meta de 12 cai (trocada em 01/01/2027: 20) |
| 30/12/2026 | Naves funcionais entram como **encomenda**, na bancada de sempre |
| 30/12/2026 | O **Balcão** é o terceiro lado da bancada. Manual, rádio e contratos ficam numa tela nova, o **Escritório** |
| 30/12/2026 | Cada comprador leva **uma coisa por visita**, e o dia vem na ordem compra, vende, compra. O **sino** chama cada cliente |
| 30/12/2026 | Os clientes só trazem objeto **já liberado**: terminar um libera o próximo |
| 30/12/2026 | Peça solta segue a regra de **peça ociosa** do laudo: a que não faz nada sozinha vale metade |
| 30/12/2026 | Cada cliente é o melhor comprador em 5% a 35% das criações |
| 30/12/2026 | **Metas antes de tudo:** encomendas de vários dias e o primeiro trecho da nave dos sonhos passam para a etapa 7B, logo depois do Balcão. Sem elas, o ciclo de comprar, desmontar, montar e vender perde a graça |
| 30/12/2026 | Pesquisa que faltava (mundo real e objetos novos): Victor roda no Gemini, com [dois prompts](../ideias/prompt-dossie-5.md) |
| 31/12/2026 | O **Escritório** é o quarto botão da barra, no lugar da bancada e com a prateleira à vista (trocada em 01/01/2027: vira estação) |
| 31/12/2026 | Encomendas com **tema escrito e módulos sorteados** de uma tabela provada no motor |
| 31/12/2026 | O primeiro trecho da nave são **3 reparos**, cada um com uma encomenda e 1500 créditos (trocado em 01/01/2027: lista de peças). Pronta, traz um comprador a mais por dia |
| 31/12/2026 | A encomenda paga **1.2×** o que os melhores compradores pagariam. O cuidadoso termina o primeiro trecho em 15 a 20 dias de jogo (trocado em 01/01/2027: 19 a 25), sem ter no dia 20 mais dinheiro do que tinha antes de ela existir |
| 31/12/2026 | A **ordem dos fios** fica sempre à vista com a Pinça na mão. Cortar errado continua danificando |
| 31/12/2026 | A **Lupa** mostra o preço de referência e o que cada cliente conhecido pagaria, fora do Balcão |
| 31/12/2026 | Tocar de novo numa peça marcada a **desmarca** |
| 01/01/2027 | O jogo é um **ferro-velho visto de cima**, com um **astronauta que anda** (trocado no mesmo dia: um personagem sem traje). Câmera inclinada, tipo Stardew; a bancada continua reta |
| 01/01/2027 | O pátio vem **antes da etapa 8**, na 7C; sucata e mochila, na 7D |
| 01/01/2027 | Entre estações, **só andando**: os quatro botões e a tecla `M` saem |
| 01/01/2027 | Celular **só deitado**, no jogo todo. Em pé aparece "Gire o aparelho" |
| 01/01/2027 | Mundo em blocos de **32×32**, personagem de 32×48, oficina de 14×7 inteira na tela |
| 01/01/2027 | O Dia 1 começa **no pátio, perto da porta**, com seta até o Desmontador |
| 01/01/2027 | **Área de sucata:** peças soltas todo dia e, às vezes, um objeto inteiro. Sempre estragado (riscado, fundido ou **esgotado**) e de tecnologia baixa |
| 01/01/2027 | **Mochila de 36 espaços**, que leva a peça de uma estação a outra. A prateleira continua infinita e vira estação |
| 01/01/2027 | **Nível tecnológico** é o 13º atributo: só no preço e na identidade, sem reagir |
| 01/01/2027 | **Bomba** é um tipo de criação: Energia ≥ 75 com instabilidade ≥ 40, seja qual for a função. Nada explode na oficina |
| 01/01/2027 | **Habilidades:** árvores de Solda, Desmonte e Comércio, uns 20 nós cada. O ofício dá pontos de um tipo só, e o jogador escolhe onde pôr. Depois da etapa 10 |
| 01/01/2027 | A nave dos sonhos fica **no pátio, grande**; o conserto continua pago no Escritório |
| 01/01/2027 | Mais de 30 objetos (34), mais de 100 peças e **20 clientes** |
| 01/01/2027 | Toda a arte nova **por código**, com a skill dele |
| 01/01/2027 | A tecnologia fica: TypeScript, React e Canvas 2D. Nada de Unity, Godot ou Unreal |
| 01/01/2027 | O lugar é um **planeta de ferro-velho**, onde se respira: ninguém usa traje de astronauta. Quem anda é um **personagem** comum |
| 01/01/2027 | A terra do pátio segue a cor da imagem de referência: marrom claro que escurece para roxo nas bordas |
| 01/01/2027 | A **nave inteira** leva de **15 a 20 dias reais**, os 8 trechos somados, para quem fecha a oficina umas 10 vezes por dia. Cada trecho, um por setor: 19 a 25 dias de jogo |
| 01/01/2027 | A nave anda **só por turnos**, sem espera em tempo real: quem se empenha mais termina antes, e isso é o prêmio |
| 01/01/2027 | Cada reparo pede uma **lista de peças específicas** e mais dinheiro, pago item a item. O custo dos trechos 2 a 8 sai na etapa 16 |
| 01/01/2027 | Na Prateleira, o **toque passa** a peça entre ela e a mochila; **segurar** abre a etiqueta, com o pino |
| 01/01/2027 | O **lote grátis** do governo continua |
| 01/01/2027 | Os 4 desenhos da nave, no Escritório, estão aprovados. O personagem é o de óculos |

## Primeiro protótipo (só a bancada)

Plano em 6 etapas: [PLANO.md](../PLANO.md).

Prova que é gostoso encaixar e descobrir. Entra:

- os 6 objetos e 24 peças do [catálogo](conteudo/catalogo-pecas.md);
- prateleira com memória de origem;
- arrastar, girar, encaixar e soldar à mão;
- ligar: propagação, reações, fusão, nome e laudo;
- textos já por chave, em português e inglês.

Fica fora: clientes, pátio, crises, social e história.

## Fases futuras

Entram no [plano final](../PLANO-FINAL.md), cada uma na etapa em que encaixa. Ainda não têm regra nem número: ganham no plano da etapa. Texto completo em [ideias-futuras.md](../ideias/ideias-futuras.md).

- **Buscar** (15): guincho com combustível e massa. O pátio visto de cima já vem na 7C.
- **Preparar** (9): descontaminação; bancada de testes elétrica.
- **Transformar** (12): prensa e fundição, com pureza da liga.
- **Manter** (12): energia e oxigênio limitados; ferramentas que se desgastam.
- **Negócio:** papelada verdadeira ou falsa e fiscalização surpresa (8); mercado que reage a guerras (13); leilão às cegas (14); funcionários com manias (15).
- **História** (16): nave dos sonhos restaurada ao longo do jogo; caixas-pretas; IA de nave que vira funcionária (15).

---
Origem: [GDD v0.1](../ideias/gdd-v0.1.md) · [conversa com o Claude](../ideias/conversa-claude.md) · [conversa com o Gemini](../ideias/conversa-gemini.md)
