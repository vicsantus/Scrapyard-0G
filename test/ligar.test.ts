import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ligar = (args: string) => {
  const r = spawnSync(process.execPath, [join(import.meta.dirname, '../tools/ligar.ts'), ...args.split(' ').filter(Boolean)], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
};

describe('npm run ligar', () => {
  it('sem nada, lista as 24 peças', () => expect(ligar('').out.trim().split('\n')).toHaveLength(24));
  it('monta na posição dada, e a solda torta baixa o preço', () => {
    const spot = '1@2,0 2@1,0 9@4,0r90';
    expect(ligar(spot).out).toMatch(/Preço de referência: 823,84 cr/);
    expect(ligar(`${spot} --junta 2-1=torta`).out).toMatch(/Solda torta[\s\S]*Preço de referência: 717,07 cr/);
  });
  it('acha o melhor arranjo, em inglês', () => expect(ligar('11 14 18 --en').out).toMatch(/Reference price: 1,120\.80 cr \(2\.95 × the base value\)[\s\S]*66 builds · 0\.0% fuse/));
  it('mostra a peça fundida e as que se soltaram', () => expect(ligar('2@0,0 9@1,0 23@5,5').out).toMatch(/Relé em Curto Cristalizado\nFundiu por R17[\s\S]*Soltaram-se inteiras: 23 Núcleo Isótopo Precursor/));
  it.each(['25', '1 1', '1@7,0', '1@0,0 2', '1 2 --junta 1-2=cola', '--junta 1-2=torta', '--sortear', '--sortear 99', 'x'])('recusa "%s" com uma frase', (args) => {
    const r = ligar(args);
    expect([r.code, r.out]).toEqual([1, '']);
    expect(r.err).toMatch(/^[^\n]+\n$/);
  });
});
