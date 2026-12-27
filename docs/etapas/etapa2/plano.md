# Etapa 2: base do projeto (plano 3)

## Contexto

O repositório só tem documentação. A etapa 2 de `docs/PLANO.md` cria o jogo vazio: publicado no GitHub Pages, instalável, em português e inglês, com save confiável. Este plano junta o `plano1.md` (Claude) e o `plano2.md` (Gemini), com cada ponto conferido nas regras, nas especificações ou rodando código.

**Decisões suas:**
- Novo jogo abre a bancada 8×6 com **1 bloco de teste** que se arrasta e gira. Sai na etapa 4.
- **Várias partidas**, com tela Carregar e um par A/B para cada. **Nome da oficina** digitado.
- **Backup de uma partida por vez**, em arquivo ou código.
- **Playwright** no CI. Aparelho real para testar: só Android.
- **Trocar idioma recarrega a página**, como na regra.
- **Instalado no Android, tela inteira**, sem relógio nem bateria.
- **Commit e push por mim, com a sua conta**, até o CI ficar verde.

## Plano do Gemini: bate?

As cinco decisões que você já tinha dado estão lá. Ele achou falhas reais no meu plano, mas mudou uma regra sem avisar e errou alguns fatos.

**Ele acertou, e eu mudei:**

| Ponto | Conferência |
|---|---|
| Botão direito com o esquerdo apertado não gera outro `pointerdown` | Verdade, está na especificação. Vem em `pointermove`, pelo campo `buttons`. Meu giro com o mouse falharia |
| Ler A e B e gravar na mesma transação | Verdade. Eu não dizia, e duas gravações juntas poderiam cair na mesma cópia |
| CRC32 também sobre versão, revisão e data | Vale: eu protegia só a partida |
| `GameState` em `engine/types/schema.ts` | Verdade: `persistence/` só pode importar `engine/types` |
| Aba que assume a trava relê o save | Verdade: senão gravaria por cima com estado velho |
| Atualização que já estava baixando ao abrir | Verdade: o código do dossiê perde esse caso |
| `Esc` cancela o arraste antes de abrir o menu; atalhos desligados ao digitar | Verdade: digitar "R" no nome giraria o bloco |
| Limite de tamanho e quebras de linha no código colado | Vale: o código pode vir de outra pessoa |
| Escala quebrada (2.625) no teste de nitidez, marca de direção no bloco, teclado do iOS | Vale |

**Ele errou, ou eu não segui:**

| Ponto | Por quê |
|---|---|
| Trocar idioma sem recarregar | Contraria `idiomas.md`. Você manteve a regra |
| "4× instalado em tela cheia" | Nada no plano dele ligava a tela cheia. Com a barra de status dá 3×. Agora entra no manifest |
| Testar atualização com `page.route('**/sw.js')` | Não funciona: a documentação do Playwright diz que essa requisição não pode ser desviada. Sirvo uma cópia do build e altero o arquivo |
| Recarregar uma vez antes do teste sem internet | Esconde o critério, que é funcionar depois da **primeira** visita |
| Limitar o canvas a 4096×4096 | O limite é do iOS, e nenhum iPhone chega lá. Em um monitor de 5120 px, borraria a imagem |
| "Não há Chrome neste computador", e usar o Firefox daqui | Há o Chrome 159. E o Playwright não controla o Firefox comum, só o dele |
| Uma data só de último backup | O backup é por partida. Uma data única diria que está salva uma partida nunca exportada |
| Limite de 2 MiB | Um save de meses pode passar disso, e o jogo recusaria o backup do próprio jogador. Uso 16 MiB |
| JSON com chaves ordenadas para o CRC32 | Não precisa: conferi que IndexedDB e JSON preservam a ordem |
| Fila de gravação em memória | O IndexedDB já executa em ordem as transações sobre a mesma loja |
| `ignoreURLParametersMatching: [/.*/]` | Sobra: `navigateFallback` já responde qualquer `?i=` |
| Rolagem da bancada em 360 px | Não fica inacessível: centralizada, corta 8 px de cada lado, e a coluna 8 mostra 24 dos 32. A rolagem da regra entra com os arranjos da etapa 4 |
| Ler o código com `ts.createSourceFile` | Não existe no TypeScript 7. Uso busca simples |

