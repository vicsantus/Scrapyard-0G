# Scrapyard 0G

Simulador 2D em pixel art de um planeta de ferro-velho, visto de cima: andar pelo pátio, catar e desmontar sucata, montar engenhocas, ligar e vender. PWA sem servidor, para computador e celular. O protótipo são as etapas 1 a 6, em `docs/PLANO.md`: as 5 primeiras estão feitas, e a 6 tem o código pronto; falta conferir em aparelho real e com alguém que nunca jogou. O resto do jogo são as etapas 7 a 17, em `docs/PLANO-FINAL.md`; leia lá só a etapa atual. As 7, 7B, 7C e 7D têm o código pronto (planos em `docs/etapas/etapa7/`): falta Victor jogar e dizer se andar e carregar peça é gostoso. **A próxima é a 8.**

**O código está na 7D.** São 13 atributos, 12 no motor e o Nível tecnológico à parte; um pátio com o personagem que anda; 5 estações que abrem tela (Desmontador, Bancada, Balcão, Escritório, Prateleira); mochila de 36 espaços, que é tudo o que as estações veem; celular só deitado. O que é de etapa futura está marcado nas regras como "previsto para" ou PROPOSTA.

## Código

- `npm run dev` abre o jogo. `npm test` roda o Vitest. `npm run e2e` faz o build e testa no Chrome instalado; no CI, também em Firefox e WebKit.
- `npm run ligar -- 11 14 18` monta por texto e imprime o laudo; `--sortear 3` mede o equilíbrio. O uso está no topo de `tools/ligar.ts`.
- `npm run economia` joga dezenas de partidas com 6 jogadores de mentira e as ações de verdade, e diz se o dinheiro e a nave continuam no ritmo. Leva um minuto. Mudou cliente, preço, peça, encomenda ou sucata: rode.
- O motor entra por `powerOn` em `src/engine/sim/workbench.ts`. `test/oracle.test.ts` compara com `docs/etapas/etapa1/conferir.mjs`: mudou número, mude nos dois.
- `src/` segue os módulos de `tecnico/arquitetura.md`. `test/purity.test.ts` reprova `engine/` impura e import proibido.
- Mudou o formato do save: suba `SAVE_VERSION` e escreva o passo em `src/persistence/migrations/registry.ts`.
- Pátio: mapa, estações e lugares da sucata em `src/engine/content/yard.ts`, andar em `src/engine/sim/walk.ts`, tela em `src/ui/world/` (`Yard.tsx`, desenho em `yardRenderer.ts`, onde fica cada coisa em `scenery.ts`). Quem sabe em que estação o jogador está é `AppShell.tsx`. A bancada (`Bench.tsx`) nunca sai da tela: no pátio fica escondida, sem desenhar.
- Mochila, prateleira e sucata: `Owned.place`, e `receive`, `move`, `store` e `stow` em `worldState.ts`; o que cai no chão em `content/scrap.ts` e `sim/scrap.ts`.
- Nível tecnológico e Bomba: `techOf` e `isBomb` em `src/engine/sim/appraisal.ts`. Mudou o nível de uma peça: mude também na tabela do catálogo, que o oráculo lê.
- Estação Bancada: ações da partida em `src/engine/sim/worldState.ts`, números da solda no topo de `weld.ts`, gestos em `src/ui/input/hands.ts`.
- Estação Desmontador: os 6 objetos em `src/engine/content/objects.ts`, ações em `src/engine/sim/salvage.ts`, números dos gestos no topo de `work.ts`, gestos em `src/ui/input/strip.ts`.
- Estação Balcão: números e clientes em `src/engine/content/clients.ts`, visitas e barganha em `src/engine/sim/counter.ts`, fim do dia em `day.ts`, tela em `src/ui/hud/Counter.tsx`, falas em `clients`, nos dois arquivos de `src/i18n/`. O objeto do cliente é um `Salvage`: `withOffer` o põe no lugar do da bancada.
- Estação Escritório: módulos, temas, prêmio e a lista da nave (`REPAIRS`) em `src/engine/content/orders.ts`, regras em `src/engine/sim/orders.ts`, tela em `src/ui/hud/Office.tsx`, nomes em `themes`, em `src/i18n/`. Mudou peça, reação ou preço: rode `node tools/encomendas.ts`, cole a tabela e rode a economia; `--nave` diz quantas montagens cumprem a criação da lista.
- Arte: desenhada por código em `arte/fontes/`, como em `arte/prompts.md`; PNG em `src/ui/canvas/art/`, só com as 38 cores de `palette.ts`; `node tools/paleta.ts --conferir` diz o que está errado. Os 32 retratos dos clientes saem de `retratos.py`, e a nave, de `nave.py`. O pátio sai de `mundo.py`, `patio.py`, `gente.py` e `forno.mjs`, e `node tools/paleta.ts --mundo` grava tudo. A cara de cada peça (cicatrizes, tomadas, criação guardada) em `looks.ts`; sinais dos atributos em `effects.ts`, fogo e fumaça em `fluid.ts`.
- Corte no celular: toque na costura amplia a tela. A conta em `src/ui/canvas/zoom.ts`, o gesto em `strip.ts` (`cutNear`).
- Som: receitas em `src/ui/audio/voices.ts`, sem arquivo de áudio; quem toca em `synthEngine.ts`, música em `music.ts`. O que tocar sai de `cues.ts` (a partida antes e depois) e `ear.ts` (o gesto na cena): os gestos não sabem que existe som. A resposta do cliente é `replyCues`. `npm run dev` e `/Scrapyard-0G/sons.html` tocam tudo; a página não vai para o site.
- Guia e lições: passos, onde cada um acontece e o que aceita em `src/ui/hud/guide.ts`. Toda mudança da partida passa por `attempt`, que é onde o guia recusa o erro.
- Preferências do aparelho em `prefs.ts` (volumes, vibração, contraste), `steady.ts` (Segurar) e `guide.ts`; nenhuma vai no save.
- Depois de cada implementação, repita os passos de `.github/workflows/ci.yml` numa cópia limpa e em inglês: o que passa aqui já quebrou no GitHub.

