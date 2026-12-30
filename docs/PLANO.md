# Scrapyard 0G: plano base do protótipo

Seis etapas até o primeiro protótipo jogável: a bancada completa, com os 6 objetos e as 24 peças, no **computador e no celular**.

Este é o plano geral. Cada etapa ganha um plano próprio em `docs/etapas/etapaN/plano.md` antes de começar, com arquivos, testes e passos. As regras do jogo não se repetem aqui: cada etapa diz o que ler em `docs/regras/`.

| # | Etapa | Depende de | No fim dá para |
|---|---|---|---|
| 1 | Fechar o que falta (**feita em 27/12/2026**) | — | calcular qualquer montagem no papel |
| 2 | Base do projeto (**feita em 27/12/2026**) | — | abrir o jogo vazio pelo link, no computador e no celular |
| 3 | Motor, sem tela (**feita em 28/12/2026**) | 1, 2 | montar por texto no terminal e receber nome, reações e preço |
| 4 | Bancada (**feita em 30/12/2026**) | 3 | montar, soldar e ligar com mouse ou dedo |
| 5 | Desmonte e arte (**feita em 30/12/2026**) | 4 | tirar as 24 peças dos 6 objetos à mão, com o desenho definitivo |
| 6 | Som e acabamento (**código pronto em 30/12/2026**) | 5 | mostrar para alguém jogar sem explicação |

As etapas 1 e 2 não dependem uma da outra e podem andar juntas.

**Parada para decidir, no fim da etapa 4:** montar e ligar é divertido? Se não for, conserta-se ali, antes de investir em desmonte e arte. (Em 29/12/2026 Victor juntou o fim da etapa 4 à 5, e a decisão ficou para o fim dela. Em 30/12/2026 ele jogou no computador e no Android, achou legal e decidiu seguir.)

## Vale para todas as etapas

- **Computador e celular são iguais em importância.** Nada fica pronto funcionando só em um deles.
- **Pilha igual à do Politia:** TypeScript, Vite, React no HUD, `vite-plugin-pwa`, Vitest, Node 24. A bancada é Canvas 2D. Biblioteca nova só com motivo escrito no plano da etapa.
- **Sem Web Worker no motor.** O cálculo leva menos de 1 ms, então a complicação não se paga.
- `engine/` é pura: sem DOM, sem `Date.now()`, sem `Math.random()`, sem `tanh`/`pow`/`exp`.
- Todo texto sai de `i18n/`, em português e inglês, desde a primeira tela.
- Bancos, caches e chaves começam com `scrapyard-0g`. O Politia está na mesma origem (`vicsantus.github.io`) e usa o banco `politia`.
- Nomes de arquivo como em [arquitetura.md](regras/tecnico/arquitetura.md); tipos como em [dados.md](regras/motor/dados.md).
- Cada push roda testes e build; a `main` publica no GitHub Pages.

## Computador e celular

| | Computador | Celular |
|---|---|---|
| Abrir | navegador, ou instalado como aplicativo (Chrome, Edge) | navegador, ou na Tela de Início |
| Tela | bancada, balcão, prateleira e ferramentas à vista ao mesmo tempo | bancada em foco; prateleira em gaveta; retrato e paisagem |
| Pegar e mover | clicar e arrastar | tocar e arrastar, com a peça acima do dedo |
| Girar 90° | botão direito, `R` ou roda do mouse | botão ao alcance do outro polegar |
| Ferramenta | clicar, ou teclas `1` a `9` | arrastar da barra ou tocar para equipar |
| Ver origem | pairar 0.35 s | segurar 0.35 s |
| Precisão | cursor vira a ponta da ferramenta | ponta deslocada e lupa flutuante |
| Tamanhos | janela de 1000×700 até 4K e ultrawide, redimensionável | 360 px de largura para cima |

Teclas que o plano acrescenta: `Espaço` liga a criação, `Esc` solta a peça, volta à mão ou fecha a janela, `P` abre a prateleira, `M` troca o modo da barra (desmontar ou montar). `1` a `5` são de inspeção; `6` a `9`, do modo.