## Como vai ser

**Menu:** Continuar (a partida mais recente), Novo jogo, Carregar, Opções, Backup.

| Tela | O que tem |
|---|---|
| Novo jogo | nome de 1 a 24 letras, com "Oficina N" livre já preenchido. Ao confirmar, pede `navigator.storage.persist()` |
| Carregar | nome, dia e quando foi salva; abrir e apagar, com confirmação. Partida danificada ou de versão mais nova aparece com o motivo, nunca some |
| Jogo | canvas em tela cheia; barra com menu, nome e dia; botão de girar na zona do polegar |
| Backup | por partida: baixar `.json`, copiar código, data do último. Importar por arquivo ou colando. Se a partida já existe, mostra as duas antes de trocar |
| Opções | idioma e "Este aparelho": instalado, persistente, escala, área lógica, tamanho do bloco, sorteio conferido, versão com o commit |

**Entrada:** o primeiro ponteiro que pega o bloco é o dono; outro contato no canvas é ignorado até ele soltar. `pointercancel`, `lostpointercapture` sem soltar, ou soltar fora da grade devolvem o bloco à origem. Girar: botão direito com o bloco na mão, `R`, roda ou botão na tela. Setas movem o bloco. `Esc` cancela o arraste; sem arraste, abre o menu.

**Save:** ao criar a partida, ao soltar ou girar o bloco, antes de trocar idioma, antes de atualizar e ao ocultar a aba, se algo mudou. Se falhar, avisa, oferece baixar o backup e deixa jogar.

**Duas abas:** Web Locks, uma trava para o jogo todo. A segunda avisa, entra na fila e, quando a primeira fecha, relê os saves e segue. Página restaurada pelo botão voltar recarrega. Sem Web Locks (teste por IP na rede local), segue sem trava.

**Atualização:** aviso "Atualização pronta". O clique trava o botão, salva, ativa a versão nova e recarrega uma vez. Se o save falhar, não atualiza.

**iPhone em aba:** aviso explicando a limpeza de 7 dias, como instalar e um botão para o Backup.

**Visual:** provisório: fonte do sistema, poucas cores opacas, ícone simples. Arte é da etapa 6.

## Arquivos

Nomes de `docs/regras/tecnico/arquitetura.md`. Só entram os módulos que esta etapa usa.

