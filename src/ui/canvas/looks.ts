// A cara de cada peça, em índices da paleta: o desenho dela (ou a chapa com miniaturas, se é criação), a geada, as cicatrizes e as tomadas. Regra: docs/regras/bancada/pixel-art.md
// Nada disso vai no save: a mesma peça dá sempre o mesmo desenho.
import { lay } from '../../engine/sim/grid.ts';
import { AT, type CicatrizId, type DefectId, type EscolaId, type Peca, type Turns, type VetorAtributos12D } from '../../engine/types/schema.ts';
import { ink, type MasterColor } from './palette.ts';
import { compose, shrink, type Sprite, turnSprite } from './sprites.ts';

const BLOCK = 32, CELL = 4, INK = ink('#0d1117');
/** Os desenhos de art/: `parts/01`, `objects/1`, `bench`. Quem enche é loadArt.ts, antes de o jogo aparecer. */
export const ART = new Map<string, Sprite>();

/** Cada letra é uma cor; ponto deixa como estava. As mesmas de arte/fontes/tela.py. */
const LETTERS: Record<string, number> = Object.fromEntries(Object.entries({
  A: '#0d1117', B: '#1b2430', D: '#2e3c4e', F: '#4a5d73', H: '#7890a8', J: '#aebfce', W: '#eef5fa', C: '#3a1f1a', E: '#7a3b24', G: '#c0623a', O: '#eb9a5a', e: '#6e4a1a', y: '#b3802b', Y: '#ffc93d', L: '#fff0b0',
  r: '#6e1a2a', R: '#c6322f', I: '#ff6a3a', m: '#1f3a2b', M: '#3f6b38', n: '#6fa84a', N: '#c3e46a', s: '#173a5c', S: '#2577b5', T: '#4cc3f0', U: '#bdf3ff', v: '#3a2a5e', V: '#7c52c8', Q: '#cfa6ff', X: '#c9577f',
} satisfies Record<string, MasterColor>).map(([k, c]) => [k, ink(c)]));
const drawn = (rows: string): Sprite => { const l = rows.split('|'); return { w: l[0].length, h: l.length, px: Uint8Array.from([...l.join('')].map((c) => LETTERS[c] ?? 0)) }; };

/** A marca que cada erro deixa. */
const MARKS: Record<DefectId, Sprite> = {
  SOLDA_TORTA: drawn('..CEE...|.CEGOEC.|CEAEEGEC|.CCEAEC.|...CC...'),
  PONTA_CHAMUSCADA: drawn('..AAA..|.AACAA.|AACICAA|.AACAA.|..AA...'),
  RISCO_LIXA: drawn('.....W..W|...W..W..|.W..W..W.|W..W..W..|..W..W...'),
  PARAFUSO_ESPANADO: drawn('.AAAA.|AJHFHA|AHAAFA|AFHAHA|AHFFDA|.AAAA.'),
  RISCO_CORTE: drawn('.......JA|.....JAA.|...JAAI..|.JAAI....|JAA......'),
  MANCHA_TEMPERA: drawn('..vVv..|.vVSVv.|vVSTSVv|.vVSVv.|..vVv..'),
  VALVULA_EMPENADA: drawn('RA....RA|.RA..RA.|..RRRA..|..RA.RA.|.RA...RA'),
  GAMBIARRA: drawn('SSTSSSSTSS|STSSSSTSSS|TSSSSTSSSS|SSSSTSSSST|sssssssssS'),
  CICATRIZ_NECROSADA: drawn('.v..v..v.|vvvvvvvvv|vXvXvXvXv|vvvvvvvvv|.v..v..v.'),
};
/** O que ficou por cima da peça que fundiu: o fundo da rachadura e a borda dela. */
const CRACKS: Record<CicatrizId, [MasterColor, MasterColor]> = { VITRIFICADO: ['#bdf3ff', '#4cc3f0'], CRISTALIZADO: ['#cfa6ff', '#7c52c8'], MUTANTE: ['#c3e46a', '#3f6b38'], COLAPSADO: ['#0d1117', '#7c52c8'], ESTILHACADO: ['#0d1117', '#eef5fa'] };
/** A chapa de uma criação, na cor da escola: contorno do fundo, meio, luz. */
const METAL: Record<EscolaId, [MasterColor, MasterColor, MasterColor]> = { INDUSTRIAL: ['#2e3c4e', '#4a5d73', '#aebfce'], ORGANICA: ['#1f3a2b', '#3f6b38', '#c3e46a'], ALIENIGENA: ['#4a5d73', '#aebfce', '#eef5fa'], ANCESTRAL: ['#6e4a1a', '#b3802b', '#fff0b0'], PIRATA: ['#3a1f1a', '#7a3b24', '#eb9a5a'] };
/** Criação dentro de criação. */
const GEAR = drawn('..AAAA..|.AYAAYA.|AYYYYYYA|AAYAAYAA|AAYAAyAA|AyyyyyyA|.AyAAyA.|..AAAA..');