---

## Etapa 1: fechar o que falta

**Feita em 27/12/2026.** Os valores estão em `docs/regras/`, com o resumo em [divergencias.md](regras/divergencias.md) ("Fechado na etapa 1"). Plano aprovado: [plano.md](etapas/etapa1/plano.md).

`node docs/etapas/etapa1/conferir.mjs` prova os números e serve de gabarito para o motor. Mudou um valor da regra: mude também ali e rode de novo. As 24 peças ele lê direto do catálogo.

**Ficaram para depois**, sem travar o protótipo: L2 (parte), L8, L9 e L10 (parte), L11 a L16, P1, P2, P4, P5 e P7.

---

## Etapa 2: base do projeto

Um jogo vazio, mas publicado, instalável, em dois idiomas e com save confiável.

**Feita em 27/12/2026.** Plano aprovado: [plano.md](etapas/etapa2/plano.md). O que mudou em relação ao texto abaixo: várias partidas com tela Carregar, um bloco de teste na bancada, e teste no lugar do ESLint.

**Falta conferir em aparelho real:**
- Android: instalar, modo avião, em pé e deitado, e ler a escala em Opções.
- iPhone: aba, Tela de Início, áreas seguras e a limpeza de 7 dias. O WebKit do Playwright não prova isso. Sem aparelho por enquanto; a etapa 6 exige.

**Ler:** [arquitetura.md](regras/tecnico/arquitetura.md), [save.md](regras/tecnico/save.md), [idiomas.md](regras/tecnico/idiomas.md), [prng-relogio.md](regras/tecnico/prng-relogio.md), [mobile.md](regras/tecnico/mobile.md).

**Entra:**
- Projeto Vite, testes e publicação. Aproveitar do Politia: `tsconfig.json`, `.github/workflows/ci.yml` (sem as simulações) e o padrão de `src/ui/lang/`.
- Victor liga o GitHub Pages no repositório (Settings → Pages → origem: GitHub Actions).
- PWA com `registerType: 'prompt'`. O Politia usa `autoUpdate`, que aqui poderia trocar a versão no meio de uma solda.
- `engine/rng/`: `cyrb128` e `sfc32`, com os vetores de teste.
- `persistence/`: gravação A/B, CRC32, migração, exportar e importar backup, pedido de persistência. Aproveitar a ideia de `test/fakeIdb.ts` do Politia.
- `i18n/`: `pt-BR` e `en`, com o tipo cobrando chave que faltar.
- Tela: escala inteira por orientação, redimensionamento, áreas seguras; menu com Novo jogo, Continuar, Opções e Backup.
- Entrada única para mouse, toque e teclado.

**Pronto quando:**
- `https://vicsantus.github.io/Scrapyard-0G/` abre no computador e no celular, inclusive sem internet depois da primeira visita.
- Os vetores do PRNG passam em Node, Chrome, Firefox e Safari.
- Trocar o idioma muda todos os textos, sem perder a partida.
- O save sobrevive a recarregar, a uma cópia A corrompida de propósito e a exportar e importar em outro aparelho.
- Um quadriculado de 32×32 fica nítido em 720p, 1080p, 1440p, 4K, janela redimensionada, iPhone e Android, em pé e deitado.

---

## Etapa 3: motor, sem tela

As regras do jogo inteiras, testadas em Node.

**Feita em 28/12/2026.** Plano aprovado: [plano.md](etapas/etapa3/plano.md). O que mudou nas regras está em [divergencias.md](regras/divergencias.md) ("Fechado na etapa 3"). Ficou de fora: o limite de profundidade por setor e o efeito dos defeitos nos atributos (etapas 4 e 5).

**Ler:** toda a pasta [motor/](regras/motor/) e o [catálogo](regras/conteudo/catalogo-pecas.md).

