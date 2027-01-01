// Prova dos números da etapa 1 e gabarito do motor (test/oracle.test.ts). Não é código do jogo.
// Uso: node docs/etapas/etapa1/conferir.mjs. Importado, só entrega as funções: não roda as conferências.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// ───────── Conta só com + - × ÷ (P3) ─────────
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function tanhDet(x) {
  const y = clamp(x, -10, 10) / 32;
  let t = (y * (15 + y * y)) / (15 + 6 * y * y);
  for (let i = 0; i < 5; i++) t = (2 * t) / (1 + t * t);
  return t;
}
export function sqrtDet(x) {
  if (x <= 0) return 0;
  let g = Math.max(1, x);
  for (let i = 0; i < 32; i++) {
    const n = (g + x / g) / 2;
    if (n === g) break;
    g = n;
  }
  return g;
}
export function powInt(b, n) {
  let r = 1;
  for (let i = 0; i < n; i++) r *= b;
  return r;
}
const soma = (l) => l.reduce((s, x) => s + x, 0);
const dot = (a, b) => soma(a.map((x, i) => x * b[i]));

// ───────── Atributos e canais ─────────
const ATR = ['temp', 'energia', 'gravidade', 'radiacao', 'umidade', 'fumaca', 'barulho', 'brilho', 'magnetismo', 'vibracao', 'fedor', 'vivo'];
const IX = Object.fromEntries(ATR.map((a, i) => [a, i]));
const { temp: TE, energia: EN, gravidade: GR, radiacao: RA, umidade: UM, vibracao: VI, barulho: BA } = IX;
const vetor = (o) => ATR.map((a) => o[a] ?? 0);
const LAMBDA = [0.4, null, 0.2, 0.2, 0.65, 0.65, 0.2, 0.2, 0.4, null, 0.65, 0.4];
const CONDUZ = { [EN]: 0.4, [TE]: 0.3, [VI]: 0.25, [UM]: 0.25 };
const CANAIS = [EN, TE, VI, UM];
const CRITICOS = [TE, EN, GR, RA, VI];
const EFIC = { SOLDA_LIMPA: 1, PARAFUSO_ESPANADO: 0.8, SOLDA_TORTA: 0.75, GAMBIARRA: 0.65 };
const PESO_DEFEITO = {
  SOLDA_TORTA: 0.06, PONTA_CHAMUSCADA: 0.06, RISCO_LIXA: 0.06,
  PARAFUSO_ESPANADO: 0.08, RISCO_CORTE: 0.08, MANCHA_TEMPERA: 0.08, VALVULA_EMPENADA: 0.08,
  GAMBIARRA: 0.12, CICATRIZ_NECROSADA: 0.12,
};
const ALFA = 0.38, EPS = 0.25, T_MAX = 20, R_MAX = 5;

// ───────── As 24 peças, lidas do catálogo ─────────
const md = readFileSync(new URL('../../regras/conteudo/catalogo-pecas.md', import.meta.url), 'utf8');
const NOME_ATR = { Temperatura: 'temp', Energia: 'energia', Gravidade: 'gravidade', Radiação: 'radiacao', Umidade: 'umidade', Fumaça: 'fumaca', Barulho: 'barulho', Brilho: 'brilho', Magnetismo: 'magnetismo', Vibração: 'vibracao', Fedor: 'fedor', Vivo: 'vivo' };
export const PECAS = {};
for (const linha of md.split('\n')) {
  const c = linha.split('|').map((x) => x.trim());
  const atr = c[1]?.match(/^(\d+)\. /);
  if (atr) {
    const v = {};
    for (const p of c[3].split(', ')) {
      const [nome, valor] = p.split(' ');
      assert(NOME_ATR[nome], `atributo desconhecido: ${nome}`);
      v[NOME_ATR[nome]] = Number(valor);
    }
    PECAS[+atr[1]] = { uid: `p${atr[1].padStart(2, '0')}`, nome: c[1], escola: c[2], base: vetor(v), defeitos: [] };
  } else if (/^\d+$/.test(c[1] ?? '') && /^\d+×\d+$/.test(c[4] ?? '')) {
    const [w, h] = c[4].split('×').map(Number);
    Object.assign(PECAS[+c[1]], {
      valor: Number(c[3]), w, h, origens: [c[6].replaceAll('`', '')], tag: c[7].replaceAll('`', ''), nivel: Number(c[8]),
      sockets: c[5].split(' ').map((s) => ({ d: s[0], x: +s[1], y: +s[2], canal: s[3] ?? '' })),
    });
  }
}

// ───────── Reações ─────────
const c = (a, sinal, min, max) => ({ a: IX[a], sinal, min, max });
const util = (id, conds, bonus, tags, { soma: s = {}, fator = {}, tira = {}, alivio = 0 } = {}) =>
  ({ id, conds, bonus, tags, alivio, soma: Object.entries(s).map(([a, v]) => [IX[a], v]), fator: Object.entries(fator).map(([a, v]) => [IX[a], v]), tira: Object.entries(tira).map(([a, v]) => [IX[a], v]) });
