// Monta por texto e imprime o laudo: a ferramenta de ajuste do motor.
//   npm run ligar                                                as 24 peças
//   npm run ligar -- 11 14 18                                    o melhor arranjo (todos, até 3 peças; 2000 sorteados acima disso)
//   npm run ligar -- 1@2,0 2@1,0 9@4,0r90 --junta 1-2=torta      coluna e linha na bancada, giro e acabamento
//   npm run ligar -- --sortear 3                                 3000 montagens ao acaso, para vigiar os números
// --en escreve em inglês.
import { facingJoints, lay, problem } from '../src/engine/sim/grid.ts';
import { powerOn } from '../src/engine/sim/workbench.ts';
import { ATTRS, BENCH, type FuncaoEmergente, type Montagem, type Peca, type Posicionada, type Resultado, type TipoAcabamento } from '../src/engine/types/schema.ts';
import { en } from '../src/i18n/en.ts';
import type { Dict, Lang } from '../src/i18n/index.ts';
import { writeName } from '../src/i18n/names.ts';
import { ptBR } from '../src/i18n/pt-BR.ts';
import { arrangements, part, randomArrangement, randomBuild, stream } from './arrangements.ts';

const FINISH: Record<string, TipoAcabamento> = { limpa: 'SOLDA_LIMPA', torta: 'SOLDA_TORTA', espanada: 'PARAFUSO_ESPANADO', gambiarra: 'GAMBIARRA' };
const DRAWS = 3000, TRIES = 2000;
const print = (...lines: string[]) => console.log(lines.join('\n'));
function stop(text: string): never {
  console.error(text);
  process.exit(1);
}

