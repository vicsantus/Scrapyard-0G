import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { switchOn } from '../src/engine/sim/worldState.ts';
import { AT } from '../src/engine/types/schema.ts';
import { fromText } from '../src/persistence/backup/portableExport.ts';

it('o backup para medir quadros abre, liga as 12 peças sem fundir e solta fogo, frio, fumaça e fedor', async () => {
  const { game } = await fromText(readFileSync('docs/etapas/etapa6/doze-pecas.json', 'utf8')), on = switchOn(game)!;
  expect([game.bench.length, on.result.falha]).toEqual([12, null]);
  expect(on.result.ticks_ate_resolucao).toBeGreaterThanOrEqual(8); // 2 segundos de quadros seguidos
  const attrs = game.bench.map((b) => game.stock.find((o) => o.peca.id === b.id)!.peca.atributos_base), some = (f: (a: readonly number[]) => boolean) => attrs.some(f);
  expect([some((a) => a[AT.temp] >= 40), some((a) => a[AT.temp] <= -15), some((a) => a[AT.fumaca] >= 15), some((a) => a[AT.fedor] >= 15)]).toEqual([true, true, true, true]);
});