const REF = 'REFRIGERACAO', ILU = 'ILUMINACAO', GER = 'GERADOR_ENERGIA', PRO = 'PROPULSOR', MUS = 'MUSICA_ALERTA', ARM = 'ARMA_IMPROVISADA', BIO = 'BIOCULTIVO_SUPORTE', ART = 'ARTE_BIZARRA';
const UTEIS = [
  util('R01', [[c('temp', 1, 45)], [c('temp', -1, 15), c('energia', 1, 20)]], 0.2, [GER], { soma: { energia: 25 }, fator: { temp: 0.15 } }),
  util('R02', [[c('temp', 1, 45)], [c('umidade', 1, 40)]], 0.18, [PRO], { soma: { gravidade: -35, fumaca: 20, barulho: 15 } }),
  util('R03', [[c('temp', -1, 45)], [c('magnetismo', 1, 40)]], 0.22, [REF], { soma: { energia: 20 } }),
  util('R04', [[c('magnetismo', 1, 40)], [c('vibracao', 1, 40)]], 0.2, [GER], { soma: { energia: 30 }, fator: { vibracao: 0.2 } }),
  util('R05', [[c('radiacao', 1, 40, 74)], [c('temp', 1, 25), c('energia', 1, 20)]], 0.24, [GER], { soma: { energia: 35 }, alivio: 10 }),
  util('R06', [[c('vivo', 1, 40)], [c('umidade', 1, 35), c('brilho', 1, 25)]], 0.16, [ILU, BIO, ART], { soma: { brilho: 35 }, tira: { fedor: 15 } }),
  util('R07', [[c('vivo', 1, 45)], [c('fedor', 1, 40)]], 0.18, [GER], { soma: { energia: 25, temp: 15 } }),
  util('R08', [[c('brilho', 1, 50)], [c('energia', 1, 35)]], 0.2, [ILU], { soma: { brilho: 25 }, fator: { fumaca: 0.25 } }),
  util('R09', [[c('barulho', 1, 45, 84.999)], [c('vibracao', 1, 40)]], 0.22, [MUS, ART], { fator: { vibracao: 0.1 } }),
  util('R10', [[c('temp', -1, 40)], [c('umidade', 1, 35), c('fumaca', 1, 25)]], 0.2, [REF, BIO], { soma: { umidade: 20 }, tira: { fumaca: 15 } }),
  util('R11', [[c('magnetismo', 1, 45)], [c('gravidade', -1, 40)], [c('energia', 1, 40)]], 0.24, [ARM, PRO], { soma: { gravidade: -20, barulho: 15 } }),
  util('R12', [[c('magnetismo', 1, 40)], [c('fumaca', 1, 35), c('fedor', 1, 35)]], 0.18, [BIO], { fator: { fumaca: 0.4, fedor: 0.4 } }),
  util('R13', [[c('gravidade', 1, 35)], [c('vibracao', 1, 30)]], 0.16, [], { tira: { vibracao: 30 }, alivio: 20 }),
  util('R14', [[c('vivo', 1, 45)], [c('umidade', 1, 45)], [c('temp', 1, 15, 45)]], 0.2, [BIO], { soma: { vivo: 20 }, alivio: 15 }),
  util('R15', [[c('brilho', 1, 50)], [c('fumaca', 1, 35)], [c('gravidade', -1, 35)]], 0.25, [ART]),
  util('R26', [[c('gravidade', 1, 40)], [c('fumaca', 1, 35)]], 0.18, [ART], { soma: { fumaca: 15 } }),
];
const falha = (id, conds, atributos, volatilidade, cicatriz) => ({ id, falha: true, conds, atributos: Object.entries(atributos).map(([a, v]) => [IX[a], v]), volatilidade, cicatriz });
const FALHAS = [
  falha('R16', [[c('temp', 1, 80)], [c('energia', 1, 75)]], { temp: 78, energia: 72, brilho: 48 }, 30, 'VITRIFICADO'),
  falha('R17', [[c('energia', 1, 70)], [c('umidade', 1, 65)]], { energia: 68, barulho: 58, fumaca: 45 }, 25, 'CRISTALIZADO'),
  falha('R18', [[c('temp', 1, 70)], [c('temp', -1, 70)]], { temp: 65, brilho: 66, vibracao: 45 }, 25, 'ESTILHACADO'),
  falha('R19', [[c('radiacao', 1, 75)], [c('vivo', 1, 65)]], { vivo: 82, radiacao: 68, brilho: 55 }, 35, 'MUTANTE'),
  falha('R20', [[c('gravidade', 1, 75)], [c('gravidade', -1, 75), c('energia', 1, 80)]], { gravidade: 85, brilho: 45, vibracao: 50 }, 50, 'COLAPSADO'),
  falha('R21', [[c('vivo', 1, 65)], [c('energia', -1, 60)], [c('fedor', 1, 60)]], { vivo: 78, fedor: 75, energia: -55 }, 35, 'MUTANTE'),
  falha('R22', [[c('temp', 1, 75)], [c('fumaca', 1, 75)], [c('fedor', 1, 40)]], { fumaca: 84, temp: 62, fedor: 55 }, 20, 'VITRIFICADO'),
  falha('R23', [[c('barulho', 1, 80)], [c('vibracao', 1, 80)]], { barulho: 85, vibracao: 74, gravidade: -35 }, 30, 'ESTILHACADO'),
  falha('R24', [[c('radiacao', 1, 70)], [c('magnetismo', 1, 75)], [c('energia', 1, 60)]], { magnetismo: 84, radiacao: 65, energia: -50 }, 40, 'CRISTALIZADO'),
  falha('R25', [[c('brilho', 1, 80)], [c('temp', 1, 75)], [c('radiacao', 1, 50)]], { brilho: 90, temp: 68, radiacao: 45 }, 40, 'VITRIFICADO'),
];
const PRIORIDADE = ['R20', 'R19', 'R21', 'R16', 'R18', 'R17', 'R24', 'R25', 'R22', 'R23'];
const POR_EXCESSO = { [TE]: 'R16', [EN]: 'R16', [GR]: 'R20', [RA]: 'R19', [VI]: 'R23' };

// ───────── Geometria ─────────
const LADOS = 'NLSO';
const PASSO = { N: [0, -1], L: [1, 0], S: [0, 1], O: [-1, 0] };
const OPOSTO = { N: 'S', S: 'N', L: 'O', O: 'L' };
function girar(p, voltas) {
  let cel = [], h = p.h, w = p.w;
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) cel.push([x, y]);
  let so = p.sockets;
  for (let i = 0; i < voltas; i++) {
    const alt = h;
    cel = cel.map(([x, y]) => [alt - 1 - y, x]);
    so = so.map((s) => ({ d: LADOS[(LADOS.indexOf(s.d) + 1) % 4], x: alt - 1 - s.y, y: s.x, canal: s.canal }));
    [w, h] = [h, w];
  }
  return { cel, so };
}
/** Coloca a peça na grade: posição e giro de 90° em 90°. */
export const por = (p, x, y, voltas = 0) => {
  const g = girar(p, voltas);
  return { p, cel: g.cel.map(([u, v]) => [x + u, y + v]), so: g.so.map((s) => ({ ...s, x: x + s.x, y: y + s.y })) };
};
const batem = (a, b) => a.cel.some(([x, y]) => b.cel.some(([u, v]) => x === u && y === v));
/** Todas as formas de encostar `p` em uma das peças já postas, com sockets frente a frente. */
export function encaixes(postas, p) {
  const saida = [];
  for (const a of postas) for (let k = 0; k < 4; k++) {
    const g = girar(p, k);
    for (const s of a.so) for (const t of g.so) {
      if (t.d !== OPOSTO[s.d]) continue;
      const q = por(p, s.x + PASSO[s.d][0] - t.x, s.y + PASSO[s.d][1] - t.y, k);
      if (!postas.some((b) => batem(b, q))) saida.push(q);
    }
  }
  return saida;
}
function ligar(a, b, acabamento = 'SOLDA_LIMPA') {
  let canais = null, lados = null, curto = false;
  for (const s of a.so) for (const t of b.so) {
    if (t.d !== OPOSTO[s.d] || s.x + PASSO[s.d][0] !== t.x || s.y + PASSO[s.d][1] !== t.y) continue;
    canais = (canais ?? '') + (s.canal && s.canal === t.canal ? s.canal : '');
    lados = [s.canal, t.canal];
    // Só identifica o arranjo na contagem de `arranjos`; quem decide a R17 é o estado do momento, em `simular`.
    const fecha = (z, q) => (z.canal === 'E' && q.p.base[EN] > 0) || (z.canal === 'F' && q.p.base[UM] > 0);
    curto = fecha(s, a) || fecha(t, b);
  }
  return canais === null ? null : { a: a.p.uid, b: b.p.uid, canais, lados, curto, acabamento };
}
/** Células de uma reta de Bresenham, sem as pontas. */
function reta([x0, y0], [x1, y1]) {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = Math.sign(x1 - x0), sy = Math.sign(y1 - y0), saida = [];
  let e = dx + dy, x = x0, y = y0;
  for (;;) {
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x += sx; }
    if (e2 <= dx) { e += dx; y += sy; }
    if (x === x1 && y === y1) return saida;
    saida.push([x, y]);
  }
}
/** Distância e oclusão entre duas peças. Empate: menor linha, depois menor coluna. */
function medir(postas, i, j) {
  let melhor = null;
  for (const a of postas[i].cel) for (const b of postas[j].cel) {
    const k = [(a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2, a[1], a[0], b[1], b[0]];
    const dif = melhor ? k.map((x, n) => x - melhor.k[n]).find((x) => x !== 0) ?? 0 : -1;
    if (dif < 0) melhor = { k, a, b };
  }
  const meio = melhor.k[0] > 1 ? reta(melhor.a, melhor.b) : [];
  const tapa = postas.some((q, n) => n !== i && n !== j && q.p.tag && q.cel.some(([x, y]) => meio.some(([u, v]) => u === x && v === y)));
  return { d: sqrtDet(melhor.k[0]), oc: tapa ? 0.25 : 1 };
}
const cru = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
/** Montagem pronta para o solver, em ordem canônica de uid. */
export function montar(postas, acabamentos = {}) {
  const q = [...postas].sort((a, b) => cru(a.p.uid, b.p.uid)), n = q.length, liga = [];
  const med = q.map(() => []);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    med[i][j] = med[j][i] = medir(q, i, j);
    const l = ligar(q[i], q[j], acabamentos[`${q[i].p.uid}-${q[j].p.uid}`]);
    if (l) liga.push({ ...l, i, j });
  }
  return { pecas: q.map((x) => x.p), postas: q, liga, med };
}

