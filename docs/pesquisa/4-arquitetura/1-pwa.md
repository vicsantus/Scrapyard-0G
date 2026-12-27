<!-- Dossiê 4: Guia Técnico de Arquitetura: Simulador 2D Pixel Art Offline-First em GitHub Pages -->
<!-- Texto integral e congelado. Não editar: o que vale está em docs/regras/. [n] é citação, ver referencias.md. -->

## 1. Arquitetura PWA Offline-First no GitHub Pages e Persistência Segura por Meses

### 1.1 Subdiretório no GitHub Pages, Escopo do Service Worker e Atualização Silenciosa

Hospedar o jogo em https://usuario.github.io/nome-do-repo/ fornece HTTPS nativo — pré-requisito para Service Workers, Storage API, OPFS e Web Share[14] —, mas exige lidar explicitamente com o escopo de subdiretório e com a ausência de controle de servidor. Como o escopo máximo de um Service Worker é o diretório de onde seu script é servido e o GitHub Pages não suporta cabeçalhos HTTP customizados como Service-Worker-Allowed[1], tanto sw.js quanto manifest.webmanifest devem ficar na raiz publicada do repositório (/nome-do-repo/sw.js). O artefato de deploy precisa incluir também um arquivo vazio .nojekyll na raiz para impedir que o pipeline Jekyll do GitHub omita pastas ou arquivos gerados pelo bundler[19].

No manifest.webmanifest, declare explicitamente id, start_url e scope referenciando o subdiretório (por exemplo, "/nome-do-repo/" ou caminhos relativos "./"), assegurando que start_url permaneça contido dentro de scope[21]. Um detalhe de arquitetura crítico em contas github.io é que todos os repositórios publicados sob o mesmo subdomínio compartilham exatamente a mesma origin (https://usuario.github.io), dividindo a cota de armazenamento, o localStorage, o IndexedDB e o Cache Storage[6]. Para evitar colisão de dados ou purga cruzada de caches entre projetos distintos da mesma conta, prefixe todos os bancos IndexedDB (sucata-orbital:v1), caches (sucata-shell-v14) e chaves auxiliares com o slug único do jogo.

O segundo ponto sensível do GitHub Pages é o cabeçalho fixo Cache-Control: max-age=600 (TTL de 10 minutos) aplicado a todos os arquivos estáticos[1]. Em arquivos mutáveis sem hash de conteúdo (index.html, sw.js), esse TTL cria condições de corrida em que o navegador combina um HTML recém-publicado com bundles JS antigos — e um Service Worker ingênuo que executa cache.addAll() a partir do cache HTTP pode cristalizar uma combinação incompatível de recursos no dispositivo do jogador[27]. A mitigação exige três práticas coordenadas: emitir content-hashes em todos os bundles JS/CSS, spritesheets PNG de pixel art e áudios compilados (como atlas-parts.9f3a1c.png), servindo-os em estratégia Cache-First imutável[25]; registrar o Service Worker com { scope: './', updateViaCache: 'none' } para ignorar o max-age=600 nas verificações de sw.js[30], buscando index.html e manifest.webmanifest no evento install via new Request(url, { cache: 'reload' }); e responder a requisições de navegação a partir do precache com caches.match('./index.html', { ignoreSearch: true }), permitindo que links compartilhados com query string (?i=... ou ?item=...) abram mesmo totalmente offline[18]. Garanta ainda que todos os assets sejam da mesma origin ou servidos com CORS explícito, pois respostas opacas (no-cors) sofrem padding de cerca de 7 MiB por entrada no Cache Storage do Chromium[6].

Para entregar atualizações silenciosas sem perder uma desmontagem ou negociação em andamento, jamais invoque self.skipWaiting() incondicionalmente durante o install. Assumir o controle no meio de uma sessão ativa e purgar caches antigos no activate quebra imports dinâmicos pendentes e pode interromper a sessão corrente[32]. Em vez disso, deixe o novo worker concluir o precache atômico — se qualquer asset retornar 404, cache.addAll() falha e a versão estável em execução permanece preservada[14] — e aguardar no estado waiting. A interface exibe um badge discreto ("Atualização pronta") ou deixa a ativação ocorrer naturalmente no próximo fechamento e reabertura do PWA. Quando o jogador confirma a atualização no banner, o cliente dispara primeiro um checkpoint atômico no IndexedDB, envia postMessage({ type: 'SKIP_WAITING' }) ao worker em espera e recarrega uma única vez protegido por uma flag booleana no listener de controllerchange[18].

```json
{
  "id": "/sucata-orbital/",
  "name": "Sucata Orbital — Ferro-Velho Espacial",
  "short_name": "Sucata Orbital",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "background_color": "#0d1117",
  "theme_color": "#0d1117",
  "icons": [
{ "src": "./icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
{ "src": "./icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
{ "src": "./icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

```ts
// ui/pwa/registerSw.ts — Registro blindado contra max-age=600 e reload loop
export async function registerGameSW(
  onUpdateReady: (applyUpdate: () => Promise<void>) => void,
  flushSaveBeforeReload: () => Promise<void>
): Promise<void> {
  if (!('serviceWorker' in navigator)) return;

  const reg = await navigator.serviceWorker.register('./sw.js', {
scope: './',
updateViaCache: 'none', // Ignora Cache-Control: max-age=600 do GitHub Pages
  });

  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
if (refreshing) return;
refreshing = true;
window.location.reload();
  });

  const bindWaiting = (worker: ServiceWorker) => {
onUpdateReady(async () => {
  await flushSaveBeforeReload(); // Checkpoint atômico antes da troca
  worker.postMessage({ type: 'SKIP_WAITING' });
});
  };

  if (reg.waiting) bindWaiting(reg.waiting);
  reg.addEventListener('updatefound', () => {
const installing = reg.installing;
if (!installing) return;
installing.addEventListener('statechange', () => {
  if (installing.state === 'installed' && navigator.serviceWorker.controller) {
    bindWaiting(installing);
  }
});
  });

  // Revalida oportunisticamente quando o jogador retorna ao PWA
  document.addEventListener('visibilitychange', () => {
if (document.visibilityState === 'visible') reg.update().catch(() => {});
  });
}
```

<!-- Defeito do original: aqui o .docx traz só o link quebrado abaixo. O dossiê não tem texto sobre localStorage, IndexedDB, OPFS e a limpeza de 7 dias do Safari, nem seções 1.2 e 1.3. O complemento está em docs/regras/tecnico/save.md. -->

`http://googleusercontent.com/visual_element_0ts`