**Entra:**
- As 24 peças como dados, com ids fixos.
- Propagação, solver e instabilidade; 26 reações com histerese. Partir de [conferir.mjs](etapas/etapa1/conferir.mjs).
- Fusão de erro e criação virando peça, com linhagem.
- Função detectada, preço e laudo com cada parcela.
- Nome como receita, escrito em português e inglês.
- `npm run ligar`: monta por texto no terminal e imprime o laudo. É a ferramenta de ajuste, como o `npm run sim` do Politia.

**Pronto quando:**
- Os 10 exemplos de [avaliacao-exemplos.md](regras/motor/avaliacao-exemplos.md) dão o preço publicado, com tolerância de 1 crédito.
- Os dois casos do solver terminam nos ticks 8 e 7.
- Três peças de 80 por camada dão 98.20, 99.59 e 99.63.
- Cada reação tem um teste em que dispara e um em que não dispara.
- Os 15 nomes saem iguais em português e em inglês, todos com até 46 caracteres.
- A mesma montagem, com as peças em outra ordem na lista, dá resultado idêntico.
- As 3 montagens do catálogo dão o resultado da coluna "No motor".
- O motor e `conferir.mjs` dão o mesmo resultado em todos os arranjos das 3 montagens.

---

## Etapa 4: bancada

O coração do jogo, com arte provisória: formas simples, uma cor por escola.

**Ler:** [oficio.md](regras/bancada/oficio.md), [tesouros-estoque.md](regras/bancada/tesouros-estoque.md) (memória do estoque), [pixel-art.md](regras/bancada/pixel-art.md) (grade e encaixe), [mobile.md](regras/tecnico/mobile.md).

**Entra:**
- Prateleira livre com as 24 peças já soltas, etiqueta de origem e pino de trava.
- Pegar, mover, girar 90°, encaixar em socket e desencaixar.
- Solda por ritmo, que decide entre solda limpa e torta. Fita e arame como gambiarra.
- Cabos e cordões de solda entre sockets desalinhados.
- Alavanca de ligar: os ticks aparecem ao vivo, e a criação estabiliza, pulsa ou funde.
- Laudo com nome, função, reações e preço. A criação ou a peça fundida volta à prateleira e pode virar peça de outra.
- Os três arranjos de tela: computador, celular em pé e celular deitado. Deitado no navegador, a escala é 3× e o bloco mede cerca de 6 mm: a área de toque precisa ser maior que o desenho ([mobile.md](regras/tecnico/mobile.md)).
- Tirar o bloco de teste da etapa 2, com a primeira migração de save.

**Feita em 30/12/2026.** Planos aprovados: [etapa 4](etapas/etapa4/plano.md) e, para a alavanca, o laudo e a fusão, [etapa 5](etapas/etapa5/plano.md).

**Pronto quando:**
- As 3 montagens do catálogo podem ser feitas do começo ao fim só com mouse e teclado, e só com o dedo.
- Uma solda ruim de propósito baixa o preço e aparece na peça.
- Uma criação que funde vira peça usável em outra criação.
- Fechar e reabrir no meio de uma montagem traz a bancada como estava.
- **Victor jogou no computador e no celular e decidiu se continua.**

---

## Etapa 5: desmonte e arte

De onde as peças vêm. A prateleira passa a começar vazia.

**Feita em 30/12/2026.** Plano aprovado: [plano.md](etapas/etapa5/plano.md). Mudou em relação ao texto abaixo: a arte da etapa 6 entrou aqui, menos o som; a bancada tem dois lados, Desmontar e Montar. O que incomodou Victor ao jogar é consertado na etapa 6.

**Ler:** [desmonte.md](regras/bancada/desmonte.md), [oficio.md](regras/bancada/oficio.md), [escolas.md](regras/conteudo/escolas.md), [catálogo](regras/conteudo/catalogo-pecas.md), [tesouros-estoque.md](regras/bancada/tesouros-estoque.md), [sinais-atributos.md](regras/bancada/sinais-atributos.md).