// ───────── Solver ─────────
const passa = (l, a) => (a === EN ? l.canais.includes('E') : a === UM ? l.canais.includes('F') : true);
export function simular({ pecas, liga, med }) {
  const n = pecas.length, B = pecas.map((p) => p.base);
  const ponte = pecas.map((_, i) => pecas.map((_, j) => liga.find((l) => (l.i === i && l.j === j) || (l.i === j && l.j === i))));
  const grau = Object.fromEntries(CANAIS.map((a) => [a, pecas.map((_, i) => liga.filter((l) => (l.i === i || l.j === i) && passa(l, a)).length)]));
  const campo = (i, j, a) => {
    const m = med[i][j];
    if (LAMBDA[a] === null || m.d > R_MAX) return 0;
    const f = Math.max(0, m.d - 1);
    return m.oc / (1 + LAMBDA[a] * f * f);
  };
  const alcance = (i, j, a) => {
    const l = ponte[i][j];
    return Math.max(campo(i, j, a), CONDUZ[a] !== undefined && l && passa(l, a) ? EFIC[l.acabamento] : 0);
  };
  let X = B.map((v) => [...v]), retirou = B.map(() => ATR.map(() => 0)), ativas = new Set();
  let instab = Math.max(0, ...pecas.map((p) => p.volatilidade ?? 0));

  function achar() {
    const Z = X.map((v, i) => v.map((x, a) => x + retirou[i][a]));
    // Curto (R17): E no lado que está energizado agora, ou F no lado que está molhado agora.
    const fecha = (i, j, folga) => {
      const l = ponte[i][j];
      if (!l) return false;
      const lado = (k) => l.lados[k === l.i ? 0 : 1];
      return [[i, j], [j, i]].some(([e, u]) => Z[e][EN] >= 70 - folga && Z[u][UM] >= 65 - folga && (lado(e) === 'E' || lado(u) === 'F'));
    };
    const saida = [], novas = new Set();
    for (const r of [...UTEIS, ...FALHAS]) {
      const cand = new Map();
      for (let p = 0; p < n; p++) {
        const cheio = r.id === 'R17' || r.id === 'R18';
        const mede = (j, k, folga) => {
          const x = Z[j][k.a] * (j === p || cheio ? 1 : alcance(p, j, k.a)) * k.sinal;
          return x >= k.min - folga && (k.max === undefined || x <= k.max + folga) ? x : -1;
        };
        for (const folga of [0, 3]) {
          const viz = pecas.map((_, j) => j).filter((j) => j !== p
            && (r.id !== 'R17' || fecha(p, j, folga))
            && (r.id !== 'R18' || (med[p][j].d <= 1 && pecas[p].tag !== 'ISOLANTE' && pecas[j].tag !== 'ISOLANTE')));
          let propria = 0, alheia = 0;
          const quem = new Set(), fora = [];
          const cobre = r.conds.every((alt) => {
            const eu = Math.max(...alt.map((k) => mede(p, k, folga)));
            let bj = -1, bv = -1;
            for (const j of viz) for (const k of alt) { const v = mede(j, k, folga); if (v > bv) { bv = v; bj = j; } }
            if (eu >= 0) propria++;
            if (bj >= 0) { alheia++; fora.push([bv, bj]); }
            if (eu < 0 && bj < 0) return false;
            quem.add(eu >= 0 ? p : bj);
            return true;
          });
          if (!cobre || !propria || !alheia) continue;
          if (quem.size < 2) quem.add(fora.sort((a, b) => b[0] - a[0] || a[1] - b[1])[0][1]);
          const grupo = [...quem].sort((a, b) => a - b), chave = `${r.id}:${grupo.map((i) => pecas[i].uid)}`;
          if (folga && !ativas.has(chave)) continue;
          if (!cand.has(chave)) cand.set(chave, grupo);
        }
      }
      const usadas = new Set();
      for (const [chave, grupo] of [...cand].sort((a, b) => ativas.has(b[0]) - ativas.has(a[0]) || cru(a[0], b[0]))) {
        if (grupo.some((i) => usadas.has(i))) continue;
        grupo.forEach((i) => usadas.add(i));
        novas.add(chave);
        saida.push({ r, grupo });
      }
    }
    ativas = novas;
    return saida;
  }

  let status = 'PULSANTE', tick, uteis, falhas, funde, culpado;
  const hist = [instab], estados = [], houve = new Set(); // houve: tudo que disparou em algum tick
  for (tick = 1; tick <= T_MAX; tick++) {
    const achadas = achar();
    uteis = achadas.filter((x) => !x.r.falha);
    const amortece = uteis.some((x) => x.r.id === 'R13') || X.some((v) => v[GR] >= 15);
    const ruins = achadas.filter((x) => x.r.falha && !(x.r.id === 'R23' && amortece));
    falhas = new Set(ruins.map((x) => x.r.id));
    funde = new Set(ruins.flatMap((x) => x.grupo));
    const F = B.map((v) => [...v]), vezes = {};
    retirou = B.map(() => ATR.map(() => 0));
    const frio = new Set(uteis.filter((x) => x.r.id === 'R03').flatMap((x) => x.grupo));
    for (const l of liga) {
      const { i, j, acabamento } = l;
      for (const a of CANAIS) {
        if (!passa(l, a)) continue;
        const g = (CONDUZ[a] * (a === EN && (frio.has(i) || frio.has(j)) ? 1.35 : 1)) / Math.max(grau[a][i], grau[a][j]);
        const fluxo = g * EFIC[acabamento] * (X[j][a] - X[i][a]);
        F[i][a] += fluxo;
        F[j][a] -= fluxo;
        if (a === EN && acabamento === 'SOLDA_TORTA') {
          const calor = 0.25 * Math.abs(g * (X[j][EN] - X[i][EN]));
          F[i][TE] += calor;
          F[j][TE] += calor;
        }
      }
      if (acabamento === 'PARAFUSO_ESPANADO') for (const k of [i, j]) { F[k][VI] += 5; F[k][BA] += 5; }
      const loop = (k) => B[k][TE] >= 15 && B[k][EN] >= 40;
      if (acabamento === 'SOLDA_TORTA' && passa(l, EN) && loop(i) && loop(j)) { falhas.add('R16'); funde.add(i).add(j); }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++)
      if (i !== j && !ponte[i][j] && Math.abs(X[j][TE]) >= 15) F[i][TE] += 0.1 * campo(i, j, TE) * X[j][TE];
    for (const { r, grupo } of uteis) {
      const k = powInt(0.5, vezes[r.id] ?? 0);
      vezes[r.id] = (vezes[r.id] ?? 0) + 1;
      for (const [a, v] of r.soma) {
        const nivel = (i) => B[i][a] * Math.sign(v), min = Math.min(...grupo.map(nivel)), donos = grupo.filter((i) => nivel(i) === min);
        for (const i of donos) F[i][a] += (v * k) / donos.length;
      }
      const cortar = (a, quanto) => { for (const i of grupo) if (F[i][a] > 0) { const q = Math.min(F[i][a], quanto(F[i][a]) * k); F[i][a] -= q; retirou[i][a] += q; } };
      for (const [a, v] of r.fator) cortar(a, (x) => x * v);
      for (const [a, v] of r.tira) cortar(a, () => v);
    }
    let excesso = 0, delta = 0;
    culpado = undefined;
    X = X.map((v, i) => v.map((x, a) => {
      const bruto = (1 - ALFA) * x + ALFA * (a < 3 ? F[i][a] : Math.max(0, F[i][a]));
      if (CRITICOS.includes(a)) {
        const e = Math.abs(bruto) - Math.max(85, Math.abs(B[i][a]));
        if (e > 0) funde.add(i);
        if (e > excesso) { excesso = e; culpado = POR_EXCESSO[a]; }
      }
      const novo = clamp(bruto, a < 3 ? -100 : 0, 100);
      delta = Math.max(delta, Math.abs(novo - x));
      return novo;
    }));
    for (const x of [...uteis.map((u) => u.r.id), ...falhas]) houve.add(x);
    instab += 1.4 * excesso + 14.5 * falhas.size + liga.filter((l) => l.acabamento === 'GAMBIARRA').length;
    hist.push(instab);
    estados.push(X);
    if (instab >= 100) { status = 'FALHA_FUSAO'; break; }
    if (delta < EPS && !falhas.size) { status = 'ESTAVEL'; break; }
  }
  tick = Math.min(tick, T_MAX);
  if (status === 'PULSANTE') {
    const fim = estados.slice(-4);
    const amp = Math.max(...X.flatMap((v, i) => v.map((_, a) => Math.max(...fim.map((s) => s[i][a])) - Math.min(...fim.map((s) => s[i][a])))));
    if (amp > 20 || falhas.size) { status = 'FALHA_FUSAO'; culpado = 'R23'; }
  }
  // Volatilidade e gambiarra chegam a 100 sem culpado: funde tudo, como na oscilação.
  if (status === 'FALHA_FUSAO' && !funde.size) pecas.forEach((_, i) => funde.add(i));
  const causa = status === 'FALHA_FUSAO' ? PRIORIDADE.find((f) => falhas.has(f)) ?? culpado ?? 'R23' : null;
  const ids = [...new Set(uteis.map((x) => x.r.id))];
  const alivio = soma(UTEIS.filter((r) => ids.includes(r.id)).map((r) => r.alivio));
  const final = status === 'FALHA_FUSAO' ? 100 : clamp(instab + (status === 'PULSANTE' ? 15 : 0) - alivio, 0, 99);
  return { status, tick, X, uteis, ids, falhas: [...falhas], houve: [...houve], causa, funde: [...funde].sort((a, b) => a - b), instab: final, hist };
}

