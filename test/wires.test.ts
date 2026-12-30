import { describe, expect, it } from 'vitest';
import { OBJECTS, type WireLook } from '../src/engine/content/objects.ts';
import { PALETTE } from '../src/ui/canvas/palette.ts';
import { GLYPHS, WIRES } from '../src/ui/canvas/wires.ts';

const LOOKS = Object.keys(GLYPHS) as WireLook[];
/** Como o fio se vê: base, listra e ritmo dela. */
const pattern = (o: (typeof WIRES)['color'][WireLook]) => (o.on ? [o.color, o.stripe, o.beat, o.on] : [o.color]).join();

describe('fios', () => {
  it('são 9, cada um com símbolo próprio de 6×6', () => {
    expect([LOOKS.length, new Set(Object.values(GLYPHS)).size]).toEqual([9, 9]);
    for (const [look, g] of Object.entries(GLYPHS)) { const rows = g.split('|'); expect([rows.length, ...new Set(rows.map((r) => r.length))], look).toEqual([6, 6]); expect(g.split('#').length - 1, look).toBeGreaterThan(7); }
  });
  it('os que aparecem juntos se distinguem sem a cor, pelo símbolo e, em alto contraste, também pelo padrão', () => {
    const sets = Object.values(OBJECTS).map((o) => o.fixadores.flatMap((f) => (f.kind === 'wire' ? [f.look] : []))).filter((l) => l.length > 1);
    expect(sets.length).toBe(4);
    for (const looks of sets) expect(new Set(looks.map((l) => pattern(WIRES.contrast[l]))).size).toBe(looks.length);
  });
  it('alto contraste é só branco e quase preto', () => { for (const l of LOOKS) { const { color, stripe, rim } = WIRES.contrast[l]; expect([color, stripe, rim].every((c) => c === PALETTE.white || c === PALETTE.ink), l).toBe(true); expect(rim).not.toBe(color); } });
});