**Entra:**
- As 8 micro-interações, na ordem: parafusos, fios, corte, válvula, núcleo, peça viva, polimento. A solda já vem da etapa 4.
- As 5 ferramentas de inspeção, com o valor exato.
- Os 6 objetos, começando pela Pistola "Faísca-7" e terminando no Cofre "Arca-IV".
- Cicatriz permanente para cada erro, com efeito no preço.
- Um tesouro ou pegadinha por objeto, com a regra 2+1.

**Pronto quando:**
- Os 6 objetos se desmontam por inteiro com mouse e com toque, e rendem as 24 peças.
- Errar cada interação deixa a marca prevista, e a marca continua depois de salvar e reabrir.
- Todo tesouro pode ser descoberto antes de abrir o objeto, só com pistas e ferramenta.
- Toda interação tem alternativa acessível: segurar em vez de esfregar, tocar em vez de arrastar.

---

## Etapa 6: som e acabamento

Põe o som, ensina quem nunca jogou e testa em aparelho real. A arte passou para a etapa 5.

**Código pronto em 30/12/2026.** Plano aprovado: [plano.md](etapas/etapa6/plano.md). Mudou em relação ao texto abaixo: começa pelo que incomodou Victor ao jogar; os primeiros minutos viram um guia passo a passo; iPhone, Safari e Edge reais ficam como pendência, porque não há aparelho.

**Falta conferir:**
- Android: quadros por segundo em Opções, com o backup [doze-pecas.json](etapas/etapa6/doze-pecas.json) ligado; som, vibração e tela acesa; e a lista de armadilhas.
- Alguém que nunca viu o jogo.
- Quando houver aparelho: iPhone (aba e instalado), Safari e Edge.

**Ler:** [pixel-art.md](regras/bancada/pixel-art.md), [sinais-atributos.md](regras/bancada/sinais-atributos.md), [mobile.md](regras/tecnico/mobile.md). Referência visual: [5 escolas](pesquisa/figuras/doc2-cinco-escolas.png) e [6 camadas](pesquisa/figuras/doc2-seis-camadas-da-peca.png).

**Entra:**
- Som procedural, com os sinais sonoros dos 12 atributos em 3 faixas.
- Acessibilidade: volumes, vibração e alto contraste nos fios. Menos tremor e segurar em vez de esfregar já entraram na 5.
- Primeiros minutos: a pessoa entende o que fazer sem texto longo.

**Pronto quando:**
- Dá para dizer a faixa de cada atributo só olhando, e só ouvindo quando ele tem som.
- 60 quadros por segundo com 12 peças ligadas em um Android intermediário e em um notebook simples.
- Testado em Chrome, Firefox, Safari e Edge no computador; iPhone (aba e instalado) e Android.
- Lista de [armadilhas do celular](regras/tecnico/mobile.md) conferida item a item em aparelho real.
- Alguém que nunca viu o jogo monta, liga e entende o laudo sem ajuda.

---

## O que mais pode dar errado

Cada linha vira teste na etapa indicada.

1. **Fechar a aba no meio de uma solda ou de uma fusão** (4): ao voltar, a peça não some nem duplica.
2. **Redimensionar a janela ou girar o celular com uma peça na mão** (4): a peça continua presa ao cursor e nada sai da tela.
3. **Dois dedos, ou mouse e toque no mesmo notebook** (2 e 4): o segundo contato não solta nem rouba a peça.
4. **Montagem enorme ou criação dentro de criação** (3): 30 peças e profundidade 10 calculam sem travar e sem passar de 100.
5. **Jogar em duas abas ao mesmo tempo** (2): a segunda avisa e não sobrescreve o save da primeira.

## Depois do protótipo

Mais objetos para desmontar: Victor quer uns 30, que podem repetir peças (30/12/2026). Sem lugar na ordem ainda.

O resto, sem plano e nesta ordem provável: balcão, clientes e "Fechar oficina" → crises, megaprojetos, relíquias, Manual e Vitrine → eventos diários, cartão e desafios → prestígio → [ideias futuras](ideias/ideias-futuras.md).
