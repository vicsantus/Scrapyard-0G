// A cara dos 9 fios: cor, listra e símbolo. A cor nunca vem sozinha. Regra: docs/regras/bancada/oficio.md
import type { WireLook } from '../../engine/content/objects.ts';
import { type Color, PALETTE } from './palette.ts';

/** `rim`: o contorno. `beat`: a cada quantos pixels a listra se repete, e `on`, quantos ela ocupa. */
interface Wire { color: Color; stripe: Color; rim: Color; beat: number; on: number }
const plain = (color: Color, stripe: Color = color, beat = 1, on = 0): Wire => ({ color, stripe, rim: PALETTE.ink, beat, on });
const { white, ink } = PALETTE;
/** Em cada chicote: um liso, um listrado, e o que sai por último, escuro com traços claros. A listra sai 2 px mais larga que `on`, por causa da espessura do fio. */
const SOLID = plain(white), STRIPED = plain(white, ink, 6, 1), LAST: Wire = { color: ink, stripe: white, rim: white, beat: 10, on: 1 };

export const WIRES: Record<'color' | 'contrast', Record<WireLook, Wire>> = {
  color: {
    red: plain(PALETTE.pin), blue: plain(PALETTE.tape, white, 6, 2), earth: plain(ink, PALETTE.energy, 8, 4),
    cyan: plain(PALETTE.fluid), violet: plain(PALETTE.fused, white, 5, 1), amber: plain(PALETTE.gold, PALETTE.crooked, 8, 4),
    vein: plain(PALETTE.pirata), fiber: plain(PALETTE.organica, PALETTE.baked, 6, 2), nerve: plain(PALETTE.target, white, 4, 2),
  },
  contrast: { red: SOLID, blue: STRIPED, earth: LAST, cyan: SOLID, violet: STRIPED, amber: LAST, vein: SOLID, fiber: STRIPED, nerve: LAST },
};

/** O símbolo no terminal, em 6×6. Humanos: mais, onda e terra. Alienígenas: triângulo, losango e quadrado. Orgânicos: gota, duas fibras e raio. */
export const GLYPHS: Record<WireLook, string> = {
  red: '..##..|..##..|######|######|..##..|..##..', blue: '......|.##..#|#..##.|......|.##..#|#..##.', earth: '..##..|..##..|######|......|.####.|..##..',
  cyan: '..##..|..##..|.#..#.|.#..#.|#....#|######', violet: '..##..|.#..#.|#....#|#....#|.#..#.|..##..', amber: '######|#....#|#....#|#....#|#....#|######',
  vein: '..##..|.####.|######|######|######|.####.', fiber: '##..##|##..##|##..##|##..##|##..##|##..##', nerve: '...##.|..##..|.####.|...##.|..##..|.##...',
};