// ───────── Vetor final, peça nova ─────────
export const teto = (e) => (e <= 0 ? 0 : e <= 70 ? e : 70 + 30 * tanhDet((e - 70) / 45));
export const consolidar = (X) => ATR.map((_, a) => {
  const lado = (s) => X.map((v) => v[a] * s).filter((x) => x > 0).sort((x, y) => y - x);
  const mais = lado(1), menos = lado(-1), peso = (l) => soma(l.map((x, k) => x * powInt(0.55, k)));
  return peso(mais) >= peso(menos) ? teto(peso(mais) - 0.7 * soma(menos)) : -teto(peso(menos) - 0.7 * soma(mais));
});
const fortes = (v) => v.filter((x) => x !== 0).length;
/** Média dos níveis, pesada pelo valor. */
const nivelDe = (ps) => Math.round(soma(ps.map((p) => (p.nivel ?? 50) * p.valor)) / soma(ps.map((p) => p.valor)));
function pecaNova(uid, base, partes, postas, juntas) {
  const xs = postas.flatMap((q) => q.cel.map((k) => k[0])), ys = postas.flatMap((q) => q.cel.map((k) => k[1]));
  const lado = (l) => Math.min(3, Math.ceil((Math.max(...l) - Math.min(...l) + 1) / 2));
  const w = lado(xs), h = lado(ys), canal = Math.abs(base[EN]) >= 40 ? 'E' : base[UM] >= 40 ? 'F' : '';
  return {
    uid, base, w, h, tag: '', nivel: nivelDe(partes), defeitos: [...partes.flatMap((p) => p.defeitos), ...juntas.map((l) => l.acabamento).filter((d) => d !== 'SOLDA_LIMPA')], valor: Math.round(0.85 * soma(partes.map((p) => p.valor))),
    origens: [...new Set(partes.flatMap((p) => p.origens))].slice(0, 4), profundidade: 1 + Math.max(...partes.map((p) => p.profundidade ?? 0)),
    sockets: [{ d: 'N', x: 0, y: 0, canal }, { d: 'O', x: 0, y: 0, canal }, { d: 'S', x: w - 1, y: h - 1, canal }, { d: 'L', x: w - 1, y: h - 1, canal }],
  };
}
export function fundir(m, s, uid = 'fundida') {
  const f = FALHAS.find((x) => x.id === s.causa), partes = s.funde.map((i) => m.pecas[i]);
  const base = ATR.map(() => 0), [a1, v1] = f.atributos[0], [a3, v3] = f.atributos[2];
  const dominante = (a) => partes.map((p) => p.base[a]).reduce((x, y) => (Math.abs(y) > Math.abs(x) ? y : x), 0);
  base[a1] = f.id === 'R18' || f.id === 'R20' ? Math.abs(v1) * (Math.sign(dominante(a1)) || 1) : v1;
  base[a3] = v3;
  let a2 = -1;
  ATR.forEach((_, a) => { if (a !== a1 && a !== a3 && Math.abs(dominante(a)) > (a2 < 0 ? 0 : Math.abs(dominante(a2)))) a2 = a; });
  if (a2 < 0) base[f.atributos[1][0]] = f.atributos[1][1];
  else base[a2] = Math.sign(dominante(a2)) * teto(1.1 * Math.abs(dominante(a2)));
  return { ...pecaNova(uid, base, partes, s.funde.map((i) => m.postas[i]), m.liga.filter((l) => s.funde.includes(l.i) && s.funde.includes(l.j))), fundida: true, volatilidade: f.volatilidade, cicatriz: f.cicatriz };
}
export function compilar(m, s, uid = 'criacao') {
  const v = consolidar(s.X), ficam = v.map((x, a) => [Math.abs(x), a]).filter(([x]) => x >= 15).sort((x, y) => y[0] - x[0] || x[1] - y[1]).slice(0, 3).map((x) => x[1]);
  return pecaNova(uid, v.map((x, a) => (ficam.includes(a) ? x : 0)), m.pecas, m.postas, m.liga);
}

