import {
  ANOMALIES, BENCH, CHANNELS, type Conexao, DEFECTS, DIRECTIONS, FAILURE_IDS, FINISHES, FIXADOR_IDS, type GameState, type LinhagemComprimida, MATERIALS, MODIFIERS, NAME_MAX, type NomeRef, NUCLEI, OBJECT_IDS, ORIGINS, type Owned,
  PART_IDS, partsOf, type PecaFundida, type Placed, PREFIXES, type Salvage, SCARS, SCHOOLS, SUFFIXES, TREASURES,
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

/** Id ou nome inventado quebraria a tela, e número fora da faixa quebraria a conta. */
function isPart(x: Raw<PecaFundida>): boolean {
  if (typeof x !== 'object' || x === null) return false;
  const cell = (c: any) => `${c?.dx},${c?.dy}`, fused = x.blueprint_id === 'FUSED';
  return (
    (fused || x.blueprint_id === 'BAKED' || one(PART_IDS, x.blueprint_id)) && x.eh_fundida === fused && isName(x.nome) && one(SCHOOLS, x.escola) && int(x.valor_base, 1) &&
    list(x.atributos_base, 12, 12, () => true) && x.atributos_base.every((v: unknown, i: number) => real(v, i < 3 ? -100 : 0, 100)) &&
    x.atributos_base.filter((v: number) => v !== 0).length <= 3 &&
    list(x.forma_celulas, 1, 9, (c) => int(c?.dx, 0, 2) && int(c?.dy, 0, 2)) && unique(x.forma_celulas.map(cell)) &&
    list(x.sockets_locais, 1, 12, (s) => typeof s?.socket_id === 'string' && x.forma_celulas.some((c: any) => cell(c) === cell(s)) && one(DIRECTIONS, s.direcao) && list(s.canais_suportados, 0, 4, (c) => one(CHANNELS, c))) &&
    unique(x.sockets_locais.map((s: any) => s.socket_id)) &&
    list(x.tags_material, 0, 2, (t) => one(MATERIALS, t)) && list(x.defeitos, 0, 10_000, (d) => one(DEFECTS, d)) && isLineage(x.linhagem) &&
    (x.tesouro === undefined || (one(TREASURES, x.tesouro?.id) && typeof x.tesouro.revelado === 'boolean')) &&
    (x.pecas_consumidas_resumo === undefined || list(x.pecas_consumidas_resumo, 1, 6, (r) => isName(r?.nome) && one(ORIGINS, r.origem_principal))) &&
    (!fused || (one(FAILURE_IDS, x.reacao_falha_origem) && one(ANOMALIES, x.tag_anomalia) && real(x.volatilidade, 0, 100) && one(SCARS, x.cicatriz_visual_tipo)))
  );
}

/** Tudo o que a bancada cita existe. Sobreposição e alcance são do motor: a alavanca recusa e diz o motivo. */
function isWorkshop(s: Raw<GameState>): boolean {
  if (!int(s?.nextId, 1) || !list(s?.stock, 0, 10_000, (o: Raw<Owned>) => isPart(o?.peca) && int(o?.slot, 0) && int(o?.day, 1) && typeof o?.pinned === 'boolean')) return false;
  const stock: Owned[] = s!.stock, ids = stock.map((o) => o.peca.id), sockets = new Map(stock.map((o) => [o.peca.id, o.peca.sockets_locais.map((q) => q.socket_id)]));
  if (!unique(ids) || !unique(stock.map((o) => o.slot)) || !ids.every((id) => typeof id === 'string' && /^p\d{1,15}$/.test(id) && Number(id.slice(1)) < s!.nextId)) return false;
  if (!list(s!.bench, 0, BENCH.cols * BENCH.rows, (b: Raw<Placed>) => ids.includes(b?.id) && int(b?.x, 0, BENCH.cols - 1) && int(b?.y, 0, BENCH.rows - 1) && int(b?.turns, 0, 3))) return false;
  const bench: string[] = s!.bench.map((b: Placed) => b.id);
  const end = (id: string, socket: string) => bench.includes(id) && sockets.get(id)!.includes(socket);
  return (
    unique(bench) && list(s!.joints, 0, 10_000, (c: Raw<Conexao>) => end(c?.peca_a_id, c?.socket_a_id) && end(c?.peca_b_id, c?.socket_b_id) && c!.peca_a_id !== c!.peca_b_id && one(FINISHES, c?.tipo_acabamento)) &&
    unique(s!.joints.flatMap((c: Conexao) => [`${c.peca_a_id} ${c.socket_a_id}`, `${c.peca_b_id} ${c.socket_b_id}`]))
  );
}

/** Fixador e peça são do objeto aberto, e nada aparece duas vezes. Com as 4 peças fora, o objeto já não existe. */
function isSalvage(x: Raw<Salvage>, unlocked: number): boolean {
  if (x === null) return true;
  if (!OBJECT_IDS.includes(x?.object) || x!.object > unlocked) return false;
  const parts: readonly string[] = partsOf(x!.object), mine = (id: unknown) => one(FIXADOR_IDS, id) && parts.includes(`peca.${(id as string).slice(0, 2)}`);
  return (
    list(x!.loose, 0, FIXADOR_IDS.length, mine) && list(x!.stripped, 0, FIXADOR_IDS.length, mine) && unique([...x!.loose, ...x!.stripped]) &&
    list(x!.out, 0, 3, (id) => parts.includes(id)) && unique(x!.out) &&
    list(x!.marks, 0, FIXADOR_IDS.length + 1, (m) => parts.includes(m?.part) && one(DEFECTS, m.defect)) && typeof x!.found === 'boolean' && typeof x!.polished === 'boolean'
  );
}

export function isGameState(x: unknown): x is GameState {
  if (typeof x !== 'object' || x === null) return false;
  const s = x as Record<keyof GameState, any>;
  return (
    typeof s.id === 'string' && /^[\w-]{1,64}$/.test(s.id) && // sem ':', que separa a partida da cópia na chave do banco
    typeof s.name === 'string' && s.name.trim() !== '' && s.name.length <= NAME_MAX &&
    int(s.worldSeed, 0, U32) &&
    list(s.world, 4, 4, (v) => int(v, 0, U32)) &&
    int(s.day, 1) && isWorkshop(s) && int(s.opened, 0) && OBJECT_IDS.includes(s.unlocked) && isSalvage(s.salvage, s.unlocked)
  );
}