/** Sorteio fixo de 0 a 1 para um ponto: a mesma peça dá sempre o mesmo desenho. */
export const grain = (a: number, b: number) => { let n = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 2 ** 32; };
const at = (s: Sprite, x: number, y: number) => (x >= 0 && y >= 0 && x < s.w && y < s.h ? s.px[y * s.w + x] : 0);
const box = (s: Sprite, x: number, y: number, w: number, h: number, c: number) => { for (let j = y; j < y + h; j++) s.px.fill(c, j * s.w + x, j * s.w + x + w); };
/** Sem a margem vazia: a miniatura aproveita o espaço todo. */
function trimmed(s: Sprite): Sprite {
  const xs: number[] = [], ys: number[] = [];
  s.px.forEach((c, i) => c && (xs.push(i % s.w), ys.push(Math.floor(i / s.w))));
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return compose(Math.max(...xs) - x + 1, Math.max(...ys) - y + 1, [{ sprite: s, x: -x, y: -y }]);
}

/** Nível tecnológico em três faixas: a etiqueta as diz por extenso, e a chapa de uma criação as mostra. */
export const techBand = (level: number): 'low' | 'middle' | 'high' => (level <= 34 ? 'low' : level <= 69 ? 'middle' : 'high');
/** Peça esgotada: cada cor viva cai para a apagada da mesma família. */
const FADED: Uint8Array = (() => {
  const to = Uint8Array.from({ length: 256 }, (_, i) => i), pairs: [MasterColor, MasterColor][] = [['#fff0b0', '#b3802b'], ['#ffc93d', '#6e4a1a'], ['#ff6a3a', '#7a3b24'], ['#eb9a5a', '#c0623a'], ['#c6322f', '#6e1a2a'], ['#eef5fa', '#aebfce'], ['#bdf3ff', '#7890a8'], ['#4cc3f0', '#4a5d73'], ['#2577b5', '#173a5c'], ['#c3e46a', '#3f6b38'], ['#6fa84a', '#1f3a2b'], ['#cfa6ff', '#7c52c8'], ['#7c52c8', '#3a2a5e'], ['#c9577f', '#6e1a2a']];
  for (const [a, b] of pairs) to[ink(a)] = ink(b);
  return to;
})();

