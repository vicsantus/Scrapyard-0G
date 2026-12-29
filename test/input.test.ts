import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Action, createController, SLOTS } from '../src/ui/input/pointerController.ts';

let log: string[], c: ReturnType<typeof createController>;
/** Apertar e soltar acompanham todo gesto; só o teste deles os escuta. */
let raw = false;
const say = (a: Action) => (a.type === 'press' || a.type === 'release') && !raw ? 0 : log.push(a.type === 'slot' ? `slot ${a.slot}` : a.type === 'wheel' ? `wheel ${a.down ? 'down' : 'up'} ${a.x},${a.y}` : 'x' in a ? `${a.type} ${a.x},${a.y}` : a.type);
beforeEach(() => {
  vi.useFakeTimers();
  log = [];
  c = createController(say, (x, y) => x < 10 && y < 10); // a peça está no canto
});
afterEach(() => void vi.useRealTimers());
const p = (pointerId: number, x: number, y: number, buttons = 1, button = 0, touch = false) => ({ pointerId, x, y, buttons, button, touch, slop: touch ? 8 : 4, time: 0 });
const key = (k: string, more = {}) => c.key({ key: k, repeat: false, typing: false, command: false, ...more });

describe('ponteiro', () => {
  it('apertar e soltar chegam sempre, parado ou arrastando, e a interrupção também', () => {
    raw = true;
    c.down(p(1, 5, 5));
    vi.advanceTimersByTime(400);
    c.up(p(1, 5, 5, 0));
    c.down(p(1, 5, 5));
    c.move(p(1, 20, 5));
    c.up(p(1, 20, 5, 0));
    c.down(p(1, 5, 5));
    c.cancel(1);
    raw = false;
    expect(log).toEqual(['press 5,5', 'hold 5,5', 'release 5,5', 'press 5,5', 'grab 5,5', 'move 20,5', 'drop 20,5', 'release 20,5', 'press 5,5', 'cancel']);
  });

  it('pega, move e solta; fora da peça só avisa que não há nada', () => {
    c.down(p(1, 50, 50));
    c.down(p(1, 5, 5));
    c.move(p(1, 20, 20));
    c.up(p(1, 30, 30, 0));
    c.move(p(1, 40, 40, 0));
    expect(log).toEqual(['miss 50,50', 'grab 5,5', 'move 20,20', 'drop 30,30', 'point 40,40']);
  });

  it('sem passar da folga é toque, e um arraste nunca volta a ser toque', () => {
    c.down(p(1, 5, 5));
    c.move(p(1, 8, 5));
    c.up(p(1, 8, 5, 0));
    expect(log).toEqual(['tap 5,5']);
    log.length = 0;
    c.down(p(1, 5, 5, 1, 0, true));
    c.move(p(1, 12, 5, 1, 0, true)); // 7 de 8: ainda é toque no dedo
    c.move(p(1, 14, 5, 1, 0, true));
    c.move(p(1, 5, 5, 1, 0, true));
    c.up(p(1, 5, 5, 0, 0, true));
    expect(log).toEqual(['grab 5,5', 'move 14,5', 'move 5,5', 'drop 5,5']);
  });

  it('segurar 0.35 s avisa uma vez; depois ainda dá para arrastar', () => {
    c.down(p(1, 5, 5, 1, 0, true));
    vi.advanceTimersByTime(349);
    expect(log).toEqual([]);
    vi.advanceTimersByTime(1);
    c.up(p(1, 5, 5, 0, 0, true));
    expect(log).toEqual(['hold 5,5']);
    log.length = 0;
    c.down(p(1, 5, 5));
    c.move(p(1, 20, 5));
    vi.advanceTimersByTime(1000);
    expect(log).toEqual(['grab 5,5', 'move 20,5']);
  });

  it('segundo dedo, ou mouse junto com toque, não solta nem rouba a peça', () => {
    c.down(p(1, 5, 5));
    c.move(p(1, 20, 20));
    c.down(p(2, 6, 6));
    c.move(p(2, 60, 60));
    c.up(p(2, 60, 60, 0));
    c.cancel(2);
    c.move(p(1, 7, 7));
    c.up(p(1, 8, 8, 0));
    expect(log).toEqual(['grab 5,5', 'move 20,20', 'move 7,7', 'drop 8,8']);
  });

  it('botão direito com o esquerdo apertado gira uma vez por clique, sem soltar', () => {
    c.down(p(1, 5, 5));
    c.move(p(1, 5, 5, 3));
    c.move(p(1, 6, 6, 3));
    c.move(p(1, 6, 6, 1));
    c.move(p(1, 6, 6, 3));
    expect(log.filter((a) => a === 'rotate')).toHaveLength(2);
    expect(log[0]).toBe('grab 5,5'); // girar já é pegar
    expect(log.some((a) => a.startsWith('drop') || a.startsWith('tap'))).toBe(false);
  });

  it('soltar o esquerdo com o direito ainda apertado solta a peça: o navegador não manda pointerup aí', () => {
    c.down(p(1, 5, 5));
    c.move(p(1, 9, 9, 3));
    c.move(p(1, 9, 9, 2));
    c.up(p(1, 9, 9, 0));
    expect(log).toEqual(['grab 5,5', 'rotate', 'move 9,9', 'drop 9,9']);
  });

  it('botão direito não pega a peça', () => {
    c.down(p(1, 5, 5, 2, 2));
    expect(log).toEqual([]);
  });

  it('pointercancel devolve; a perda de captura depois de soltar não faz nada', () => {
    c.down(p(1, 5, 5));
    c.move(p(1, 20, 5));
    c.cancel(1);
    c.down(p(1, 5, 5));
    c.up(p(1, 5, 5, 0));
    c.cancel(1);
    c.down(p(1, 5, 5));
    c.cancel(1); // ainda não tinha pegado, mas quem estava segurando precisa saber
    expect(log).toEqual(['grab 5,5', 'move 20,5', 'cancel', 'tap 5,5', 'cancel']);
  });
});