```ts
// persistence/migrations/registry.ts — Cadeia pura, determinística e reversível
export interface SaveEnvelope<T = unknown> {
  saveVersion: number;
  revision: number;
  savedAtUtcMs: number;
  crc32: number;
  payload: T;
}

type Migrator = (state: Record<string, unknown>) => Record<string, unknown>;

const MIGRATIONS: Record<number, Migrator> = {
  // v1 -> v2: Extrai árvore aninhada legada para DAG plano (lineageLedger)
  1: (s) => {
const ledger: Record<string, unknown> = {};
const flatten = (node: any): string => {
  const parentIds = (node.parents ?? []).map((p: any) => {
    const pid = flatten(p);
    ledger[pid] = {
      id: pid,
      archetypeId: p.archetypeId,
      rarity: p.rarity,
      opType: p.opType ?? 0,
      origin: p.origin,
      dominantTrait: p.dominantTrait ?? 0,
      dayOffset: p.dayOffset ?? 0,
      parentIds: p.parentIds ?? [],
    };
    return pid;
  });
  return node.id;
};
const inventory = (s.inventory as any[]).map((part) => {
  const parentIds = (part.parents ?? []).map(flatten);
  const { parents: _drop, ...rest } = part;
  return { ...rest, parentIds };
});
return { ...s, inventory, lineageLedger: ledger };
  },
  // v2 -> v3: Adiciona 12º atributo determinístico sem quebrar peças antigas
  2: (s) => {
const inventory = (s.inventory as any[]).map((part) => {
  if (part.attrs.length === 12) return part;
  const derivedAttr11 = ((Math.imul(part.seed ^ 0x9e3779b9, 0x21f0aaad) >>> 22) & 0x3ff);
  return { ...part, attrs: [...part.attrs, derivedAttr11] };
});
return { ...s, inventory };
  },
};

export const CURRENT_SAVE_VERSION = 3;

export function migrateSavePayload(rawPayload: unknown, fromVersion: number): Record<string, unknown> {
  if (fromVersion > CURRENT_SAVE_VERSION) {
throw new Error(`Save criado por versão mais nova (v${fromVersion} > v${CURRENT_SAVE_VERSION}).`);
  }
  let state = structuredClone(rawPayload) as Record<string, unknown>;
  for (let v = fromVersion; v < CURRENT_SAVE_VERSION; v++) {
const step = MIGRATIONS[v];
if (!step) throw new Error(`Migrador ausente para v${v} -> v${v + 1}`);
state = step(state);
  }
  return state;
}
```