/** Uma chapa com o rebaixo onde ficam as peças usadas, em miniatura. Também é o que aparece se um PNG faltar. */
function plate(peca: Peca, w: number, h: number): Sprite {
  const s: Sprite = { w, h, px: new Uint8Array(w * h) }, [dark, middle, light] = METAL[peca.escola].map(ink), used = peca.pecas_consumidas_resumo ?? [];
  box(s, 3, 2, w - 6, h - 4, INK); box(s, 2, 3, w - 4, h - 6, INK);
  box(s, 3, 3, w - 6, h - 6, dark); box(s, 3, 3, w - 7, h - 7, light); box(s, 4, 4, w - 8, h - 8, middle);
  // Tecnologia baixa: rebites nos cantos e remendo. Média: pintada, com uma faixa. Alta: lisa, com um fio de luz.
  const band = techBand(peca.tecnologia);
  if (band === 'low') for (const [x, y] of [[4, 4], [w - 6, 4], [4, h - 6], [w - 6, h - 6]]) { box(s, x, y, 2, 2, INK); box(s, x, y, 1, 1, light); }
  if (band === 'high') { box(s, 4, 4, w - 8, h - 8, light); box(s, w >> 2, 3, w >> 1, 1, ink('#4cc3f0')); box(s, w >> 2, h - 4, w >> 1, 1, ink('#4cc3f0')); }
  box(s, 5, 5, w - 10, h - 10, INK); box(s, 6, 6, w - 11, h - 11, ink('#1b2430'));
  const room = [w - 12, h - 12], fit = (cols: number) => Math.min(Math.floor((room[0] + 1) / cols) - 1, Math.floor((room[1] + 1) / Math.ceil(used.length / cols)) - 1);
  const cols = [1, 2, 3, 4, 5, 6].slice(0, used.length).reduce((a, b) => (fit(b) > fit(a) ? b : a), 1), size = fit(cols), rows = Math.ceil(used.length / cols);
  return compose(w, h, [{ sprite: s, x: 0, y: 0 }, ...used.map(({ nome }, i) => {
    const art = nome.tipo === 'chave' ? ART.get(`parts/${nome.chave.slice(5)}`) : undefined, full = art ? trimmed(art) : GEAR, k = Math.min(1, size / Math.max(full.w, full.h));
    const sprite = k < 1 ? shrink(full, Math.max(1, Math.round(full.w * k)), Math.max(1, Math.round(full.h * k))) : full;
    const slot = (n: number, count: number, whole: number) => Math.floor((whole * (n + 0.5)) / count);
    return { sprite, x: 6 + slot(i % cols, cols, room[0]) - (sprite.w >> 1), y: 6 + slot(Math.floor(i / cols), rows, room[1]) - (sprite.h >> 1) };
  })]);
}

/** Rachaduras do meio para fora. */
function crack(s: Sprite, [deep, lip]: readonly number[]) {
  const path: [number, number][] = [];
  for (let arm = 0; arm < 5; arm++) {
    let x = s.w / 2, y = s.h / 2, a = (arm + grain(arm, 5) * 0.6) * ((2 * Math.PI) / 5);
    for (let i = 0; i < Math.max(s.w, s.h) / 2; i++) { path.push([Math.round(x), Math.round(y)]); if (i % 4 === 3) a += (grain(arm, i) - 0.5) * 1.8; x += Math.cos(a); y += Math.sin(a); }
  }
  const put = (x: number, y: number, c: number) => { const here = at(s, x, y); if (here && here !== INK) s.px[y * s.w + x] = c; };
  for (const [x, y] of path) { put(x + 1, y, lip); put(x, y + 1, lip); }
  for (const [x, y] of path) if (at(s, x, y)) s.px[y * s.w + x] = deep;
}

/** A marca `n` da peça. De 60 lugares sorteados, vale aquele em que mais dela cai no corpo: peça vazada tem pouco onde marcar. */
function scar(s: Sprite, mark: Sprite, n: number) {
  const dots = [...mark.px].flatMap((c, i) => (c ? [{ c, x: i % mark.w, y: Math.floor(i / mark.w) }] : [])), body = (x: number, y: number) => { const c = at(s, x, y); return c !== 0 && c !== INK; };
  let best = -1, left = 0, top = 0;
  for (let i = 0; i < 60; i++) {
    const x = Math.floor(grain(n, i) * (s.w - mark.w)), y = Math.floor(grain(i, n + 60) * (s.h - mark.h)), on = dots.filter((d) => body(x + d.x, y + d.y)).length;
    if (on > best) [best, left, top] = [on, x, y];
  }
  for (const d of dots) if (at(s, left + d.x, top + d.y)) s.px[(top + d.y) * s.w + left + d.x] = d.c;
}