// ───────── Função e preço ─────────
const eixo = (...l) => l.map((t) => [IX[t.replace('-', '')], t.endsWith('-') ? -1 : 1]);
const FUNCOES = {
  [REF]: { alvo: { temp: -1, umidade: 0.25, energia: -0.15, radiacao: -0.3, fumaca: -0.4, fedor: -0.4 }, eixos: eixo('temp-') },
  [ILU]: { alvo: { brilho: 1, energia: 0.2, radiacao: 0.25, fumaca: -0.35 }, eixos: eixo('brilho') },
  [GER]: { alvo: { energia: 1, radiacao: 0.3, magnetismo: 0.25, temp: 0.15, umidade: -0.3, fedor: -0.1 }, eixos: eixo('energia') },
  [PRO]: { alvo: { gravidade: -1, temp: 0.45, vibracao: 0.2, energia: -0.05 }, eixos: eixo('gravidade-') },
  [MUS]: { alvo: { barulho: 1, vibracao: 0.6, fumaca: 0.2, energia: 0.1, radiacao: -0.2 }, eixos: eixo('barulho', 'vibracao') },
  [ARM]: { alvo: { radiacao: 0.75, temp: 0.6, energia: 0.6, magnetismo: 0.5, vibracao: 0.35, barulho: 0.1, gravidade: -0.5, umidade: -0.2 }, eixos: eixo('temp', 'energia', 'radiacao', 'magnetismo', 'barulho'), max2: true },
  [BIO]: { alvo: { vivo: 1, umidade: 0.95, brilho: 0.25, radiacao: -0.5, fumaca: -0.4 }, eixos: eixo('vivo', 'umidade') },
  [ART]: { alvo: { brilho: 0.65, vivo: 0.6, fumaca: 0.5, radiacao: 0.35, barulho: 0.35, gravidade: -0.5 }, eixos: eixo('brilho', 'vivo', 'gravidade-', 'fumaca'), max2: true },
};
const norma = (v) => sqrtDet(dot(v, v));
export function detectar(vetorFinal, ids, fundidas = 0) {
  const v = vetorFinal.map((x) => x / 100), nv = norma(v);
  const lista = Object.entries(FUNCOES).map(([nome, f]) => {
    const t = vetor(f.alvo), cos = nv ? Math.max(0, dot(v, t) / (nv * norma(t))) : 0;
    let m = f.eixos.map(([a, s]) => clamp((v[a] * s - 0.1) / 0.6, 0, 1));
    if (f.max2) m = m.sort((a, b) => b - a).slice(0, 2);
    const p = cos * (soma(m) / m.length), reac = UTEIS.filter((r) => ids.includes(r.id) && r.tags.includes(nome)).length;
    return { nome, cos, valor: Math.min(1.2, p + (1 - p) * 0.5 * p + 0.14 * reac + (nome === ART ? 0.16 * Math.min(2, fundidas) : 0)) };
  }).sort((a, b) => b.valor - a.valor || cru(a.nome, b.nome));
  if (lista[0].valor < 0.45) return { funcao: 'SUCATA_INDEFINIDA', escore: lista[0].valor, sec: [], lista };
  return { funcao: lista[0].nome, escore: lista[0].valor, sec: lista.slice(1, 3).filter((x) => x.valor >= 0.55), lista };
}
const REFERENCIA = { pref: ATR.map(() => 0), instab: 0, defeito: 1, limpo: 1, linhagem: 0, peso: {} };
/** Fórmula inteira de avaliacao.md. `e` traz as entradas já contadas. */
export function preco(e, comprador = REFERENCIA) {
  const { funcao, escore, sec, lista } = detectar(e.vetor, e.reacoes, e.fundidas);
  const efetivo = e.valor <= 500 ? e.valor : 500 + 250 * tanhDet((e.valor - 500) / 350);
  const func = funcao === 'SUCATA_INDEFINIDA' ? 0.65 : Math.min(1.5, 0.7 + 0.6 * escore + 0.06 * sec.length);
  const vezes = {};
  const bonus = soma(e.reacoes.map((id) => { const k = vezes[id] ?? 0; vezes[id] = k + 1; return UTEIS.find((r) => r.id === id).bonus * powInt(0.5, k); }));
  const reac = clamp(1 + bonus - e.conflito, 0.55, 1.6);
  const efic = clamp(((0.5 + (0.5 * (e.n - e.ociosas)) / e.n) / (1 + 0.16 * Math.max(0, e.n - 4))) * (e.n <= 3 && !e.ociosas && escore >= 0.7 ? 1.1 : 1), 0.35, 1.15);
  const linh = Math.min(1.65, 1 + 0.07 * clamp(e.origens - 1, 0, 4) + 0.1 * Math.min(3, e.fundidas) + 0.05 * Math.min(3, e.prof));
  const acab = e.pena === 0 ? Math.min(1.25, 1 + comprador.limpo * 0.08) : clamp(1 + comprador.defeito * (Math.max(0.5, 1 - e.pena) - 1), 0.5, 1.25);
  const v = e.vetor.map((x) => x / 100);
  const satura = soma((e.vendas ?? []).map((antiga, idade) => {
    const u = antiga.map((x) => x / 100), sim = Math.max(0, dot(v, u) / (norma(v) * norma(u)));
    return sim > 0.65 ? ((sim - 0.65) / 0.35) * powInt(0.85, idade) : 0;
  }));
  const nov = Math.max(0.35, 1 / (1 + 0.45 * satura));
  const alinha = dot(v, comprador.pref) / Math.max(1.5, soma(v.map(Math.abs))) + (e.vetor[RA] >= 75 ? 0.3 * comprador.pref[RA] : 0);
  const bomba = !!e.criacao && e.vetor[EN] >= 75 && e.instab >= 40;
  const cli = clamp((comprador.peso[bomba ? 'BOMBA' : funcao] ?? 1) * (1 + 0.55 * alinha + 0.45 * comprador.instab * (e.instab / 100) + comprador.linhagem * (linh - 1)), 0.35, 2.15);
  // Etapa 7D. Sem `nivel` vale 50, que não muda nada; e só criação vira Bomba. Os 10 exemplos da pesquisa não trazem nenhum dos dois.
  const nivel = e.nivel ?? 50, tec = nivel < 50 ? 0.7 + 0.006 * nivel : 1 + 0.008 * (nivel - 50);
  return { preco: Math.max(0.1 * e.valor, efetivo * func * reac * efic * linh * acab * nov * cli * tec), funcao: bomba ? 'BOMBA' : funcao, escore, sec: bomba && funcao !== 'SUCATA_INDEFINIDA' ? [{ nome: funcao, valor: escore }, ...sec].slice(0, 2) : sec, lista };
}
export function conflitos(m, s) {
  const t = (i, a, sinal, min) => s.X[i][a] * sinal >= min;
  const ligada = (a, sa, la, b, sb, lb) => m.liga.some(({ i, j }) => (t(i, a, sa, la) && t(j, b, sb, lb)) || (t(j, a, sa, la) && t(i, b, sb, lb)));
  const ha = (a, sinal) => s.X.some((_, i) => t(i, a, sinal, 40));
  return [
    ['CONF_UMID_ENER', 0.18, ligada(UM, 1, 40, EN, 1, 40)],
    ['CONF_GRAV_OPOSTA', 0.12, ha(GR, 1) && ha(GR, -1)],
    ['CONF_SIFAO_ENER', 0.12, ligada(EN, -1, 75, EN, 1, 40)],
    ['CONF_VIVO_TEMP', 0.12, ligada(IX.vivo, 1, 40, TE, 1, 75) || ligada(IX.vivo, 1, 40, TE, -1, 75)],
    ['CONF_FUM_BRILHO', 0.08, ha(IX.fumaca, 1) && ha(IX.brilho, 1) && !s.ids.includes('R15') && !s.ids.includes('R26')],
    ['CONF_VIB_ENER', 0.05, ligada(VI, 1, 40, EN, 1, 40)],
  ].filter((x) => x[2]);
}
export function avaliar(m, s, comprador) {
  const vetorFinal = consolidar(s.X), fundidas = m.pecas.filter((p) => p.fundida).length;
  const { funcao } = detectar(vetorFinal, s.ids, fundidas), ativa = new Set(s.uteis.flatMap((x) => x.grupo));
  const eixos = FUNCOES[funcao]?.eixos ?? [];
  const e = {
    vetor: vetorFinal, reacoes: s.uteis.map((x) => x.r.id), conflito: soma(conflitos(m, s).map((x) => x[1])), n: m.pecas.length,
    ociosas: m.pecas.filter((_, i) => !ativa.has(i) && !eixos.some(([a, sinal]) => s.X[i][a] * sinal >= 40)).length,
    valor: soma(m.pecas.map((p) => p.valor)), origens: new Set(m.pecas.flatMap((p) => p.origens)).size, fundidas,
    prof: Math.max(...m.pecas.map((p) => p.profundidade ?? 0)), instab: s.instab, criacao: true, nivel: nivelDe(m.pecas),
    pena: soma([...m.liga.map((l) => PESO_DEFEITO[l.acabamento] ?? 0), ...m.pecas.flatMap((p) => p.defeitos.map((d) => PESO_DEFEITO[d]))]),
  };
  return { ...preco(e, comprador), entradas: e };
}

