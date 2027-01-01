import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CLIENT_IDS } from '../src/engine/types/schema.ts';
import { MASTER } from '../src/ui/canvas/palette.ts';
import { faults, snapToPalette, sprites } from '../tools/paleta.ts';
import { type Image, readPng, writePng } from '../tools/png.ts';

const paint = (w: number, h: number, at: (x: number, y: number) => number[]): Image => ({ w, h, data: Uint8Array.from(Array.from({ length: w * h }, (_, i) => at(i % w, Math.floor(i / w))).flat()) });
/** Um quadrado de `color` com margem de `m`. */
const square = (color: number[], m = 2) => paint(32, 32, (x, y) => (Math.min(x, y, 31 - x, 31 - y) < m ? [0, 0, 0, 0] : color));

describe('paleta', () => {
  it('38 cores diferentes, em minúsculas', () => {
    expect(new Set(MASTER).size).toBe(38);
    expect(MASTER.every((c) => /^#[0-9a-f]{6}$/.test(c))).toBe(true);
  });
  it('cada cor da paleta fica onde está, e uma cor de fora vai para a parecida', () => {
    const strip = paint(38, 1, (x) => [1, 3, 5].map((i) => parseInt(MASTER[x].slice(i, i + 2), 16)).concat(255));
    expect(snapToPalette(strip, 38).data).toEqual(strip.data);
    expect([...snapToPalette(square([255, 110, 60, 255]), 15).data.subarray((16 * 32 + 16) * 4, (16 * 32 + 16) * 4 + 4)]).toEqual([0xff, 0x6a, 0x3a, 255]);
  });
  it('o teto de cores corta as menos usadas, e meio transparente vira um dos dois', () => {
    const many = paint(32, 32, (x, y) => [1, 3, 5].map((i) => parseInt(MASTER[y].slice(i, i + 2), 16)).concat(x < 2 ? 100 : 200)), done = snapToPalette(many, 6);
    const seen = new Set<string>();
    for (let i = 0; i < 1024; i++) if (done.data[i * 4 + 3]) seen.add(done.data.subarray(i * 4, i * 4 + 4).join());
    expect(seen.size).toBeLessThanOrEqual(6);
    expect([...seen].every((c) => c.endsWith(',255'))).toBe(true);
  });
});

describe('sprite', () => {
  it('diz o que está errado', () => {
    const good = [0xff, 0x6a, 0x3a, 255];
    expect(faults(square(good), [32, 32], 'parts')).toEqual([]);
    expect(faults(square(good), [64, 32], 'parts')[0]).toContain('devia medir 64×32');
    expect(faults(square(good, 1), [32, 32], 'parts')[0]).toContain('margem');
    expect(faults(square([1, 2, 3, 255]), [32, 32], 'parts')).toEqual(['tem cor fora da paleta']);
    expect(faults(square([0, 0, 0, 0]), [32, 32], 'parts')).toEqual(['está vazio']);
  });
  it('PNG vai e volta igual', () => { const image = square([12, 200, 7, 255]); expect(readPng(writePng(image))).toEqual(image); });
  it('cada cliente tem as 4 caras, e nenhuma é igual a outra', () => {
    const faces = sprites().filter((s) => s.folder === 'clients');
    expect(faces.map((s) => s.key).sort()).toEqual(CLIENT_IDS.flatMap((c) => ['bright', 'smile', 'sigh', 'angry'].map((f) => `clients/${c}-${f}`)).sort());
    expect(new Set(faces.map((s) => readFileSync(s.file).toString('base64'))).size).toBe(32);
  });
  it('a nave tem os 4 estados, e nenhum é igual a outro', () => {
    const ship = sprites().filter((s) => s.folder === 'ship');
    expect(ship.map((s) => s.key)).toEqual([0, 1, 2, 3].map((n) => `ship/${n}`));
    expect(new Set(ship.map((s) => readFileSync(s.file).toString('base64'))).size).toBe(4);
  });
  it('todo PNG do jogo serve', () => expect(sprites().flatMap((s) => faults(readPng(readFileSync(s.file)), s.size, s.folder, s.key).map((f) => `${s.key}: ${f}`))).toEqual([]));
  it('só o ladrilho do mundo pode encostar na borda', () => {
    const good = [0xff, 0x6a, 0x3a, 255];
    expect(faults(square(good, 0), [32, 32], 'world', 'world/floor0')).toEqual([]);
    expect(faults(square(good, 0), [32, 32], 'world', 'world/stone')[0]).toContain('margem');
  });
});