describe('teclado e roda', () => {
  it('R gira, setas movem, 8 e 9 trocam a ferramenta, Esc avisa', () => {
    for (const k of ['r', 'R', 'ArrowLeft', 'ArrowDown', '1', '9', '0', ' ', 'm', 'T', 'Escape', 'x']) key(k);
    expect(log).toEqual(['rotate', 'rotate', 'nudge -1,0', 'nudge 0,1', 'slot 1', 'slot 9', 'power', 'flip', 'tip', 'escape']);
  });

  it('com a peça na mão, Esc solta o ponteiro, e as setas esperam', () => {
    c.down(p(1, 5, 5));
    c.move(p(1, 20, 5));
    key('ArrowLeft');
    key('Escape');
    c.up(p(1, 9, 9, 0));
    expect(log).toEqual(['grab 5,5', 'move 20,5', 'escape']);
  });

  it('digitando em um campo, com Ctrl ou com a tecla presa, R não gira', () => {
    key('r', { typing: true });
    key('r', { command: true });
    key('r', { repeat: true });
    key(' ', { typing: true }); // também quando o foco está num botão: Espaço é dele
    key(' ', { repeat: true });
    expect(log).toEqual([]);
  });

  it('uma girada de roda ou de touchpad vale um passo', () => {
    for (const time of [1000, 1016, 1032, 1100, 1400]) c.wheel({ x: 3, y: 4, down: time < 1200, time });
    expect(log).toEqual(['wheel down 3,4', 'wheel up 3,4']);
  });
});

it('de 1 a 7 a barra é igual nos dois lados; só 8 e 9 mudam', () => {
  expect(SLOTS.strip.slice(0, 7)).toEqual(SLOTS.build.slice(0, 7));
  expect([SLOTS.strip.slice(7), SLOTS.build.slice(7)]).toEqual([['cutter', 'pliers'], ['torch', 'patch']]);
});