| Arquivo | Conteúdo | De onde vem |
|---|---|---|
| `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html` | base `/Scrapyard-0G/`, `registerType: 'prompt'`, `injectRegister: false`, `display: 'fullscreen'`, `cacheId: 'scrapyard-0g'`, png e svg no precache | Politia; meta tags de `e3-checklist-mobile.md`, sem o link do manifest, que o plugin já põe |
| `.github/workflows/ci.yml`, `playwright.config.ts` | testes, build e Playwright em todo push; só a `main` publica | Politia, sem as simulações |
| `public/` | `.nojekyll` e `icons/`: svg, 192, 512, maskable 512, apple-touch 180 | novo |
| `src/engine/types/schema.ts` | `RngState128`, `GameState` | novo |
| `src/engine/rng/prng.ts`, `vectors.ts` | sorteio; os 4 vetores e a função que confere, usada no teste e em Opções | `prng-relogio.md` |
| `src/engine/sim/worldState.ts` | `newGame`, mover e girar o bloco | novo |
| `src/sharing/binary/crc32.ts` | CRC32 IEEE | `cartao.md` |
| `src/persistence/idb/driver.ts` | conexão por operação, `durability: 'strict'`, uma nova tentativa em `AbortError` ou `InvalidStateError` | ideia de `Politia/src/worker/db.ts` |
| `src/persistence/idb/atomicStore.ts`, `tabLock.ts` | gravar A/B, abrir, listar, apagar; trava de aba | passos de `save.md` |
| `src/persistence/migrations/registry.ts`, `validator.ts` | envelope, cadeia vazia na versão 1; validação campo a campo | `1-pwa.md`, sem as migrações de exemplo |
| `src/persistence/backup/portableExport.ts` | `.json` e código `S0G1-` + base64url de `deflate-raw` | novo |
| `src/persistence/storage/quotaGuard.ts` | pedir e ler persistência; data do backup por partida | novo |
| `src/i18n/index.ts`, `pt-BR.ts`, `en.ts` | textos, escolha do idioma, datas com `Intl` | padrão de `Politia/src/ui/lang/` |
| `src/ui/canvas/viewportScaler.ts`, `workbenchRenderer.ts` | escala e desenho | fórmula de `mobile.md` |
| `src/ui/input/pointerController.ts` | ponteiro e teclado viram a mesma lista de ações | novo |
| `src/ui/pwa/registerSw.ts`, `mobileGuards.ts` | registro com `updateViaCache: 'none'`; teclado do iOS e detecção de instalado | `1-pwa.md` corrigido; `e3-checklist-mobile.md` |
| `src/ui/hud/`, `src/ui/app.css`, `src/main.tsx` | `AppShell.tsx`, uma tela por arquivo e a casca | `e3-checklist-mobile.md` |

**Formato gravado.** Banco `scrapyard-0g:v1`, loja `saves`, chaves `<id>:A`, `<id>:B` e `<id>:pre-vN`. Envelope de `save.md`; o CRC32 cobre versão, revisão, data e payload. Payload v1: `id`, `name`, `worldSeed`, `world`, `day`, `testBlock {x, y, turns}`. No `localStorage`, com prefixo `scrapyard-0g:`, só idioma e data de backup.

**Detalhes que evitam erro:**
- Grava na cópia inválida, se houver; senão, na de menor revisão. A cópia boa mais nova nunca é a sobrescrita.
- Save mais novo que o app: recusa, não grava por cima e não usa a cópia velha no lugar.
- Listar ignora `pre-v`; apagar uma partida remove as cópias todas.
- Import e abertura usam a mesma validação: formato, versão, CRC32, migração, campos. `persistence/` devolve código; a frase sai de `i18n/`.
- O canvas passa por baixo do notch; só a barra respeita a área segura. Botões têm no mínimo 48 px CSS e crescem com `escala / dpr`, para não sumir em 4K.

## Bibliotecas

As do Politia, sem `d3-delaunay`, mais **`@playwright/test`**, só de desenvolvimento. Motivo: abrir sem internet, nitidez, duas abas e sorteio em 3 motores não dão para provar em Node. Aqui ele usa o Chrome instalado; Firefox e WebKit rodam no CI.

**Sem ESLint:** `typescript-eslint` só aceita TypeScript abaixo de 6.1, e a pilha usa o 7. No lugar, um teste varre `src/`: em `engine/`, reprova DOM, relógio, `localeCompare`, `**`, import de fora e todo `Math.` fora de `imul`, `floor`, `ceil`, `trunc`, `round`, `abs`, `min`, `max`, `sign`; nos outros módulos, os imports proibidos por `arquitetura.md`.

## Passos

Em cada um, teste antes do código.

