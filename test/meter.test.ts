import { expect, it } from 'vitest';
import { createMeter } from '../src/ui/hud/meter.ts';

it('mede só quadros seguidos: a pausa da bancada parada não conta', () => {
  const m = createMeter();
  expect(m.read()).toBeNull();
  for (let i = 0; i < 200; i++) m.frame(i * (1000 / 60), 3, true);
  for (let i = 0; i < 50; i++) m.frame(4000 + i * 45, 9, false); // parada: um quadro a cada 45 ms, de propósito
  expect(m.read()!.fps).toBeCloseTo(60, 0);
  expect(m.read()!.cost).toBe(3);
});
it('um engasgo isolado não muda o número, e lento é lento', () => {
  const m = createMeter();
  for (let i = 0, t = 0; i < 200; i++) m.frame((t += i === 100 ? 90 : 33.3), 20, true);
  expect(m.read()!.fps).toBeCloseTo(30, 0);
});
it('num aparelho muito lento bastam 2 segundos: é lá que o número mais importa', () => {
  const m = createMeter();
  for (let i = 0; i < 4; i++) m.frame(i * 500, 400, true);
  expect(m.read()).toBeNull();
  for (let i = 4; i < 7; i++) m.frame(i * 500, 400, true);
  expect(m.read()!.fps).toBeCloseTo(2);
});
