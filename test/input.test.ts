import { beforeEach, describe, expect, it } from 'vitest';
import { type Action, createController } from '../src/ui/input/pointerController.ts';

let log: string[], c: ReturnType<typeof createController>;
const say = (a: Action) => log.push('x' in a ? `${a.type} ${a.x},${a.y}` : a.type);
beforeEach(() => {
  log = [];
  c = createController(say, (x, y) => x < 10 && y < 10); // o bloco está no canto
});
const p = (pointerId: number, x: number, y: number, buttons = 1, button = 0) => ({ pointerId, x, y, buttons, button });
const key = (k: string, more = {}) => c.key({ key: k, repeat: false, typing: false, command: false, ...more });

describe('ponteiro', () => {
  it('pega, move e solta; fora do bloco não pega', () => {
    c.down(p(1, 50, 50));
    c.down(p(1, 5, 5));
    c.move(p(1, 20, 20));
    c.up(p(1, 30, 30, 0));
    c.move(p(1, 40, 40, 0));
    expect(log).toEqual(['grab 5,5', 'move 20,20', 'drop 30,30']);
  });

  it('segundo dedo, ou mouse junto com toque, não solta nem rouba o bloco', () => {
    c.down(p(1, 5, 5));
    c.down(p(2, 6, 6));
    c.move(p(2, 60, 60));
    c.up(p(2, 60, 60, 0));
    c.cancel(2);
    c.move(p(1, 7, 7));
    c.up(p(1, 8, 8, 0));
    expect(log).toEqual(['grab 5,5', 'move 7,7', 'drop 8,8']);
  });

  it('botão direito com o esquerdo apertado gira uma vez por clique, sem soltar', () => {
    c.down(p(1, 5, 5));
    c.move(p(1, 5, 5, 3));
    c.move(p(1, 6, 6, 3));
    c.move(p(1, 6, 6, 1));
    c.move(p(1, 6, 6, 3));
    expect(log.filter((a) => a === 'rotate')).toHaveLength(2);
    expect(log.some((a) => a.startsWith('drop'))).toBe(false);
  });

  it('soltar o esquerdo com o direito ainda apertado solta o bloco: o navegador não manda pointerup aí', () => {
    c.down(p(1, 5, 5));
    c.move(p(1, 9, 9, 3));
    c.move(p(1, 9, 9, 2));
    c.up(p(1, 9, 9, 0));
    expect(log).toEqual(['grab 5,5', 'rotate', 'move 9,9', 'drop 9,9']);
  });

  it('botão direito não pega o bloco', () => {
    c.down(p(1, 5, 5, 2, 2));
    expect(log).toEqual([]);
  });

  it('pointercancel devolve; a perda de captura depois de soltar não faz nada', () => {
    c.down(p(1, 5, 5));
    c.cancel(1);
    c.down(p(1, 5, 5));
    c.up(p(1, 9, 9, 0));
    c.cancel(1);
    expect(log).toEqual(['grab 5,5', 'cancel', 'grab 5,5', 'drop 9,9']);
  });
});

describe('teclado e roda', () => {
  it('R gira, setas movem, Esc abre o menu', () => {
    for (const k of ['r', 'R', 'ArrowLeft', 'ArrowDown', 'Escape', 'x']) key(k);
    expect(log).toEqual(['rotate', 'rotate', 'nudge -1,0', 'nudge 0,1', 'menu']);
  });

  it('com o bloco na mão, Esc só devolve o bloco, e as setas esperam', () => {
    c.down(p(1, 5, 5));
    key('ArrowLeft');
    key('Escape');
    c.up(p(1, 9, 9, 0));
    expect(log).toEqual(['grab 5,5', 'cancel']);
  });

  it('digitando em um campo, com Ctrl ou com a tecla presa, R não gira', () => {
    key('r', { typing: true });
    key('r', { command: true });
    key('r', { repeat: true });
    expect(log).toEqual([]);
  });

  it('uma girada de roda ou de touchpad vale um giro', () => {
    for (const time of [1000, 1016, 1032, 1100, 1400]) c.wheel(time);
    expect(log).toEqual(['rotate', 'rotate']);
  });
});