/** Gelo nas bordas, em 3 faixas. */
function frost(s: Sprite, temp: number) {
  const level = temp <= -75 ? 3 : temp <= -40 ? 2 : temp <= -15 ? 1 : 0, from = s.px.slice(), empty = (x: number, y: number) => !(x >= 0 && y >= 0 && x < s.w && y < s.h && from[y * s.w + x]);
  if (level) for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const c = from[y * s.w + x], near = [1, 2, 3].findIndex((d) => empty(x - d, y) || empty(x + d, y) || empty(x, y - d) || empty(x, y + d));
    if (c && c !== INK && near >= 0 && near <= level && grain(x >> 1, y >> 1) < [0, 0.22, 0.36, 0.55][level] - near * 0.05) s.px[y * s.w + x] = ink((x + y) % 3 ? '#bdf3ff' : '#eef5fa');
  }
}

/** O corte de cada tomada, da luz para a sombra, e onde começa cada pino ao longo da borda. */
const PLUGS = { energy: { tones: 'LYy', starts: [10, 19] }, fluid: { tones: 'UTTTSSSs', starts: [12] }, plain: { tones: 'JHHFFD', starts: [13] } } as const;
/** Tomadas: da borda do bloco até o corpo da peça, para duas peças se tocarem mesmo com a margem. Energia são dois pinos; fluido, um cano largo; comum, um engate de aço. */
function plug(s: Sprite, peca: Peca, turns: Turns) {
  const from = { ...s, px: s.px.slice() };
  for (const q of lay({ peca, grid_x: 0, grid_y: 0, rotacao_graus: (turns * 90) as 0 | 90 | 180 | 270 }).sockets) {
    const { tones, starts } = PLUGS[q.canais_suportados.includes('ENERGIA') ? 'energy' : q.canais_suportados.includes('FLUIDO') ? 'fluid' : 'plain'], x = q.x * BLOCK, y = q.y * BLOCK, far = BLOCK - 1;
    for (const start of starts) for (let i = -1; i <= tones.length; i++) for (let d = 0, a = start + i, rim = false; d < BLOCK / 2; d++) {
      const [px, py] = q.direcao === 'N' ? [x + a, y + d] : q.direcao === 'S' ? [x + a, y + far - d] : q.direcao === 'O' ? [x + d, y + a] : [x + far - d, y + a], here = at(from, px, py);
      if (here && (rim || here !== INK)) break; // chegou ao corpo; o contorno dele, de 1 px, a tomada atravessa
      rim = here === INK;
      s.px[py * s.w + px] = LETTERS[tones[i]] ?? INK;
    }
  }
}

/** O que a vida da peça deixou por cima do desenho. Muda `s`. */
function finish(s: Sprite, peca: Peca): Sprite {
  if (peca.esgotada) s.px.forEach((c, i) => (s.px[i] = FADED[c]));
  frost(s, peca.atributos_base[AT.temp]);
  if (peca.eh_fundida) crack(s, CRACKS[peca.cicatriz_visual_tipo].map(ink));
  peca.defeitos.slice(0, 12).forEach((d, i) => scar(s, MARKS[d], i));
  return s;
}

/** Guarda o que já foi montado. `inside()` devolve uma peça nova a cada quadro, então a chave é o conteúdo, e não o objeto. */
const looks = new Map<string, Sprite>();
export function kept<T>(store: Map<string, T>, key: string, make: () => T): T {
  let found = store.get(key);
  if (found === undefined) { if (store.size > 800) store.clear(); store.set(key, (found = make())); }
  return found;
}
export const keyOf = (p: Peca) => [p.blueprint_id, p.escola, p.atributos_base[AT.temp], p.defeitos.join(), p.eh_fundida ? p.cicatriz_visual_tipo : '', p.forma_celulas.length, p.esgotada ? 'faded' : '', techBand(p.tecnologia), p.pecas_consumidas_resumo ? JSON.stringify([p.forma_celulas, p.pecas_consumidas_resumo]) : '', ART.size].join('|');