// ═════════ Conferência ═════════
const direto = process.argv[1] === fileURLToPath(import.meta.url);
let feitos = 0;
const teste = (nome, f) => { if (!direto) return; const nota = f(); feitos++; console.log(`ok  ${nome}${nota ? ` — ${nota}` : ''}`); };
const perto = (a, b, tol, oque) => assert(Math.abs(a - b) <= tol, `${oque}: deu ${a}, esperado ${b} ± ${tol}`);
let semente = 20261227;
const sorteia = (n) => { semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0; return Math.floor((semente / 4294967296) * n); };

teste('24 peças lidas do catálogo', () => {
  const l = Object.values(PECAS);
  assert.equal(l.length, 24);
  for (const p of l) {
    assert(p.valor > 0 && p.sockets?.length >= 2, p.nome);
    assert(fortes(p.base) >= 2 && fortes(p.base) <= 3, `${p.nome}: 2 a 3 atributos`);
    for (const s of p.sockets) {
      const [dx, dy] = PASSO[s.d], x = s.x + dx, y = s.y + dy;
      assert(s.x < p.w && s.y < p.h && (x < 0 || y < 0 || x >= p.w || y >= p.h), `${p.nome}: socket fora da borda`);
    }
  }
  return `soma dos valores ${soma(l.map((p) => p.valor))}`;
});

teste('tanh, raiz e potência sem Math', () => {
  let erro = 0;
  for (let x = 0; x <= 20; x += 0.001) erro = Math.max(erro, Math.abs(tanhDet(x) - Math.tanh(x)), Math.abs(sqrtDet(x) - Math.sqrt(x)));
  assert(erro < 1e-8);
  assert(tanhDet(1e6) <= 1 && tanhDet(-1e6) >= -1);
  return `erro ${erro.toExponential(1)}`;
});

/** Um peso por função, na ordem de FUNCOES, e o da sucata. Os 32 que faltavam saíram da simulação da etapa 7. */
const pesos = (...l) => Object.fromEntries([REF, ILU, GER, PRO, MUS, ARM, BIO, ART, 'SUCATA_INDEFINIDA', 'BOMBA'].map((f, i) => [f, l[i]]));
export const COMPRADOR = {
  fazendeiro: { pref: [-0.4, 0.35, 0, -0.95, 0.65, -0.65, -0.45, 0.3, 0, -0.35, -0.7, 0.5], instab: -0.7, defeito: 1.1, limpo: 1, linhagem: 0.05, peso: pesos(1.3, 1.15, 1.1, 0.9, 0.85, 0.55, 1.3, 0.75, 1.15, 0.5) },
  engenheiro: { pref: [-0.3, 0.6, -0.35, -0.3, -0.35, -0.7, -0.55, 0.25, 0.55, -0.6, -0.8, -0.55], instab: -0.8, defeito: 1.3, limpo: 1.5, linhagem: 0.1, peso: pesos(1.15, 1.3, 1.35, 1.5, 1.05, 0.95, 0.8, 0.75, 1.2, 0.7) },
  pirata: { pref: [0.45, 0.45, -0.45, 0.65, -0.35, 0.25, 0.4, 0.1, 0.45, 0.35, 0.15, -0.1], instab: 0.5, defeito: -0.45, limpo: 0, linhagem: 0.1, peso: pesos(0.85, 0.95, 0.75, 0.75, 1.45, 1.4, 0.75, 0.85, 0.75, 1.6) },
  colecionador: { pref: [0, 0.1, 0.5, 0.55, 0.1, 0.3, 0.25, 0.55, 0.35, 0.25, 0.25, 0.75], instab: 0.35, defeito: -0.6, limpo: 0.25, linhagem: 0.55, peso: pesos(0.75, 0.8, 0.65, 0.75, 1.2, 0.75, 0.8, 1.45, 0.6, 0.8) },
  bio: { pref: [0.15, 0.2, 0.1, 0.75, 0.5, 0.25, -0.1, 0.35, 0, 0.1, 0.65, 0.85], instab: 0.3, defeito: -0.3, limpo: 0.25, linhagem: 0.35, peso: pesos(0.95, 1.05, 0.8, 0.75, 0.7, 0.9, 1.35, 0.95, 0.7, 0.5) },
};
const cond = vetor({ temp: -75, umidade: 55, energia: -20, brilho: 15, fumaca: 5 });
const canhao = vetor({ temp: 65, energia: 75, gravidade: -55, radiacao: 85, magnetismo: 70, barulho: 60, vibracao: 55 });
const ex = (vetorFinal, reacoes, n, ociosas, valor, origens, fundidas, prof, pena, conflito, instab, vendas) => ({ vetor: vetorFinal, reacoes, n, ociosas, valor, origens, fundidas, prof, pena, conflito, instab, vendas });
export const EXEMPLOS = [
  [1, 'fazendeiro', ex(cond, ['R10'], 3, 0, 240, 2, 0, 0, 0, 0, 10), 718.89, REF, 0.7612, []],
  [2, 'engenheiro', ex(vetor({ temp: 20, energia: 35, gravidade: 15, radiacao: 25, umidade: 20, fumaca: 40, barulho: 50, brilho: 25, fedor: 35 }), [], 8, 5, 680, 3, 0, 0, 0.32, 0.3, 55), 68, 'SUCATA_INDEFINIDA', null, []],
  [3, 'pirata', ex(canhao, ['R11'], 4, 0, 320, 3, 0, 0, 0.24, 0.05, 72), 1538.08, ARM, 0.9471, [GER, PRO]],
  [4, 'fazendeiro', ex(canhao, ['R11'], 4, 0, 320, 3, 0, 0, 0.24, 0.05, 72), 166.32, ARM, 0.9471, [GER, PRO]],
  [5, 'colecionador', ex(vetor({ gravidade: -55, brilho: 85, fumaca: 50, vivo: 75, radiacao: 55, barulho: 25 }), ['R15', 'R06'], 3, 0, 300, 4, 1, 1, 0.14, 0, 45), 2165.88, ART, 0.9854, [ILU]],
  [6, 'engenheiro', ex(vetor({ temp: -60, energia: 92, magnetismo: 75, radiacao: 52, vibracao: 10, barulho: 10 }), ['R03', 'R05'], 4, 0, 410, 3, 0, 2, 0, 0, 12), 1714.74, GER, 0.7242, [ARM]],
  [7, 'fazendeiro', ex(cond, ['R10'], 3, 0, 240, 2, 0, 0, 0, 0, 10, [cond, cond, cond]), 333.35, REF, 0.7612, []],
  [8, 'bio', ex(vetor({ temp: 35, energia: 35, radiacao: 68, umidade: 75, fedor: 65, vivo: 88, brilho: 45 }), ['R14', 'R07'], 4, 0, 280, 3, 1, 1, 0.18, 0, 40), 1294.92, BIO, 0.5421, [ART]],
  [9, 'colecionador', ex(vetor({ temp: 55, energia: 25, gravidade: -62, umidade: 45, fumaca: 40, barulho: 82, vibracao: 75, brilho: 30 }), ['R02', 'R09'], 3, 0, 260, 3, 0, 0, 0, 0, 22), 916.13, MUS, 0.7315, [PRO, ART]],
  [10, 'fazendeiro', ex(vetor({ energia: 15, umidade: 45, brilho: 78, vivo: 55 }), ['R06'], 2, 0, 120, 2, 0, 0, 0, 0, 5), 345.87, ILU, 0.6867, [ART, BIO]],
];
teste('10 exemplos: função, cosseno, secundárias e preço', () => {
  let pior = 0;
  for (const [n, quem, e, alvo, funcao, cos, sec] of EXEMPLOS) {
    const r = preco(e, COMPRADOR[quem]);
    assert.equal(r.funcao, funcao, `Ex ${n}`);
    if (cos !== null) assert.equal(r.lista.find((x) => x.nome === funcao).cos.toFixed(4), cos.toFixed(4), `cosseno do Ex ${n}`);
    assert.deepEqual(r.sec.map((x) => x.nome), sec, `secundárias do Ex ${n}`);
    perto(r.preco, alvo, 1, `preço do Ex ${n}`);
    pior = Math.max(pior, Math.abs(r.preco - alvo));
  }
  perto(preco(EXEMPLOS[1][2]).escore, 0.2625, 0.00005, 'escore do Ex 2');
  const nove = preco(EXEMPLOS[8][2]).sec.map((x) => x.valor);
  perto(nove[0], 0.7651, 0.00006, 'PROPULSOR no Ex 9');
  perto(nove[1], 0.6053, 0.00006, 'ARTE_BIZARRA no Ex 9');
  return `maior diferença ${pior.toFixed(2)} cr`;
});

