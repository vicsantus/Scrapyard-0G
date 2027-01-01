import { describe, expect, it } from 'vitest';
import { CLIENT, DOCK, isFree, letterAt, MAP, ROOM, START, STATION_IDS, STATIONS, type StationId, stationAt, YARD } from '../src/engine/content/yard.ts';
import { BODY, cellOf, facingOf, follow, middle, nearestFree, pathTo, SPEED, walk } from '../src/engine/sim/walk.ts';

const cells = MAP.flatMap((l, y) => [...l].map((_, x) => ({ x, y }))), free = cells.filter((c) => isFree(c.x, c.y));
const long = (path: { x: number; y: number }[], from: { x: number; y: number }) => path.reduce((n, c, i) => { const a = path[i - 1] ?? from; return n + Math.hypot(c.x - a.x, c.y - a.y); }, 0);

describe('o mapa', () => {
  it('42×22, e o mesmo da regra', async () => {
    const { readFileSync } = await import('node:fs');
    expect(new Set(MAP.map((l) => l.length))).toEqual(new Set([42]));
    expect(MAP).toHaveLength(YARD.rows);
    expect(readFileSync(new URL('../docs/regras/mundo/ferro-velho.md', import.meta.url), 'utf8').split('```')[1].trim().split('\n')).toEqual(MAP);
  });
  it('todo lugar livre é alcançável', () => expect(free.filter((c) => !pathTo(START, [c]))).toEqual([]));
  it('toda estação tem frente livre, e de lá se olha para ela', () => {
    const look = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    for (const id of STATION_IDS) for (const c of STATIONS[id].front) {
      expect(isFree(c.x, c.y), `${id} ${c.x},${c.y}`).toBe(true);
      const [dx, dy] = id === 'ship' && c.y === 19 ? look.up : look[STATIONS[id].face];
      expect(stationAt(c.x + dx, c.y + dy), `${id} ${c.x},${c.y}`).toBe(id);
    }
  });
  it('dentro da oficina, a pior troca de estação leva até 2.5 s', () => {
    const rooms: StationId[] = ['strip', 'build', 'counter', 'office', 'bell', 'shelf', 'board'];
    const worst = Math.max(...rooms.flatMap((a) => STATIONS[a].front.flatMap((from) => rooms.map((b) => long(pathTo(from, STATIONS[b].front)!, from) / SPEED))));
    expect(worst).toBeLessThanOrEqual(2.5);
    expect(long(pathTo(START, STATIONS.strip.front)!, START) / SPEED).toBeLessThanOrEqual(3.2);
  });
  it('a frente do Balcão é por dentro, e o cliente chega por fora, da doca', () => {
    for (const c of [...STATIONS.counter.front, ...STATIONS.bell.front]) expect(c.y).toBe(5);
    expect([letterAt(CLIENT.x, CLIENT.y - 1), letterAt(DOCK.x, DOCK.y)]).toEqual(['C', 'K']);
    expect(pathTo(DOCK, [CLIENT])!.some((c) => letterAt(c.x, c.y) === '=')).toBe(true);
  });
  it('a oficina cabe inteira nas 12 telas do plano', () => {
    for (const [w, h] of [[600, 234], [800, 232], [800, 312], [800, 232], [555, 234], [600, 238], [639, 258], [667, 327], [480, 246], [640, 292], [500, 326], [480, 246]]) expect(ROOM.w * 32 <= w && ROOM.h * 32 <= h, `${w}×${h}`).toBe(true);
  });
});

describe('andar', () => {
  it('ninguém atravessa parede, nem com o passo de uma aba que ficou parada', () => {
    for (const ms of [16, 100, 1000, 60_000]) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      let at = middle(START);
      for (let i = 0; i < 200; i++) {
        at = walk(at, dx, dy, ms);
        for (const a of [-1, 1]) for (const b of [-1, 1]) expect(isFree(Math.floor(at.x + a * BODY.x), Math.floor(at.y + b * BODY.y))).toBe(true);
      }
    }
  });
  it('encostado na parede, desliza em vez de parar; e em diagonal não anda mais depressa', () => {
    const wall = { x: 5.5, y: 4.21 }, next = walk(wall, 1, -1, 100);
    expect([next.y, next.x > wall.x]).toEqual([wall.y, true]);
    const open = middle(START), a = walk(open, 1, 0, 200), b = walk(open, 1, 1, 200);
    expect(Math.hypot(b.x - open.x, b.y - open.y)).toBeCloseTo(a.x - open.x, 5);
    expect(walk(open, 0, 0, 100)).toBe(open);
  });
  it('o caminho chega ao meio do último bloco no tempo certo, e diz para onde olha', () => {
    const path = pathTo(START, STATIONS.build.front)!, total = (long(path, START) / SPEED) * 1000;
    let s = { at: middle(START), path: path as readonly { x: number; y: number }[], face: null as string | null }, ms = 0;
    for (; s.path.length && ms < 10_000; ms += 16) { s = follow(s.at, s.path, 16); expect(isFree(cellOf(s.at).x, cellOf(s.at).y)).toBe(true); }
    expect(s.at).toEqual(middle(path.at(-1)!));
    expect(Math.abs(ms - total)).toBeLessThan(40);
    expect(follow(s.at, [], 16).face).toBeNull();
    expect([facingOf(1, 0), facingOf(-1, 1), facingOf(0, -1), facingOf(0, 1)]).toEqual(['right', 'left', 'up', 'down']);
  });
  it('sem quina cortada, e lugar fechado manda para o livre mais perto', () => {
    for (const goal of [STATIONS.office.front, STATIONS.tug.front, [CLIENT]]) { let a = START as { x: number; y: number }; for (const c of pathTo(START, goal)!) { expect(isFree(a.x, c.y) && isFree(c.x, a.y)).toBe(true); a = c; } }
    expect(pathTo(START, [{ x: 0, y: 0 }])).toBeNull();
    expect(isFree(nearestFree(22, 12).x, nearestFree(22, 12).y)).toBe(true);
    expect(nearestFree(9.4, 10.2)).toEqual({ x: 9, y: 10 });
  });
});

describe('quina', () => {
  it('raspando na porta de um bloco, escorrega para o vão e passa', () => {
    for (const y of [5.15, 5.95]) { // dentro da linha da porta, com o corpo batendo na parede de cima ou na de baixo
      let at = { x: 15.5, y };
      for (let i = 0; i < 20; i++) at = walk(at, 1, 0, 50);
      expect(at.x, `de ${y}`).toBeGreaterThan(17);
    }
  });
  it('contra a parede sem vão, não sai do lugar', () => expect(walk({ x: 15.5, y: 6.3 }, 1, 0, 400).y).toBe(6.3));
});
