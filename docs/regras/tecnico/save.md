# Save: não perder meses de jogo

Onde e como salvar, com atenção ao iPhone. O dossiê 4 cita as peças (IndexedDB, A/B, `strict`, CRC32, backup), mas não explica a comparação nem a limpeza do Safari. **As partes marcadas com ◆ são complemento pesquisado em 27/12/2026 em fontes oficiais**, listadas no fim.

## Decisão

- **IndexedDB** guarda o save. `localStorage` só para preferência pequena e descartável. OPFS não é usado.
- Backup exportável pelo jogador é obrigatório: é a única cópia fora do alcance do navegador.

| ◆ | Limite | Escrita | Some quando |
|---|---|---|---|
| `localStorage` | 5 MiB por origem | síncrona, trava a tela | a origem é limpa |
| **IndexedDB** | cota da origem | assíncrona e transacional | a origem é limpa |
| OPFS | cota da origem | rápida só em Web Worker | a origem é limpa |

## O que o Safari apaga ◆

- **Aba comum:** depois de **7 dias de uso do Safari sem toque, clique ou tecla no site**, apaga tudo que script gravou: IndexedDB, `localStorage`, Service Worker e cache. Rolar a página não conta.
- **Instalado na Tela de Início:** o domínio do app fica **isento** da regra dos 7 dias.
- O app instalado **não enxerga** os dados da aba do Safari (dossiê 4). Quem jogou na aba precisa exportar antes de instalar.
- Com disco cheio ou cota estourada, o navegador apaga a **origem inteira**, a menos usada primeiro. Por isso copiar o save para `localStorage` ou OPFS não protege nada.
- Cota no Safari 17+: até 60% do disco por origem e 80% no total. App instalado tem a mesma cota.
- A origem é `<usuario>.github.io`: outros jogos da mesma conta dividem cota e limpeza.

## Regras

1. Na primeira ação importante, chamar `navigator.storage.persist()`. Origem em modo persistente fica fora da limpeza automática. O Safari decide sozinho, e estar instalado ajuda ◆. O resultado pode ser "não": tratar como normal.
2. Mostrar na tela o estado: instalado ou não, persistente ou não, data do último backup.
3. No iPhone em aba, convidar a instalar **cedo**, explicando o motivo, e oferecer exportar antes.
4. Lembrar do backup em marcos (mudança de setor, fim de crise), sem travar o jogo.

## Várias partidas

Decisão de Victor em 27/12/2026. O jogador dá nome à oficina e tem quantas partidas quiser. Cada partida é **um** save: não há pontos para voltar, porque o erro fica na peça.

- Banco `scrapyard-0g:v1`, loja `saves`, chaves `<id>:A`, `<id>:B` e `<id>:pre-vN` (cópia de antes da migração).
- Partida danificada ou de versão mais nova continua na lista, com o motivo.
- **Duas abas:** uma trava de Web Locks para o jogo todo. A segunda aba avisa, espera a primeira fechar e só então lê o save.

## Gravação A/B

O dossiê só dá o nome da técnica; o passo a passo é complemento ◆.

1. Duas cópias, `A` e `B`, cada uma um `SaveEnvelope`: `saveVersion`, `revision`, `savedAtUtcMs`, `crc32`, `payload`.
2. Grava sempre na mais antiga, com `revision + 1`, em transação com `{ durability: 'strict' }`. Ler as duas e gravar é **uma transação só**: separadas, duas gravações juntas cairiam na mesma cópia. Sem isso o padrão é `relaxed` (Chrome 121+, como Firefox e Safari), que avisa "pronto" antes de ir para o disco.
3. O CRC32 cobre versão, revisão, data e payload: `crc32(JSON.stringify([saveVersion, revision, savedAtUtcMs, payload]))`. O envelope não muda de forma entre versões. Ao abrir, valida o CRC32 das duas e usa a válida de maior `revision`. Uma corrompida: segue com a outra, avisa e grava por cima da corrompida.
4. Quando salvar: ao fechar a oficina, depois de cada fusão, compra ou venda, ao ocultar a aba (`visibilitychange`) e antes de atualizar o Service Worker.
5. Reabrir a conexão se vier `AbortError` ou `InvalidStateError` (acontece ao voltar da galeria de fotos no iOS).

## Migração

- Cadeia de funções puras `v(n) → v(n+1)` sobre um clone do payload, com snapshot antes de migrar.
- Save mais novo que o app: recusa com erro claro, sem alterar nada e sem abrir a cópia mais velha.
- A linhagem fica em **DAG plano** (`lineageLedger`: `id`, criação ou fusão, nome, dia, origem, `parents`, anomalia e, se vendida, a quem, quando e por quanto), nunca em árvore aninhada.
- Atributo novo em peça antiga: deriva da semente da peça, sem sorteio.

| Versão | O que entrou | O que acontece com a partida antiga |
|---|---|---|
| 2 | bancada, peças e ligações | ganha a bancada vazia |
| 3 | objeto na bancada, tesouro | abre com a Pistola inteira |
| 4 | dinheiro, dívida, visitas, fila, vendas, livro de linhagem, laudo na criação | ganha 150 créditos e mantém tudo, com o objeto aberto e o segredo dele. O primeiro dia não tem visitas: é só fechar a oficina. Criação guardada antes não tem laudo, e vale como peça comum, perto de 59% do prometido |
| 5 | encomendas e reparos da nave | mantém tudo, sem encomenda e com a nave por consertar. As primeiras ofertas chegam na próxima manhã, se o Rádio já foi liberado |

No código: `src/persistence/`.

## Backup portátil

Uma partida por vez. Um clique exporta arquivo `.json` ou código (`S0G1-` + base64url de `deflate-raw` do mesmo JSON), com limite de 16 MiB ao importar. A data do último backup é por partida. Importar valida versão e CRC32 e mostra o que será substituído antes de trocar.

---
Origem: [PWA](../../pesquisa/4-arquitetura/1-pwa.md) · [módulos](../../pesquisa/4-arquitetura/e1-mapa-de-modulos.md) · [dossiê 3](../../pesquisa/3-retencao/2-retencao.md)

Fontes do complemento ◆: [WebKit, Tracking Prevention](https://webkit.org/tracking-prevention/) · [WebKit, Updates to Storage Policy](https://webkit.org/blog/14403/updates-to-storage-policy/) · [WebKit, apps na Tela de Início](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/) · [MDN, cotas e limpeza](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) · [MDN, durability](https://developer.mozilla.org/en-US/docs/Web/API/IDBDatabase/transaction) · [MDN, OPFS](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system) · [Chrome, padrão relaxed](https://developer.chrome.com/blog/indexeddb-durability-mode-now-defaults-to-relaxed)
