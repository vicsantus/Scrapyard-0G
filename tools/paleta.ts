// Acerta uma imagem na paleta do jogo e confere se ela serve de sprite.
//   node tools/paleta.ts entrada.png saida.png 64x32   acerta e grava
//   node tools/paleta.ts --conferir                    confere todos os PNGs de src/ui/canvas/art/
//   node tools/paleta.ts --mundo                       acerta e grava arte/bruto/<nome>.png para tudo o que está em WORLD
//   node tools/paleta.ts --paleta saida.png            grava a tira das 38 cores, para abrir no editor
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PARTS, newPart } from '../src/engine/content/parts.ts';
import { CLIENT_IDS } from '../src/engine/types/schema.ts';
import { MASTER } from '../src/ui/canvas/palette.ts';
import { type Image, readPng, writePng } from './png.ts';

export const ART = join(import.meta.dirname, '../src/ui/canvas/art');
/** Regras de pixel-art.md. O chassi, o retrato e a nave têm mais materiais, e por isso mais cores; o fundo da bancada tem poucas, para as peças aparecerem. */
const MARGIN = 2, MAX_COLORS = { parts: 15, objects: 24, clients: 24, ship: 24, bench: 8, world: 28 };
type Folder = keyof typeof MAX_COLORS;
/** O pátio e a oficina: cada desenho tem o seu tamanho, com os quadros da animação lado a lado. */
const WORLD: Record<string, [w: number, h: number]> = {
  floor0: [32, 32], floor1: [32, 32], floor2: [32, 32], wall0: [32, 48], wall1: [32, 48], wall2: [32, 48], 'wall-side': [32, 32], door: [32, 32],
  stone: [12, 10], pebbles: [14, 9], mound: [18, 10], plate: [18, 11], oil: [16, 10],
  bench: [64, 58], stripper: [64, 62], counter: [256, 46], shelf: [96, 64], office: [64, 60], board: [64, 40], lamp: [20, 34], generator: [56, 52],
  hull0: [132, 66], hull1: [88, 48], sheet0: [56, 34], sheet1: [56, 34], panels: [100, 72], cables0: [96, 52], cables1: [96, 52], crate: [40, 44], tyre: [40, 44], barrel: [40, 44], engine: [40, 44], antenna: [40, 44], wreck: [40, 44],
  heap0: [160, 96], heap1: [160, 96], heap2: [160, 96], tug: [164, 132], furnace: [960, 128], embers: [256, 64], dock: [164, 76], 'yard-ship0': [288, 112], 'yard-ship1': [288, 112], 'yard-ship2': [288, 112], 'yard-ship3': [288, 112],
  ...Object.fromEntries(['player', ...CLIENT_IDS].map((who) => [`walk-${who}`, [288, 48] as [number, number]])),
};
/** Emendam com o vizinho, ou pulam 1 px ao andar: por isso podem ir até a borda. */
const isTile = (key: string) => /^(bench|world\/(floor|wall|door|counter|walk).*)$/.test(key);

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** Oklab: nele, a distância entre duas cores é a que o olho vê. */
function oklab([r, g, b]: ArrayLike<number> & Iterable<number>): [number, number, number] {
  const [x, y, z] = [r, g, b].map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * x + 0.5363325363 * y + 0.0514459929 * z), m = Math.cbrt(0.2119034982 * x + 0.6806995451 * y + 0.1073969566 * z), s = Math.cbrt(0.0883024619 * x + 0.2817188376 * y + 0.6299787005 * z);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const LAB = MASTER.map((c) => oklab(rgb(c)));
const far = (a: readonly number[], b: readonly number[]) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
const nearest = (c: readonly number[], among: readonly number[]) => among.reduce((best, i) => (far(LAB[i], c) < far(LAB[best], c) ? i : best), among[0]);

/** Cada pixel vai para a cor mais parecida; meio transparente vira um dos dois. Passou do teto de cores, as menos usadas cedem lugar. */
export function snapToPalette({ w, h, data }: Image, max: number): Image {
  const all = MASTER.map((_, i) => i), count = all.map(() => 0), labs: (readonly number[] | null)[] = [], out = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const lab = data[i * 4 + 3] < 128 ? null : oklab(data.subarray(i * 4, i * 4 + 3));
    labs.push(lab);
    if (lab) count[nearest(lab, all)]++;
  }
  const kept = all.filter((i) => count[i]).sort((a, b) => count[b] - count[a]).slice(0, max);
  labs.forEach((lab, i) => lab && out.set([...rgb(MASTER[nearest(lab, kept)]), 255], i * 4));
  return { w, h, data: out };
}

