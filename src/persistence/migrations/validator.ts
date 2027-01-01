import {
  ANOMALIES, ATTRS, BAG, BENCH, CHANNELS, CLIENT_IDS, type Conexao, type DaySummary, DEFECTS, DIRECTIONS, FAILURE_IDS, FINISHES, FIXADOR_IDS, type GameState, INSPECT, type Laudo, type LineageRecord, type LinhagemComprimida, MATERIALS, MODIFIERS, NAME_MAX, type NomeRef, NUCLEI, OBJECT_IDS, OPS, type Order, type OrderModule, ORIGINS, type Owned,
  PART_IDS, partsOf, type PecaFundida, type Placed, PREFIXES, type Rule, type Salvage, SCARS, SCRAP_MAX, SCHOOLS, SUFFIXES, THEME_IDS, TREASURES, USEFUL_IDS, type Visit, type Scrap,
} from '../../engine/types/schema.ts';

/** O que chega de fora: os campos existem para o editor, mas nenhum tipo está garantido. */
type Raw<T> = { [K in keyof T]?: any } | null | undefined;

const U32 = 0xffffffff, LONGEST_NAME = 46;
const int = (v: unknown, min: number, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && (v as number) >= min && (v as number) <= max;
const real = (v: unknown, min: number, max: number) => typeof v === 'number' && v >= min && v <= max; // NaN reprova
const one = (list: readonly string[], v: unknown) => list.includes(v as string);
const list = (v: unknown, min: number, max: number, ok: (x: any) => boolean) => Array.isArray(v) && v.length >= min && v.length <= max && v.every(ok);
const unique = (v: readonly unknown[]) => new Set(v).size === v.length;
/** Campo que pode faltar, mas não pode ser inventado. */
const maybe = (v: unknown, ids: readonly string[]) => v === undefined || one(ids, v);

function isName(x: Raw<Extract<NomeRef, { tipo: 'receita' }>> & { chave?: unknown; texto?: unknown }): boolean {
  if (x?.tipo === 'chave') return one(PART_IDS, x.chave) || FAILURE_IDS.some((f) => x.chave === `fundida.${f}`);
  if (x?.tipo === 'livre') return typeof x.texto === 'string' && x.texto.length <= LONGEST_NAME;
  return x?.tipo === 'receita' && one(NUCLEI, x.nucleo) && maybe(x.prefixo, PREFIXES) && maybe(x.modificador, MODIFIERS) && maybe(x.sufixo, SUFFIXES);
}

const isLineage = (x: Raw<LinhagemComprimida>) =>
  int(x?.profundidade_recursiva, 0) && int(x?.total_pecas_ancestrais, 1) && int(x?.qtd_fusoes_anomalas, 0) && /^[0-9a-f]{16}$/.test(x?.hash_linhagem) &&
  list(x?.origens_dominantes, 1, 4, (o) => one(ORIGINS, o?.origem) && real(o?.proporcao, 0, 1)) && list(x?.tags_marcos, 0, 3, (t) => one(ANOMALIES, t));

const isVector = (v: unknown) => list(v, 12, 12, () => true) && (v as unknown[]).every((x, i) => real(x, i < 3 ? -100 : 0, 100));
/** O que a criação guardou para o preço. */
const isLaudo = (x: Raw<Laudo>) =>
  isVector(x?.vector) && list(x?.reactions, 0, 10_000, (r) => one(USEFUL_IDS, r)) && int(x?.parts, 1, 48) && int(x?.idle, 0, x!.parts) && int(x?.value, 1) && int(x?.origins, 1, ORIGINS.length) &&
  int(x?.fused, 0, x!.parts) && int(x?.depth, 0) && real(x?.tech, 0, 100) && real(x?.discount, 0, 1) && real(x?.instability, 0, 100);

/** Id ou nome inventado quebraria a tela, e número fora da faixa quebraria a conta. */
function isPart(x: Raw<PecaFundida & { laudo: Laudo }>): boolean {
  if (typeof x !== 'object' || x === null) return false;
  const cell = (c: any) => `${c?.dx},${c?.dy}`, fused = x.blueprint_id === 'FUSED';
  return (
    (fused || x.blueprint_id === 'BAKED' || one(PART_IDS, x.blueprint_id)) && x.eh_fundida === fused && isName(x.nome) && one(SCHOOLS, x.escola) && int(x.valor_base, 1) && int(x.tecnologia, 0, 100) && (x.esgotada === undefined || x.esgotada === true) &&
    isVector(x.atributos_base) &&
    x.atributos_base.filter((v: number) => v !== 0).length <= 3 &&
    list(x.forma_celulas, 1, 9, (c) => int(c?.dx, 0, 2) && int(c?.dy, 0, 2)) && unique(x.forma_celulas.map(cell)) &&
    list(x.sockets_locais, 1, 12, (s) => typeof s?.socket_id === 'string' && x.forma_celulas.some((c: any) => cell(c) === cell(s)) && one(DIRECTIONS, s.direcao) && list(s.canais_suportados, 0, 4, (c) => one(CHANNELS, c))) &&
    unique(x.sockets_locais.map((s: any) => s.socket_id)) &&
    list(x.tags_material, 0, 2, (t) => one(MATERIALS, t)) && list(x.defeitos, 0, 10_000, (d) => one(DEFECTS, d)) && isLineage(x.linhagem) &&
    (x.laudo === undefined || (x.blueprint_id === 'BAKED' && isLaudo(x.laudo))) &&
    (x.tesouro === undefined || (one(TREASURES, x.tesouro?.id) && typeof x.tesouro.revelado === 'boolean')) &&
    (x.pecas_consumidas_resumo === undefined || list(x.pecas_consumidas_resumo, 1, 6, (r) => isName(r?.nome) && one(ORIGINS, r.origem_principal))) &&
    (!fused || (one(FAILURE_IDS, x.reacao_falha_origem) && one(ANOMALIES, x.tag_anomalia) && real(x.volatilidade, 0, 100) && one(SCARS, x.cicatriz_visual_tipo)))
  );
}

/** Tudo o que a bancada cita existe. Sobreposição e alcance são do motor: a alavanca recusa e diz o motivo. */
function isWorkshop(s: Raw<GameState>): boolean {
  if (!int(s?.nextId, 1) || !list(s?.stock, 0, 10_000, (o: Raw<Owned>) => isPart(o?.peca) && (o?.place === 'shelf' ? int(o.slot, 0) : o?.place === 'bag' && int(o.slot, 0, BAG - 1)) && int(o?.day, 1) && typeof o?.pinned === 'boolean')) return false;
  const stock: Owned[] = s!.stock, ids = stock.map((o) => o.peca.id), bag = stock.filter((o) => o.place === 'bag').map((o) => o.peca.id), sockets = new Map(stock.map((o) => [o.peca.id, o.peca.sockets_locais.map((q) => q.socket_id)]));
  if (!unique(ids) || !unique(stock.map((o) => `${o.place} ${o.slot}`)) || !ids.every((id) => typeof id === 'string' && /^p\d{1,15}$/.test(id) && Number(id.slice(1)) < s!.nextId)) return false;
  if (!list(s!.bench, 0, BENCH.cols * BENCH.rows, (b: Raw<Placed>) => bag.includes(b?.id) && int(b?.x, 0, BENCH.cols - 1) && int(b?.y, 0, BENCH.rows - 1) && int(b?.turns, 0, 3))) return false;
  const bench: string[] = s!.bench.map((b: Placed) => b.id);
  const end = (id: string, socket: string) => bench.includes(id) && sockets.get(id)!.includes(socket);
  return (
    unique(bench) && list(s!.joints, 0, 10_000, (c: Raw<Conexao>) => end(c?.peca_a_id, c?.socket_a_id) && end(c?.peca_b_id, c?.socket_b_id) && c!.peca_a_id !== c!.peca_b_id && one(FINISHES, c?.tipo_acabamento)) &&
    unique(s!.joints.flatMap((c: Conexao) => [`${c.peca_a_id} ${c.socket_a_id}`, `${c.peca_b_id} ${c.socket_b_id}`]))
  );
}

/** Fixador e peça são do objeto aberto, e nada aparece duas vezes. Com as 4 peças fora, o objeto já não existe. */
function isSalvage(x: Raw<Salvage>, unlocked: number): boolean {
  if (!OBJECT_IDS.includes(x?.object) || x!.object > unlocked || !int(x!.seed, 1) || typeof x!.secret !== 'boolean') return false;
  const parts: readonly string[] = partsOf(x!.object), mine = (id: unknown) => one(FIXADOR_IDS, id) && parts.includes(`peca.${(id as string).slice(0, 2)}`);
  return (
    list(x!.loose, 0, FIXADOR_IDS.length, mine) && list(x!.stripped, 0, FIXADOR_IDS.length, mine) && unique([...x!.loose, ...x!.stripped]) &&
    list(x!.out, 0, 3, (id) => parts.includes(id)) && unique(x!.out) &&
    list(x!.marks, 0, FIXADOR_IDS.length + 1, (m) => parts.includes(m?.part) && one(DEFECTS, m.defect)) && typeof x!.found === 'boolean' && typeof x!.polished === 'boolean'
  );
}

/** Objeto que ninguém começou a desmontar: o da fila, que pode ter vindo marcado da sucata, e o que o cliente traz, sempre inteiro. */
const isQueued = (x: Raw<Salvage>, unlocked: number) => isSalvage(x, unlocked) && !x!.loose.length && !x!.out.length;
const isClosed = (x: Raw<Salvage>, unlocked: number) => isQueued(x, unlocked) && !x!.stripped.length && !x!.marks.length;
/** Uma coisa no chão: peça ou objeto, num lugar que existe. */
const isScrap = (x: Raw<Scrap & { peca: PecaFundida; object: Salvage }>, unlocked: number) => int(x?.spot, 0, SCRAP_MAX - 1) && int(x!.day, 1) && (x!.object === undefined ? isPart(x!.peca) : x!.peca === undefined && isQueued(x!.object, unlocked));
const isVisit = (x: Raw<Visit & { offer: Salvage; ask: number }>, unlocked: number) =>
  one(CLIENT_IDS, x?.client) && int(x?.patience, 0, 100) && int(x?.round, 0, 2) && int(x?.mood, 50, 150) && list(x?.usedTools, 0, INSPECT.length, (t) => one(INSPECT, t)) && unique(x!.usedTools) &&
  (x!.kind === 'buy' || (x!.kind === 'sell' && isClosed(x!.offer, unlocked) && int(x!.ask, 1)));
const isRecord = (x: Raw<LineageRecord>) =>
  typeof x?.id === 'string' && (x.kind === 'BAKED' || x.kind === 'FUSED') && isName(x.name) && int(x.day, 1) && one(ORIGINS, x.origin) && list(x.parents, 0, 48, (p) => typeof p === 'string') && maybe(x.anomaly, ANOMALIES) && maybe(x.soldTo, CLIENT_IDS) &&
  [x.soldDay, x.soldPrice].every((v) => v === undefined || int(v, 0));
/** O dinheiro, o Balcão e a fila. */
function isTrade(s: Raw<GameState>): boolean {
  const today: Raw<DaySummary> = s?.today;
  return (
    int(s?.money, 0) && int(s?.debt, 0) && (s!.client === null || isVisit(s!.client, s!.unlocked)) && list(s!.visits, 0, 4, (v) => isVisit(v, s!.unlocked)) &&
    unique([...(s!.client ? [s!.client] : []), ...s!.visits].map((v: Visit) => v.client)) &&
    list(s!.queue, 0, 10_000, (o) => isQueued(o, s!.unlocked)) && list(s!.scrap, 0, SCRAP_MAX, (x) => isScrap(x, s!.unlocked)) && unique(s!.scrap.map((x: Scrap) => x.spot)) && list(s!.sales, 0, 12, isVector) && list(s!.met, 0, CLIENT_IDS.length, (id) => one(CLIENT_IDS, id)) && unique(s!.met) &&
    [today?.earned, today?.spent, today?.debtPaid, today?.sold, today?.bought].every((n) => int(n, 0)) && list(s!.lineageLedger, 0, 1_000_000, isRecord) && unique(s!.lineageLedger.map((r: LineageRecord) => r.id))
  );
}

const isRule = (x: Raw<Rule>) => one(ATTRS, x?.attr) && one(OPS, x!.op) && int(x!.value, ATTRS.indexOf(x!.attr) < 3 ? -100 : 0, 100);
const isOrder = (x: Raw<Order>) =>
  one(THEME_IDS, x?.theme) && int(x!.bonus, 1) && list(x!.modules, 3, 3, (m: Raw<OrderModule>) => int(m?.pay, 1) && typeof m!.done === 'boolean' && list(m!.rules, 2, 2, isRule));
/** As ofertas, a encomenda aberta e a nave. */
function isOffice(s: Raw<GameState>): boolean {
  if (!list(s?.offers, 0, 2, isOrder) || !int(s!.filled, 0) || !int(s!.repairs, 0, 3) || !list(s!.fitted, 0, 20, (n) => int(n, 0, 20)) || !unique(s!.fitted)) return false;
  const offers: Order[] = s!.offers, done = (o: Order) => o.modules.filter((m) => m.done).length;
  return offers.length !== 1 && unique(offers.map((o) => o.theme)) && offers.every((o) => !done(o)) && (s!.order === null || (isOrder(s!.order) && done(s!.order) < 3 && !offers.length));
}

export function isGameState(x: unknown): x is GameState {
  if (typeof x !== 'object' || x === null) return false;
  const s = x as Record<keyof GameState, any>;
  return (
    typeof s.id === 'string' && /^[\w-]{1,64}$/.test(s.id) && // sem ':', que separa a partida da cópia na chave do banco
    typeof s.name === 'string' && s.name.trim() !== '' && s.name.length <= NAME_MAX &&
    int(s.worldSeed, 0, U32) &&
    list(s.world, 4, 4, (v) => int(v, 0, U32)) &&
    int(s.day, 1) && isWorkshop(s) && int(s.opened, 0) && OBJECT_IDS.includes(s.unlocked) && (s.salvage === null || isSalvage(s.salvage, s.unlocked)) && isTrade(s) && isOffice(s)
  );
}