const avulsa = (uid, v) => ({ uid, nome: uid, base: vetor(v), defeitos: [], valor: 100, w: 1, h: 1, tag: '', origens: ['ORIG_ORBITAL'], sockets: [{ d: 'O', x: 0, y: 0, canal: 'E' }, { d: 'L', x: 0, y: 0, canal: 'E' }] });
const fila = (ps, acab = {}) => montar(ps.map((p, i) => por(p, i, 0)), acab);
teste('solver: Reator + Bobina estável no tick 8', () => {
  const s = simular(fila([avulsa('a', { temp: 75, energia: 60 }), avulsa('b', { temp: -60, energia: -30 })]));
  assert.deepEqual([s.status, s.tick, s.ids], ['ESTAVEL', 8, ['R01']]);
  return s.X.map((v) => `T ${v[TE].toFixed(2)} E ${v[EN].toFixed(2)}`).join(' · ');
});
teste('solver: dois núcleos com solda torta fundem no tick 7', () => {
  const s = simular(fila([avulsa('a', { temp: 65, energia: 50 }), avulsa('b', { temp: 30, energia: 65 })], { 'a-b': 'SOLDA_TORTA' }));
  assert.deepEqual([s.status, s.tick, s.causa], ['FALHA_FUSAO', 7, 'R16']);
  return `instabilidade ${s.hist.at(-2).toFixed(1)} → ${s.hist.at(-1).toFixed(1)}`;
});

teste('criação que vira peça: 3 de 80 por camada', () => {
  let v = 80;
  const l = [];
  for (let k = 0; k < 10; k++) { v = consolidar([1, 2, 3].map(() => vetor({ temp: v })))[TE]; l.push(v.toFixed(2)); }
  assert.deepEqual(l.slice(0, 3), ['98.20', '99.59', '99.63']);
  assert(v <= 100);
  return l.slice(0, 3).join(' · ');
});

/** Todos os arranjos distintos de 3 peças ligadas por socket. */
export function arranjos(ids) {
  const ps = ids.map((i) => PECAS[i]), vistos = new Map();
  for (const [a, b, d] of [[0, 1, 2], [0, 2, 1], [1, 2, 0]]) {
    const um = por(ps[a], 0, 0);
    for (const dois of encaixes([um], ps[b])) for (const tres of encaixes([um, dois], ps[d])) {
      const m = montar([um, dois, tres]), [ox, oy] = m.postas[0].cel[0];
      const chave = JSON.stringify([m.postas.map((q) => q.cel.map(([x, y]) => [x - ox, y - oy])), m.liga.map(({ lados, ...l }) => l)]);
      if (!vistos.has(chave)) vistos.set(chave, m);
    }
  }
  return [...vistos.values()];
}
const conta = (l) => Object.entries(l.reduce((o, x) => ({ ...o, [x]: (o[x] ?? 0) + 1 }), {})).map(([k, v]) => `${v} ${k}`).join(', ');
for (const [nome, ids, confere] of [
  ['Lanterna Criogênica Flutuante', [11, 14, 18], (r) => r.every((x) => x.s.status === 'ESTAVEL' && x.a.funcao === ILU)],
  ['Canhão de Plasma', [1, 2, 9], (r) => r.some((x) => x.s.status === 'ESTAVEL') && r.some((x) => x.s.causa === 'R17')],
  ['Ímã Gravitacional de Garimpo', [13, 21, 22], (r) => r.every((x) => x.s.status === 'ESTAVEL')],
]) teste(`montagem: ${nome}`, () => {
  const r = arranjos(ids).map((m) => { const s = simular(m); return { m, s, a: s.status === 'FALHA_FUSAO' ? null : avaliar(m, s) }; });
  assert(confere(r), nome);
  for (const { m } of r) {
    const xs = m.postas.flatMap((q) => q.cel.map((k) => k[0])), ys = m.postas.flatMap((q) => q.cel.map((k) => k[1]));
    const l = [Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1].sort((a, b) => b - a);
    assert(l[0] <= 8 && l[1] <= 6, `${nome} não cabe em 8×6`);
  }
  const ok = r.filter((x) => x.a), razao = ok.map((x) => x.a.preco / x.a.entradas.valor).sort((a, b) => a - b);
  assert(razao[0] > 1, `${nome} não dá lucro`);
  const melhor = ok.reduce((x, y) => (y.a.preco > x.a.preco ? y : x));
  const v = melhor.a.entradas.vetor.map((x, a) => [ATR[a], Math.round(x)]).filter((x) => Math.abs(x[1]) >= 15).map((x) => x.join(' ')).join(', ');
  return `${r.length} arranjos: ${conta(r.map((x) => x.s.status + (x.s.causa ? ` ${x.s.causa}` : '')))}; ${conta(ok.map((x) => x.a.funcao))}; ${razao[0].toFixed(2)} a ${razao.at(-1).toFixed(2)} × o valor-base\n      melhor: ${melhor.s.ids.join('+')} → ${v}`;
});

