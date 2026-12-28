import { describe, expect, it } from 'vitest';
import { newPart } from '../src/engine/content/parts.ts';
import { facingJoints, lay, problem } from '../src/engine/sim/grid.ts';
import type { Conexao, Posicionada } from '../src/engine/types/schema.ts';
import { at } from './helpers.ts';

const joint = (a: string, sa: string, b: string, sb: string): Conexao => ({ peca_a_id: a, socket_a_id: sa, peca_b_id: b, socket_b_id: sb, tipo_acabamento: 'SOLDA_LIMPA' });

describe('grade', () => {
  it('girar leva células e sockets juntos, e quatro giros voltam ao começo', () => {
    const cano = newPart('peca.01', 'a'); // 2×1, O00E L10F S00
    const turn = (rotacao_graus: 0 | 90 | 180 | 270) => lay({ peca: cano, grid_x: 0, grid_y: 0, rotacao_graus });
    expect(turn(0).cells).toEqual([{ x: 0, y: 0 }, { x: 1, y: 0 }]);
    expect(turn(90).cells).toEqual([{ x: 0, y: 0 }, { x: 0, y: 1 }]);
    expect(turn(90).sockets.map((s) => [s.socket_id, s.direcao, s.x, s.y])).toEqual([['O00', 'N', 0, 0], ['L10', 'S', 0, 1], ['S00', 'O', 0, 0]]);
    expect(turn(180).sockets.map((s) => [s.direcao, s.x, s.y])).toEqual([['L', 1, 0], ['O', 0, 0], ['N', 1, 0]]);
    expect(turn(270).sockets.map((s) => [s.direcao, s.x, s.y])).toEqual([['S', 0, 1], ['N', 0, 0], ['L', 0, 1]]);
  });

  it('só sockets frente a frente viram junta', () => {
    expect(facingJoints([at(1, 2, 0), at(2, 1, 0), at(9, 4, 0, 90)])).toEqual([joint('p1', 'O00', 'p2', 'L00'), joint('p1', 'L10', 'p9', 'S00')]);
    expect(facingJoints([at(1, 2, 0), at(2, 2, 1)])).toEqual([]); // encostadas, mas a Célula não tem socket em cima
    expect(facingJoints([at(1, 2, 0), at(2, 0, 0)])).toEqual([]);
    expect(facingJoints([at(1, 2, 0), at(2, 1, 0)], () => 'GAMBIARRA')[0].tipo_acabamento).toBe('GAMBIARRA');
  });

  it('montagem inválida tem um código', () => {
    const two = [at(1, 2, 0), at(2, 1, 0)], ok = facingJoints(two), check = (pecas_posicionadas: Posicionada[], conexoes: Conexao[] = []) => problem({ pecas_posicionadas, conexoes });
    expect(check(two, ok)).toBeNull();
    expect(check([at(23, 7, 5)])).toBeNull();
    expect(check([])).toBe('EMPTY');
    for (const [x, y] of [[7, 0], [-1, 0], [0, 6], [0, -1], [0.5, 0], [NaN, 0]]) expect(check([at(1, x, y)]), `${x},${y}`).toBe('OUTSIDE');
    expect(check([at(1, 7, 4, 90)])).toBeNull();
    expect(check([at(1, 7, 5, 90)])).toBe('OUTSIDE');
    expect(check([at(1, 2, 0), at(2, 3, 0)])).toBe('OVERLAP');
    expect(check([at(1, 2, 0), { ...at(2, 1, 0), peca: newPart('peca.02', 'p1') }])).toBe('SAME_ID');
    for (const bad of [joint('p1', 'O00', 'p7', 'L00'), joint('p1', 'X', 'p2', 'L00'), joint('p1', 'O00', 'p1', 'L10')]) expect(check(two, [bad])).toBe('BAD_JOINT');
    expect(check(two, [...ok, joint('p1', 'O00', 'p2', 'O00')])).toBe('BAD_JOINT'); // socket já ocupado
  });
});