## Como ler (economize contexto)

1. Ache o assunto na tabela e abra **só aquele arquivo**. Caminhos a partir de `docs/regras/`.
2. `docs/regras/` é a verdade. Não abra `docs/pesquisa/` (375 mil caracteres) a não ser para saber o porquê ou copiar código pronto; o link certo está no fim de cada regra.
3. Falta um número? Veja as lacunas em `divergencias.md` antes de procurar. Se está lá, não existe na pesquisa: pergunte ao Victor, não invente.
4. O que está marcado como PROPOSTA não foi aprovado.
5. Mudou uma decisão: edite a regra e a linha em `divergencias.md`. Se for número do motor ou peça, ajuste e rode `node docs/etapas/etapa1/conferir.mjs`. `docs/pesquisa/` e as conversas ficam congeladas.

| Preciso de | Arquivo | Tokens |
|---|---|---|
| Visão, pilares, decisões, escopo do protótipo, fases futuras | `visao.md` | 3.3k |
| O ferro-velho: mapa, estações, andar, sucata, mochila | `mundo/ferro-velho.md` | 2.2k |
| Algo não bate, falta um número, ou proposta pendente | `divergencias.md` | 6.1k |
| Atributos, faixas, socket e campo, solver, instabilidade | `motor/atributos-propagacao.md` | 3.5k |
| 26 reações, gatilhos, peça fundida, criação virar peça | `motor/reacoes-fusao.md` | 3.3k |
| Preço, função detectada, conflitos, pseudocódigo | `motor/avaliacao.md` | 2.9k |
| 10 casos numéricos para teste do preço | `motor/avaliacao-exemplos.md` | 2.0k |
| Nomes das criações (português) | `motor/nomes.md` | 2.9k |
| Tipos e campos: Peca, Montagem, Avaliacao | `motor/dados.md` | 3.1k |
| Micro-interações, ferramentas, defeitos, gestos, acessibilidade | `bancada/oficio.md` | 3.9k |
| Desmonte: números dos gestos, guia e lições, fixadores dos 6 objetos, tesouros do protótipo | `bancada/desmonte.md` | 2.8k |
| Tesouros, dilemas éticos, prateleira | `bancada/tesouros-estoque.md` | 2.2k |
| Grade, rotação, camadas, cicatrizes, paleta; ângulo do mundo | `bancada/pixel-art.md` | 2.0k |
| Como cada atributo aparece e soa; o que cada ferramenta mede | `bancada/sinais-atributos.md` | 2.4k |
| 5 escolas: parafuso, fio, perigo | `conteudo/escolas.md` | 1.7k |
| 6 objetos e 24 peças: atributos, valor, forma, sockets, origem | `conteudo/catalogo-pecas.md` | 4.8k |
| 8 clientes, 12 propostos e 5 perfis de preço | `conteudo/clientes-compradores.md` | 3.2k |
| Encomendas, nave dos sonhos, megaprojetos | `metas/megaprojetos.md` | 3.4k |
| Crises de setor | `metas/crises.md` | 2.5k |
| Relíquias | `metas/reliquias.md` | 1.2k |
| Manual e Vitrine | `metas/manual-vitrine.md` | 2.0k |
| Tempo real, 8 setores, mala | `metas/prestigio-tempo.md` | 1.4k |
| Habilidades: as 3 árvores e os pontos | `metas/habilidades.md` | 1.9k |
| Eventos diários, peça viajante, card de resultado | `social/eventos-desafios.md` | 1.1k |
| Módulos, Service Worker, GitHub Pages | `tecnico/arquitetura.md` | 2.4k |
| Idiomas (i18n), nomes em inglês | `tecnico/idiomas.md` | 1.7k |
| Save, iPhone, migração, backup | `tecnico/save.md` | 1.4k |
| Sorteio, sementes, relógios | `tecnico/prng-relogio.md` | 2.4k |
| Formato do cartão, QR, importação | `tecnico/cartao.md` | 2.3k |
| Esboços de tela, escala, computador, toque, corte ampliado, áudio, armadilhas do celular | `tecnico/mobile.md` | 3.3k |