/** A peça já girada. `plugs`: com as tomadas, como na bancada; sem, como no chassi. */
export const lookOf = (peca: Peca, turns: Turns, plugs: boolean): Sprite => kept(looks, `${keyOf(peca)}|${turns}|${plugs}`, () => {
  const w = Math.max(...peca.forma_celulas.map((c) => c.dx + 1)) * BLOCK, h = Math.max(...peca.forma_celulas.map((c) => c.dy + 1)) * BLOCK, art = ART.get(`parts/${peca.blueprint_id.slice(5)}`);
  const s = art ? { ...art, px: art.px.slice() } : plate(peca, w, h);
  const done = turnSprite(finish(s, peca), turns);
  if (plugs) plug(done, peca, turns);
  return done;
});
/** Para a prateleira: 32 px no lado maior. A de 1 bloco fica no tamanho natural. */
export const iconOf = (peca: Peca): Sprite => kept(looks, `${keyOf(peca)}|icon`, () => {
  if (!peca.blueprint_id.startsWith('peca.')) return finish(plate(peca, BLOCK, BLOCK), peca); // reduzir a chapa reduziria as miniaturas duas vezes
  const s = lookOf(peca, 0, true), k = BLOCK / Math.max(s.w, s.h);
  return k === 1 ? s : shrink(s, Math.round(s.w * k), Math.round(s.h * k));
});

/** As cores que pulsam com o atributo forte: 6 passos, 12 por segundo, sem cor no meio do caminho. Duas voltas por segundo: abaixo do limite de 3 clarões. */
const RINGS: [keyof typeof AT, MasterColor, MasterColor[]][] = [
  ['temp', '#ff6a3a', ['#ff6a3a', '#ff6a3a', '#eb9a5a', '#ffc93d', '#ffc93d', '#eb9a5a']],
  ['energia', '#4cc3f0', ['#4cc3f0', '#4cc3f0', '#bdf3ff', '#eef5fa', '#eef5fa', '#bdf3ff']],
  ['vivo', '#c9577f', ['#c9577f', '#c9577f', '#c9577f', '#c6322f', '#c6322f', '#c9577f']],
];
/** Que cores trocar agora, como `de>para`; vazio se nada pulsa. */
export const swapAt = (attrs: VetorAtributos12D, time: number): string =>
  RINGS.filter(([a, color, ring]) => attrs[AT[a]] >= 40 && ring[Math.floor((time * 12) / 1000) % 6] !== color).map(([, color, ring]) => `${ink(color)}>${ink(ring[Math.floor((time * 12) / 1000) % 6])}`).join();

/** De que casas da simulação sai o fogo: onde o desenho está em brasa. Peça quente sem brasa solta do meio, porque pela borda a chama nasceria na casa de cima. Vazio: não é fogo. */
export function ventsOf(peca: Peca, turns: Turns): { x: number; y: number }[] {
  const s = lookOf(peca, turns, false), hot = new Map<string, number>(), ember = ink('#ff6a3a');
  s.px.forEach((c, i) => { if (c === ember) { const key = `${Math.floor((i % s.w) / CELL)},${Math.floor(i / s.w / CELL)}`; hot.set(key, (hot.get(key) ?? 0) + 1); } });
  if (!hot.size) return peca.atributos_base[AT.temp] >= 40 && peca.atributos_base[AT.umidade] < 40 ? [-1, 0].map((d) => ({ x: s.w / CELL / 2 + d, y: s.h / CELL / 2 - 1 })) : [];
  const [x, y] = [...hot].reduce((a, b) => (b[1] > a[1] ? b : a))[0].split(',').map(Number);
  return [-1, 0, 1].map((d) => ({ x: x + d, y })).filter((v) => hot.has(`${v.x},${v.y}`));
}
