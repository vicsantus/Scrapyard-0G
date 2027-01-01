import { describe, expect, it } from 'vitest';
import { isFree, letterAt, MAP, ROOM, STATION_IDS, STATIONS, stationAt, YARD } from '../src/engine/content/yard.ts';
import { middle } from '../src/engine/sim/walk.ts';
import { aim, glide, inRoom } from '../src/ui/world/camera.ts';
import { B, FLAT, THINGS } from '../src/ui/world/scenery.ts';
import { centerOf, createKeys, targetAt } from '../src/ui/world/yardInput.ts';
import { readPng } from '../tools/png.ts';
import { sprites } from '../tools/paleta.ts';
import { readFileSync } from 'node:fs';

const size = new Map(sprites().filter((s) => s.folder === 'world').map((s) => [s.key.slice(6), s.size]));
const key = (o: Partial<{ key: string; repeat: boolean; typing: boolean; command: boolean }>) => ({ key: 'w', repeat: false, typing: false, command: false, ...o });

describe('cenário', () => {
  it('todo desenho citado existe, e a pessoa tem 3 vistas de 3 quadros', () => {
    for (const [name] of [...THINGS, ...FLAT]) expect(size.has(name), name).toBe(true);
    for (const s of sprites().filter((q) => q.key.startsWith('world/walk-'))) {
      const { w, data } = readPng(readFileSync(s.file)), frames = Array.from({ length: 9 }, (_, n) => Array.from({ length: 48 * 32 }, (_, i) => data.slice(((i >> 5) * w + n * 32 + (i & 31)) * 4, ((i >> 5) * w + n * 32 + (i & 31)) * 4 + 4).join()).join());
      expect(new Set(frames).size, s.key).toBe(9);
    }
  });
  it('todo bloco fechado tem um desenho em cima: ninguém bate no vazio', () => {
    const boxes = THINGS.map(([name, x, row]) => { const [w, h] = name === 'furnace' ? [96, 128] : size.get(name)!; return { x0: x, x1: x + w / B, y0: row + 1 - h / B, y1: row + 1 }; }), bare: string[] = [];
    MAP.forEach((l, y) => [...l].forEach((c, x) => { if (!isFree(x, y) && !'~#N'.includes(c) && !boxes.some((b) => x + 0.5 > b.x0 && x + 0.5 < b.x1 && y + 0.9 > b.y0 && y < b.y1)) bare.push(`${c} ${x},${y}`); }));
    expect(bare).toEqual([]);
  });
  it('e nenhum desenho em pé se apoia em bloco por onde se anda', () => {
    const open = THINGS.flatMap(([name, x, row]) => { const w = name === 'furnace' ? 96 : size.get(name)![0], y = Math.floor(row + 0.4); return Array.from({ length: Math.max(1, Math.round(w / B - 0.5)) }, (_, i) => [name, Math.floor(x + 0.5 + i), y] as const); }).filter(([, x, y]) => isFree(x, y));
    expect(open).toEqual([]);
  });
});

describe('câmera', () => {
  it('na oficina, a oficina inteira cabe sob a barra; fora, para na borda do mapa', () => {
    for (const [w, h, top] of [[600, 270, 36], [800, 280, 48], [555, 270, 36], [480, 270, 24], [1024, 288, 24]]) {
      for (const x of [4.5, 9.5, 15.5]) { const c = aim({ x, y: 4.5 }, { w, h, top }); expect([c.x <= ROOM.x * B, c.x + w >= (ROOM.x + ROOM.w) * B, c.y + top <= ROOM.y * B, c.y + h >= (ROOM.y + ROOM.h) * B], `${w}×${h}`).toEqual([true, true, true, true]); }
      for (const at of [{ x: 1.5, y: 20 }, { x: 40, y: 1.5 }, { x: 40, y: 20 }]) { const c = aim(at, { w, h, top }); expect(c.x >= 0 && c.x + w <= YARD.cols * B && c.y >= -top && c.y + h <= YARD.rows * B).toBe(true); }
    }
    expect([inRoom(middle(STATIONS.office.front[0])), inRoom({ x: 9.5, y: 10.5 })]).toEqual([true, false]);
  });
  it('chega ao alvo e para', () => { let c = { x: 0, y: 0 }; for (let i = 0; i < 90; i++) c = glide(c, { x: 300, y: -40 }, 16); expect(c).toEqual({ x: 300, y: -40 }); });
});

describe('entrada', () => {
  it('tocar no meio de cada estação a escolhe, na escala de todo aparelho; e nenhum alvo é menor que 44 px CSS', () => {
    for (const unit of [1, 4 / 3, 2, 4]) for (const id of STATION_IDS) {
      const c = centerOf(id), y = MAP.findIndex((l) => l.includes(STATIONS[id].letter)) * B + 16;
      expect(targetAt(c.x, y, unit), `${id} a ${unit}`).toEqual({ station: id });
    }
    const bell = { x: 11 * B + 16, y: 6 * B + 10 }; // 32 px de arte: no Android a 1 px CSS, o alvo cresce para os lados
    expect(targetAt(bell.x + 20, bell.y, 1)).toEqual({ station: 'bell' });
    expect(targetAt(9.5 * B, 12.5 * B, 1)).toEqual({ x: 9.5, y: 12.5 });
  });
  it('teclas: setas e WASD somam, E usa, Esc abre o menu, e a tecla do campo é do campo', () => {
    const k = createKeys();
    expect([k.down(key({ key: 'ArrowLeft' })), k.down(key({ key: 'W' })), k.way()]).toEqual(['move', 'move', { x: -1, y: -1 }]);
    k.up('ArrowLeft'); k.down(key({ key: 's' }));
    expect(k.way()).toEqual({ x: 0, y: 0 });
    k.clear();
    expect([k.down(key({ key: 'e' })), k.down(key({ key: 'Enter' })), k.down(key({ key: ' ' })), k.down(key({ key: 'e', repeat: true })), k.down(key({ key: 'Escape' })), k.down(key({ key: 'm' }))]).toEqual(['use', 'use', 'use', null, 'menu', null]);
    expect([k.down(key({ typing: true })), k.down(key({ command: true })), k.way()]).toEqual([null, null, { x: 0, y: 0 }]);
  });
  it('as letras das estações não se repetem', () => { expect(new Set(STATION_IDS.map((id) => STATIONS[id].letter)).size).toBe(STATION_IDS.length); expect(stationAt(0, 0)).toBeNull(); expect(letterAt(-1, 50)).toBe('~'); });
});