Fora das regras: `docs/ideias/` (conversas, GDD v0.1, 100 nomes, ideias futuras, prompts do dossiê 5) e `docs/pesquisa/figuras/` (19 imagens, já transcritas em texto na pesquisa). Jogos de referência: `docs/pesquisa/1-motor/1-propagacao-e-reacoes.md`, `2-bancada/1.1-benchmarks.md` e `3-retencao/1-metas-procedurais.md`.

## Sempre vale

- 12 atributos no motor, e o 13º, Nível tecnológico (`tecnologia`, 0 a 100), fora do vetor: não reage nem se propaga, só pesa no preço. Os 12: `temp`, `energia`, `gravidade` de -100 a +100; `radiacao`, `umidade`, `fumaca`, `barulho`, `brilho`, `magnetismo`, `vibracao`, `fedor`, `vivo` de 0 a 100. Peça tem 2 a 3 fortes.
- Faixas: 15 / 40 / 75, com histerese de 3. Instabilidade ≥ 100 funde; nada é destruído.
- `engine/` é pura e determinística: sem DOM, `Date.now()`, `Math.random()` nem `Math.pow`/`exp`/`tanh`/`sin`.
- O motor devolve ids, nunca frases. Todo texto passa por i18n (português e inglês).
- Computador e celular valem igual: tudo funciona com mouse e teclado e com o dedo. No celular, só deitado.
- Giro de 90°, pixels inteiros, bloco de 32×32, bancada de 8×6 blocos em todo aparelho. A bancada é vista reta, de cima; o pátio, inclinado.
- Tempo real nunca pune. Dia de jogo acaba em "Fechar oficina".
- Nas regras, decimal usa ponto e milhar não tem separador.