/** O que está errado num sprite. Vazio: serve. */
export function faults({ w, h, data }: Image, size: [number, number], folder: Folder, key = ''): string[] {
  if (w !== size[0] || h !== size[1]) return [`mede ${w}×${h}, e devia medir ${size.join('×')}`];
  const known = new Set(MASTER.map((c) => rgb(c).join())), used = new Set<string>(), out = new Set<string>();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [r, g, b, a] = data.subarray((y * w + x) * 4, (y * w + x) * 4 + 4);
    if (!a) continue;
    if (a !== 255) out.add('tem pixel meio transparente');
    if (!known.has(`${r},${g},${b}`)) out.add('tem cor fora da paleta');
    if (!isTile(key || folder) && Math.min(x, y, w - 1 - x, h - 1 - y) < MARGIN) out.add(`encosta na borda: faltam ${MARGIN} px de margem`);
    used.add(`${r},${g},${b}`);
  }
  if (!used.size) out.add('está vazio');
  if (used.size > MAX_COLORS[folder]) out.add(`usa ${used.size} cores, e o teto é ${MAX_COLORS[folder]}`);
  return [...out];
}

/** Todos os PNGs que o jogo carrega, com o tamanho que devem ter. `key`: o nome dele no jogo. */
export function sprites(): { key: string; folder: Folder; file: string; size: [number, number] }[] {
  const list = (folder: Folder) => (existsSync(join(ART, folder)) ? readdirSync(join(ART, folder)).filter((f) => f.endsWith('.png')).sort() : []);
  const cells = (n: number) => newPart(PARTS[n - 1], 'x').forma_celulas, span = (l: number[]) => (Math.max(...l) + 1) * 32;
  const one = (folder: Folder, path: string, w: number, h: number) => ({ key: path.slice(0, -4), folder, file: join(ART, path), size: [w, h] as [number, number] });
  return [
    ...list('parts').map((f) => one('parts', `parts/${f}`, span(cells(parseInt(f)).map((c) => c.dx)), span(cells(parseInt(f)).map((c) => c.dy)))),
    ...list('objects').map((f) => one('objects', `objects/${f}`, 256, 192)),
    ...list('clients').map((f) => one('clients', `clients/${f}`, 64, 64)),
    ...list('ship').map((f) => one('ship', `ship/${f}`, 224, 64)),
    ...list('world').map((f) => one('world', `world/${f}`, ...(WORLD[f.slice(0, -4)] ?? [0, 0]))),
    one('bench', 'bench.png', 256, 192),
  ];
}

if (import.meta.main) {
  const [a, b, size] = process.argv.slice(2);
  if (a === '--conferir') {
    const bad = sprites().flatMap((s) => faults(readPng(readFileSync(s.file)), s.size, s.folder, s.key).map((f) => `${s.key}: ${f}`));
    console.log(bad.join('\n') || `${sprites().length} sprites certos`);
    process.exitCode = bad.length ? 1 : 0;
  } else if (a === '--mundo') {
    for (const [name, size] of Object.entries(WORLD)) {
      const image = readPng(readFileSync(join(ART, '../../../../arte/bruto', `${name}.png`))), colors = new Set(Array.from({ length: image.w * image.h }, (_, i) => image.data[i * 4 + 3] && image.data.subarray(i * 4, i * 4 + 3).join())).size - 1;
      const bad = [...faults(image, size, 'world', `world/${name}`), ...(colors > MAX_COLORS.world ? [`${colors} cores`] : [])];
      if (bad.length) console.log(`${name}: ${bad.join(', ')}`), (process.exitCode = 1);
      else writeFileSync(join(ART, 'world', `${name}.png`), writePng(image));
    }
  } else if (a === '--paleta' && b) writeFileSync(b, writePng({ w: MASTER.length, h: 1, data: Uint8Array.from(MASTER.flatMap((c) => [...rgb(c), 255])) }));
  else if (a && b && /^\d+x\d+$/.test(size ?? '')) {
    const [w, h] = size.split('x').map(Number), image = readPng(readFileSync(a));
    if (image.w !== w || image.h !== h) throw new Error(`a entrada mede ${image.w}×${image.h}, e devia medir ${w}×${h}: gere no tamanho certo, reduzir borra`);
    const folder = b.endsWith('bench.png') ? 'bench' : b.includes('clients/') ? 'clients' : b.includes('ship/') ? 'ship' : b.includes('world/') ? 'world' : w > 64 || h > 64 ? 'objects' : 'parts', done = snapToPalette(image, MAX_COLORS[folder]);
    writeFileSync(b, writePng(done));
    console.log(faults(done, [w, h], folder, b.match(/world\/[^/]+(?=\.png$)/)?.[0]).join('\n') || 'serve');
  } else console.log('Uso no topo de tools/paleta.ts');
}