teste('junta ruim baixa o preço sem fundir o Canhão', () => {
  const m0 = arranjos([1, 2, 9]).filter((m) => m.liga.length === 2 && m.liga.some((l) => l.a === 'p01' && l.b === 'p02' && l.canais.includes('E')) && simular(m).status === 'ESTAVEL')[0];
  assert(m0);
  const v = Object.keys(EFIC).map((acab) => {
    const m = montar(m0.postas, { 'p01-p02': acab }), s = simular(m);
    assert.equal(s.status, 'ESTAVEL', acab);
    return [acab, avaliar(m, s).preco];
  });
  const limpa = v.find((x) => x[0] === 'SOLDA_LIMPA')[1];
  for (const [acab, p] of v) if (acab !== 'SOLDA_LIMPA') assert(p < limpa, acab);
  return v.map(([a, p]) => `${a} ${p.toFixed(0)}`).join(' · ');
});

// Peças que mostram cada reação; em algum arranjo ela tem de disparar.
export const MOSTRA = {
  R01: [1, 9], R02: [1, 9], R03: [4, 9], R04: [4, 10], R05: [1, 2], R06: [14, 18], R07: [15, 17], R08: [14, 18], R09: [4, 6], R10: [9, 16], R11: [2, 4, 13], R12: [4, 16], R13: [3, 21],
  R14: [7, 15, 17], R15: [11, 14, 16], R16: [2, 23], R17: [2, 9], R18: [9, 18, 23], R19: [15, 23], R20: [21, 23], R21: [7, 17, 19], R22: [2, 16, 22], R23: [6, 10], R24: [2, 22, 23], R25: [14, 20, 23], R26: [16, 21],
};
teste('26 reações disparam em grupo e nenhuma com peça sozinha', () => {
  for (const p of Object.values(PECAS)) {
    const s = simular(montar([por(p, 0, 0)]));
    assert.deepEqual([s.houve, s.status], [[], 'ESTAVEL'], p.nome);
  }
  assert.equal(Object.keys(MOSTRA).length, UTEIS.length + FALHAS.length);
  for (const [id, ids] of Object.entries(MOSTRA)) {
    const lista = ids.length === 3 ? arranjos(ids) : encaixes([por(PECAS[ids[0]], 0, 0)], PECAS[ids[1]]).map((q) => montar([por(PECAS[ids[0]], 0, 0), q]));
    assert(lista.some((m) => simular(m).houve.includes(id)), `${id} não disparou com ${ids}`);
  }
});

teste('blindagem corta a mutação isotópica', () => {
  const nucleo = por(PECAS[23], 0, 0), bulbo = por(PECAS[15], 2, 0), selo = por(PECAS[24], 1, 0, 1);
  assert(simular(montar([nucleo, bulbo])).houve.includes('R19'));
  const s = simular(montar([nucleo, bulbo, selo]));
  assert(!s.houve.includes('R19'));
  return `com o Selo no meio: ${s.status}`;
});

teste('ordem das peças não muda nada', () => {
  for (const ids of [[1, 2, 9], [13, 21, 22], [11, 14, 18]]) for (const m of arranjos(ids).slice(0, 12)) {
    const foto = (l) => { const z = montar(l), s = simular(z); return JSON.stringify([z.pecas.map((p) => p.uid), s.X, s.hist, s.ids, s.status === 'FALHA_FUSAO' ? fundir(z, s) : avaliar(z, s)]); };
    const [a, b, d] = m.postas, base = foto([a, b, d]);
    for (const l of [[a, d, b], [b, a, d], [b, d, a], [d, a, b], [d, b, a]]) assert.equal(foto(l), base);
  }
});

teste('falha vira peça usável, com 2 a 3 atributos e volatilidade', () => {
  const l = [];
  for (const [id, ids] of Object.entries(MOSTRA)) {
    if (!FALHAS.some((f) => f.id === id)) continue;
    const lista = ids.length === 3 ? arranjos(ids) : encaixes([por(PECAS[ids[0]], 0, 0)], PECAS[ids[1]]).map((q) => montar([por(PECAS[ids[0]], 0, 0), q]));
    for (const m of lista) {
      const s = simular(m);
      if (s.causa !== id) continue;
      const f = fundir(m, s);
      assert(fortes(f.base) >= 2 && fortes(f.base) <= 3 && f.base.every((x) => Math.abs(x) <= 100), id);
      assert(f.valor > 0 && f.w <= 3 && f.h <= 3 && f.sockets.length === 4 && s.funde.length >= 2);
      assert.equal(simular(montar([por(f, 0, 0)])).instab, f.volatilidade);
      assert(encaixes([por(f, 0, 0)], PECAS[1]).length > 0);
      l.push(id);
      break;
    }
  }
  assert.deepEqual(l, FALHAS.map((f) => f.id));
  return `as ${l.length} falhas`;
});

teste('criação dentro de criação, até profundidade 10', () => {
  let p = PECAS[11];
  for (let k = 1; k <= 10; k++) {
    const um = por(p, 0, 0), dois = encaixes([um], PECAS[18])[0], m = montar([um, dois]), s = simular(m);
    p = s.status === 'FALHA_FUSAO' ? fundir(m, s, `c${k}`) : compilar(m, s, `c${k}`);
    assert.equal(p.profundidade, k);
    assert(fortes(p.base) >= 1 && fortes(p.base) <= 3 && p.base.every((x) => Math.abs(x) <= 100) && p.w <= 3 && p.h <= 3);
  }
});

teste('30 peças juntas não passam de 100', () => {
  let maior = 0;
  for (let v = 0; v < 5; v++) {
    const postas = [por({ ...PECAS[21], uid: 'x00' }, 0, 0)];
    while (postas.length < 30) {
      const p = { ...PECAS[1 + sorteia(24)], uid: `x${String(postas.length).padStart(2, '0')}` }, q = encaixes(postas, p);
      if (q.length) postas.push(q[sorteia(q.length)]);
    }
    const m = montar(postas), t = performance.now(), s = simular(m);
    maior = Math.max(maior, performance.now() - t);
    assert(s.X.flat().every((x) => Number.isFinite(x) && Math.abs(x) <= 100) && s.tick <= 20);
  }
  return `pior caso ${maior.toFixed(1)} ms`;
});

if (direto) console.log(`\n${feitos} conferências passaram.`);