const args = process.argv.slice(2), lang: Lang = args.includes('--en') ? 'en' : 'pt-BR', t: Dict = lang === 'en' ? en : ptBR;
const number = (x: number, digits = 2) => new Intl.NumberFormat(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(x);
const percent = (x: number, total: number) => `${number((100 * x) / Math.max(1, total), 1)}%`;
const attributes = (v: readonly number[], min = 1) => ATTRS.map((a, i) => ({ a, x: Math.round(v[i]) })).filter(({ x }) => Math.abs(x) >= min).map(({ a, x }) => `${t.attributes[a]} ${x}`).join(', ');
const label = (p: Peca) => `${Number(p.id.slice(1))} ${writeName(p.nome, lang)}`;
const list = (l: string[]) => l.join(', ') || '—';

const pieces: { n: number; at?: Omit<Posicionada, 'peca'> }[] = [], finishes = new Map<string, TipoAcabamento>();
const pair = (a: number, b: number) => [a, b].sort((x, y) => x - y).join('-');
let draw = 0;
const pieceNumber = (text: string) => { const n = Number(text); return n >= 1 && n <= 24 ? n : stop(`Não existe a peça ${text}. São de 1 a 24.`); };
for (let i = 0; i < args.length; i++) {
  const arg = args[i], piece = /^(\d+)(?:@(\d+),(\d+)(?:r(0|90|180|270))?)?$/.exec(arg);
  if (arg === '--en') continue;
  if (arg === '--sortear') {
    draw = Number(args[++i]);
    if (!Number.isInteger(draw) || draw < 1 || draw > 8) stop('Use --sortear com 1 a 8 peças. Ex.: --sortear 3');
  } else if (arg === '--junta') {
    const joint = /^(\d+)-(\d+)=(\w+)$/.exec(args[++i] ?? '');
    if (!joint || !Object.hasOwn(FINISH, joint[3])) stop(`Use --junta 1-2=torta. Acabamentos: ${Object.keys(FINISH).join(', ')}.`);
    finishes.set(pair(pieceNumber(joint[1]), pieceNumber(joint[2])), FINISH[joint[3]]);
  } else if (piece) {
    const n = pieceNumber(piece[1]);
    if (pieces.some((p) => p.n === n)) stop(`A peça ${n} aparece duas vezes.`);
    pieces.push({ n, at: piece[2] ? { grid_x: Number(piece[2]), grid_y: Number(piece[3]), rotacao_graus: Number(piece[4] ?? 0) as Posicionada['rotacao_graus'] } : undefined });
  } else stop(`Não entendi "${arg}". Ex.: 11 14 18, ou 1@2,0 2@1,0 9@4,0r90 --junta 1-2=torta`);
}

const id = (p: Peca) => Number(p.id.slice(1));
const build = (pecas: Posicionada[]): Montagem => ({ pecas_posicionadas: pecas, conexoes: facingJoints(pecas, (a, b) => finishes.get(pair(id(a), id(b))) ?? 'SOLDA_LIMPA') });
const turnOn = (m: Montagem) => powerOn(m, 'nova');
const ratio = (r: Resultado) => (r.avaliacao ? r.avaliacao.preco_final_creditos / r.avaliacao.valor_base_bruto : 0);

function report(m: Montagem, r: Resultado) {
  const grid = Array.from({ length: BENCH.rows }, () => Array<string>(BENCH.cols).fill(' ·'));
  for (const q of m.pecas_posicionadas) for (const c of lay(q).cells) grid[c.y][c.x] = String(id(q.peca)).padStart(2);
  print('', ...grid.map((row) => `  ${row.join(' ')}`), '');
  const { report: w } = t, a = r.avaliacao;
  const head = r.falha ? w.fusedBy(`${r.falha} ${t.reactions[r.falha]}`) : t.status[r.status_simulacao];
  print(writeName(r.peca.nome, lang), `${head} · ${w.ticks(r.ticks_ate_resolucao)} · ${w.instability(number(r.instabilidade_final, 0))} (${r.historico_instabilidade.map((x) => Math.round(x)).join(' ')})`, '');
  if (!a) {
    print(`${w.newPart}: ${attributes(r.peca.atributos_base)} · ${w.credits(number(r.peca.valor_base, 0))}`, `${w.loose}: ${list(r.soltas.map(label))}`);
    return;
  }
  const names = [a.funcao_primaria, ...a.funcoes_secundarias].map((f: FuncaoEmergente) => t.functions[f]), loose = m.pecas_posicionadas.map((q) => q.peca).filter((p) => a.pecas_ociosas_ids.includes(p.id));
  print(
    `${w.functions}: ${names.join(', ')} (${number(a.score_funcao_primaria)})`,
    `${w.vector}: ${attributes(r.vetor_resultante, 15)}`,
    `${w.reactions}: ${list(a.bonus_reacoes.map((b) => `${b.reacao_id} ${t.reactions[b.reacao_id]} +${number(b.bonus)}`))}`,
    `${w.conflicts}: ${list(a.conflitos.map((c) => `${t.conflicts[c.conflito_id]} -${number(c.desconto)}`))}`,
    `${w.idle}: ${list(loose.map(label))}`,
    `${w.defects}: ${list(a.defeitos.map((d) => t.defects[d]))}`,
    '',
    `${w.baseValue}: ${w.credits(number(a.valor_base_bruto, 0))}${a.valor_base_efetivo < a.valor_base_bruto ? ` → ${w.credits(number(a.valor_base_efetivo, 0))}` : ''}`,
    ...(Object.keys(w.factors) as (keyof typeof w.factors)[]).map((k) => `  × ${number(a.multiplicadores[k])}  ${w.factors[k]}`),
    `${w.price}: ${w.credits(number(a.preco_final_creditos))} (${w.times(number(ratio(r)))})`,
  );
}

/** Quantas fundem e por quê, e a faixa de preço das que não fundem. */
function summary(l: Resultado[]) {
  const fused = l.filter((r) => r.falha), ok = l.filter((r) => !r.falha).map(ratio).sort((a, b) => a - b), causes = [...new Set(fused.map((r) => r.falha!))].sort();
  const why = causes.map((c) => `${c} ${fused.filter((r) => r.falha === c).length}`).join(', '), [middle, min, max] = [ok[ok.length >> 1], ok[0], ok.at(-1)!].map((x) => number(x));
  // Só o laudo é texto do jogo; este resumo é da ferramenta.
  const w = lang === 'en' ? ['builds', 'fuse', 'price ÷ base value: median', 'from', 'to'] : ['montagens', 'fundem', 'preço ÷ valor-base: mediana', 'de', 'a'];
  print(`${l.length} ${w[0]} · ${percent(fused.length, l.length)} ${w[1]}${why && ` (${why})`}`);
  if (ok.length) print(`${w[2]} ${middle}, ${w[3]} ${min} ${w[4]} ${max}`);
}

if (draw) {
  const rng = stream(`draw|${draw}`), all = Array.from({ length: DRAWS }, () => turnOn(build(randomBuild(draw, rng)))), ok = all.filter((r) => r.avaliacao);
  summary(all);
  print('', ...(Object.keys(t.functions) as FuncaoEmergente[]).map((f) => ({ f, n: ok.filter((r) => r.avaliacao!.funcao_primaria === f).length })).sort((a, b) => b.n - a.n).map(({ f, n }) => `${percent(n, ok.length).padStart(7)}  ${t.functions[f]}`));
} else if (!pieces.length) {
  if (finishes.size) stop('Diga também as peças. Ex.: 1 2 9 --junta 1-2=torta');
  for (let n = 1; n <= 24; n++) {
    const p = part(n), { cells } = lay({ peca: p, grid_x: 0, grid_y: 0, rotacao_graus: 0 }), size = `${cells.at(-1)!.x + 1}×${cells.at(-1)!.y + 1}`;
    const sockets = p.sockets_locais.map((s) => s.socket_id + (s.canais_suportados.includes('ENERGIA') ? 'E' : s.canais_suportados.includes('FLUIDO') ? 'F' : '')).join(' ');
    print(`${String(n).padStart(2)} ${writeName(p.nome, lang).padEnd(35)} ${size}  ${sockets.padEnd(19)} ${String(p.valor_base).padStart(3)} cr  ${attributes(p.atributos_base)}`);
  }
} else if (pieces.every((p) => p.at)) {
  const m = build(pieces.map(({ n, at }) => ({ peca: part(n), ...at! }))), wrong = problem(m);
  if (wrong) stop(t.invalid[wrong]);
  report(m, turnOn(m));
} else if (pieces.some((p) => p.at)) stop('Dê a posição de todas as peças, ou de nenhuma.');
else {
  const ids = pieces.map((p) => p.n), rng = stream(ids.join());
  const all = ids.length <= 3 ? arrangements(ids) : Array.from({ length: TRIES }, () => randomArrangement(ids.map(part), rng)).filter((x) => x !== null);
  if (!all.length) stop('Nenhum arranjo dessas peças cabe na bancada.');
  const done = all.map((pecas) => { const m = build(pecas); return { m, r: turnOn(m) }; });
  const best = done.reduce((a, b) => (ratio(b.r) > ratio(a.r) ? b : a));
  report(best.m, best.r);
  print('');
  summary(done.map((d) => d.r));
}