1. Criar a branch `etapa-2`. Copiar este plano para `docs/etapas/etapa2/plano.md` e `docs/planos/fase2/plano3.md`.
2. Projeto Vite que compila, com `.gitignore`, ícones e CI.
3. `engine/` e o teste de pureza.
4. CRC32 e `persistence/`, com IndexedDB falso em `test/fakeIdb.ts` (ideia do Politia).
5. `i18n/` nos dois idiomas.
6. Escala, desenho e entrada.
7. Telas, trava de aba e casca do celular.
8. Service Worker e aviso de atualização.
9. Testes do Playwright e conferência no navegador.
10. Documentos: `AGENTS.md`, `README.md`, `PLANO.md`, `visao.md` (decisões), `save.md` (várias partidas, CRC32), `prng-relogio.md` (teste no lugar do ESLint), `arquitetura.md`, `mobile.md` (tela inteira e escala real) e `divergencias.md`.
11. **Commit e push pelo terminal**, com o seu nome e e-mail do Git e sem assinatura do Claude. Primeiro na `etapa-2`, corrigindo até o CI ficar verde. Depois levo para a `main`, e isso **publica o site**. Nunca uso push forçado.

**Antes do passo final, só você pode:** Settings → Pages → origem "GitHub Actions". No plano grátis, o repositório precisa ser público. Sem isso, o CI passa, mas a publicação falha.

## Conferência

**`npm test` (Vitest)**
- Os 4 vetores completos; continuar de um `snapshot` dá a mesma sequência. CRC32 igual ao de `node:zlib`.
- O teste de pureza reprova exemplos ruins de propósito e aprova a árvore real.
- Save: toda escrita pede `strict`; alterna A e B; duas gravações juntas não perdem revisão; cópia nova corrompida usa a outra e avisa; as duas corrompidas dão erro claro; versão mais nova não é tocada; migração de mentira cria `pre-v`; `AbortError` passageiro se recupera; disco cheio avisa; duas partidas não se misturam.
- Backup: ida e volta por arquivo e código, com acento e com quebras de linha; texto alterado, cortado, estranho ou grande demais é recusado.
- Escala igual às 9 linhas de `mobile.md`, mais 360 px de largura, 2.625 e 5120×1440.
- Entrada: segundo dedo e mouse com toque não roubam o bloco; botão direito gira sem soltar; cancelar devolve à origem; atalho não age em campo de texto.
- Nenhum texto escrito direto nas telas; inglês diferente do português, salvo lista curta.

**`npm run e2e` (Playwright, sobre o build)**
- Chrome, Firefox e WebKit: sorteio conferido; recarregar mantém posição e giro; cópia mais nova corrompida de propósito; exportar e importar em outro perfil, com e sem troca; trocar idioma no meio da partida; segunda aba espera e assume com o save atual.
- Nitidez: em 720p, 1080p, 1440p, 4K, janela redimensionada, iPhone e Android em pé e deitado, e escala 2.625, a captura da bancada só pode ter as cores exatas da paleta.
- Só Chrome: sem internet logo depois da primeira visita, inclusive com `?i=abc`; atualizar com aviso, e não atualizar se o save falhar; arrastar com um dedo e girar com outro.

**Você, no Android:** abrir o link, instalar, modo avião, em pé e deitado, ler a escala em Opções e levar um backup do computador para o celular.

## O que você precisa saber

- **iPhone e Safari de verdade ficam pendentes.** O WebKit do Playwright prova o motor, mas não a instalação, as áreas seguras nem a limpeza de 7 dias. Marco em `PLANO.md`; a etapa 6 exige um iPhone real.
- **Deitado, no navegador comum, a escala fica em 3×** e o bloco com cerca de 6 mm, abaixo do mínimo de toque da regra. A tabela de `mobile.md` só vale com a tela inteira. A etapa 4 precisa de área de toque maior nesse caso.
- **Tela inteira vale para o manifest todo.** No computador, o esperado é o app instalado abrir em janela comum. Confira ao instalar; se abrir em tela cheia, troco.
- **Não há `gh` neste computador.** Acompanho o CI pela página Actions no navegador do app. Se o repositório for privado, você precisará entrar na sua conta ali.
- **Fora desta etapa:** som, peça acima do dedo, lupa, tela sempre ligada e os três relógios.
