import { describe, expect, it } from 'vitest';
import { cut, heat, pull, rub, scrub, startWork, stroke, turn, tune, type Work, WORK } from '../src/engine/sim/work.ts';

/** Repete o gesto a cada 20 ms, por `seconds` ou até acabar. */
function play(seconds: number, step: (w: Work, t: number, k: number) => Work, w = startWork(0)): Work & { took: number } {
  let t = 0;
  while (t < seconds * 1000 && !w.done && !w.hurt) { t += 20; w = step(w, t, t / 1000); }
  return { ...w, took: t / 1000 };
}

describe('parafuso', () => {
  const spin = (speed: number, right = true, base = 0) => play(5, (w, t) => turn(w, speed * 0.02, t, right), startWork(0, base));
  it('2 voltas em bom ritmo soltam sem marca', () => {
    for (const speed of [0.5, 1, 1.9]) expect(spin(speed)).toMatchObject({ done: true, hurt: false });
    expect(spin(1).took).toBeCloseTo(2, 1);
  });
  it('depressa demais, espana; um tranco curto só assusta', () => {
    expect(spin(4)).toMatchObject({ done: false, hurt: true });
    const jolt = play(0.1, (w, t) => turn(w, 0.08, t, true));
    expect([jolt.hurt, jolt.strain > 0]).toEqual([false, true]);
  });
  it('sentido errado ou ponteira errada não anda, e insistir por meia volta espana', () => {
    const wrong = spin(-1), tip = spin(1, false);
    for (const w of [wrong, tip]) { expect(w).toMatchObject({ progress: 0, hurt: true }); expect(w.took).toBeCloseTo(0.5, 1); }
  });
  it('o meio espanado começa tenso, e aguenta quem vai com calma', () => {
    expect(spin(1, true, 40)).toMatchObject({ done: true, hurt: false });
    expect(spin(3, true, 40).took).toBeLessThan(spin(3).took);
    expect(play(3, (w, t) => turn(w, 0, t, true), startWork(0, 40)).strain).toBe(40); // descansar não conserta
  });
});

describe('corte', () => {
  const along = (speed: number, off = 0, tolerance: number = WORK.seam.off) => play(8, (w, t, s) => cut(w, speed * s, off, 2, t, tolerance));
  it('na linha e no ritmo, sai limpo; devagar também', () => { for (const speed of [0.4, 1, 1.9]) expect(along(speed)).toMatchObject({ done: true, hurt: false }); });
  it('depressa ou fora da linha, risca', () => {
    expect(along(4)).toMatchObject({ hurt: true });
    expect(along(1, 0.25)).toMatchObject({ hurt: true });
    expect(along(1, 0.15)).toMatchObject({ done: true, hurt: false });
    expect(along(1, 0.15, WORK.seam.narrow)).toMatchObject({ hurt: true }); // com cano atrás
  });
  it('parar em cima do fim basta', () => expect(cut(startWork(0), 1.95, 0, 2, 2000)).toMatchObject({ progress: 1, done: true }));
  it('voltar atrás não desfaz nem conta de novo', () => {
    let w = cut(startWork(0), 1, 0, 2, 1000, 0.2);
    w = cut(w, 0.4, 0, 2, 1500, 0.2);
    expect(w.progress).toBeCloseTo(0.5);
  });
});

describe('válvula', () => {
  const hold = (at: number, seconds = 3) => play(seconds, (w, t) => tune(w, at, t, 0.6, 0.1));
  it('parar 0.8 s na faixa certa solta', () => { expect(hold(0.6)).toMatchObject({ done: true, hurt: false }); expect(hold(0.6).took).toBeCloseTo(0.8, 1); });
  it('fora da faixa não acontece nada; sair dela zera a contagem', () => {
    expect(hold(0.5)).toMatchObject({ done: false, progress: 0, hurt: false });
    const almost = tune(tune(startWork(0), 0.6, 700, 0.6, 0.1), 0.3, 720, 0.6, 0.1);
    expect(almost.progress).toBe(0);
  });
  it('forçar o batente empena, dos dois lados', () => {
    for (const sign of [1, -1]) expect(play(2, (w, t, s) => tune(w, sign > 0 ? 1 + s : -s, t, 0.6, 0.1))).toMatchObject({ hurt: true });
    expect(play(0.1, (w, t) => tune(w, 1.02, t, 0.6, 0.1)).hurt).toBe(false); // encostar não
  });
});

describe('núcleo', () => {
  it('ciclo de 4 s: 2.2 frio, 0.4 aviso, 1.4 quente', () => expect([0, 2199, 2200, 2599, 2600, 3999, 4000].map(heat)).toEqual(['cold', 'cold', 'warn', 'warn', 'hot', 'hot', 'cold']));
  it('no frio, sobe 1.5 bloco e sai limpo', () => expect(play(3, (w, t, s) => pull(w, s, 0, t))).toMatchObject({ done: true, hurt: false }));
  it('mover quente queima; parado no quente, não', () => {
    const hot = startWork(2600), moved = play(2, (w, t, s) => pull(w, s, 0, 2600 + t), hot);
    expect(moved).toMatchObject({ done: false, hurt: true });
    const still = play(1.3, (w, t) => pull(w, 0, 0, 2600 + t), hot);
    expect(still).toMatchObject({ hurt: false, strain: 0 });
  });
  it('sair do trilho queima', () => expect(play(1.4, (w, t, s) => pull(w, s * 0.5, 0.7, t))).toMatchObject({ hurt: true }));
});

describe('peça viva', () => {
  const pet = (speed: number) => play(6, (w, t) => stroke(w, speed * 0.02, t));
  it('devagar acalma; parado ou lento demais não adianta', () => {
    expect(pet(1)).toMatchObject({ done: true, hurt: false });
    expect(pet(1).took).toBeCloseTo(2.5, 1);
    expect(pet(0.3)).toMatchObject({ done: false, progress: 0, hurt: false });
  });
  it('esfregar depressa machuca', () => expect(pet(4)).toMatchObject({ done: false, hurt: true }));
});

describe('polir', () => {
  const cells = Array.from({ length: 32 }, (_, i) => i);
  it('2 passadas em 90% bastam', () => {
    let mask = scrub(32);
    for (const i of cells.slice(0, 29)) mask = rub(rub(mask, i), i);
    expect(mask).toMatchObject({ progress: 1, done: true, hurt: false });
    expect(rub(scrub(32), 0).progress).toBe(0); // uma só não limpa
  });
  it('6 passadas em mais de 20% da área riscam', () => {
    let mask = scrub(32);
    for (const i of cells.slice(0, 6)) for (let k = 0; k < 6; k++) mask = rub(mask, i);
    expect(mask.hurt).toBe(false);
    for (let k = 0; k < 6; k++) mask = rub(mask, 6);
    expect(mask.hurt).toBe(true);
  });
});
