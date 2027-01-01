import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { en } from '../src/i18n/en.ts';
import { pickLang } from '../src/i18n/index.ts';
import { writeLevel } from '../src/i18n/names.ts';
import { ptBR } from '../src/i18n/pt-BR.ts';
import type { AtributoId } from '../src/engine/types/schema.ts';

/** Todas as frases de um dicionário, com as funções chamadas com valores de exemplo. */
function phrases(d: object, path = ''): [string, string][] {
  return Object.entries(d).flatMap(([k, v]): [string, string][] =>
    typeof v === 'object' ? phrases(v, `${path}${k}.`) : [[path + k, typeof v === 'function' ? String(v(2, 3, 1)) : v]]);
}
const SAME = ['menu.title', 'game.menu', 'report.ticks', 'report.credits'];
/** As linhas de uma tabela de docs/regras, já em colunas. */
const table = (file: string) => readFileSync(join(import.meta.dirname, '../docs/regras', file), 'utf8').split('\n').filter((l) => l.startsWith('|')).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));

describe('idiomas', () => {
  it('toda frase existe nos dois e muda de um para o outro', () => {
    const a = phrases(ptBR), b = new Map(phrases(en));
    expect([...b.keys()].sort()).toEqual(a.map(([k]) => k).sort());
    for (const [k, text] of a) {
      expect(text.trim(), k).not.toBe('');
      if (!SAME.includes(k)) expect(b.get(k), k).not.toBe(text);
    }
  });

  it('peças e reações têm o nome das regras', () => {
    const names: Record<string, string> = { ...ptBR.parts, ...ptBR.reactions };
    const parts = table('conteudo/catalogo-pecas.md').flatMap(([c]) => { const m = /^(\d+)\. (.+)$/.exec(c); return m ? [[`peca.${m[1].padStart(2, '0')}`, m[2]]] : []; });
    const rows = table('motor/reacoes-fusao.md').filter((c) => /^R\d\d$/.test(c[0]) && c.length === 6);
    const reactions = rows.map((c) => [c[0], c[1]]), fused = rows.filter((c) => c[5].startsWith('ANOM_')).map((c) => [`fundida.${c[0]}`, c[3]]);
    expect([parts.length, reactions.length, fused.length]).toEqual([24, 26, 10]);
    for (const [id, name] of [...parts, ...reactions, ...fused]) expect(names[id], id).toBe(name);
  });

  it('os 6 objetos têm o nome do catálogo', () => {
    const titles = readFileSync(join(import.meta.dirname, '../docs/regras/conteudo/catalogo-pecas.md'), 'utf8').matchAll(/^## (\d)\. (.+)$/gm);
    expect(Object.fromEntries([...titles].map((m) => [m[1], m[2]]))).toEqual(ptBR.objects);
  });

  it('níveis dos atributos concordam com o nome, e o lado negativo tem nome próprio', () => {
    const both = (a: AtributoId, v: number) => [writeLevel(a, v, 'pt-BR'), writeLevel(a, v, 'en')];
    expect(both('temp', 75)).toEqual(['Temperatura alta', 'High temperature']);
    expect(both('temp', -74)).toEqual(['Frio médio', 'Medium cold']);
    expect([both('energia', -15), both('gravidade', -80)]).toEqual([['Dreno baixo', 'Low drain'], ['Empuxo alto', 'High lift']]);
    expect([both('brilho', 40)[0], both('vibracao', 39)[0], both('vivo', 95)[0]]).toEqual(['Brilho médio', 'Vibração baixa', 'Vivo alto']);
    expect(both('fedor', 14)).toEqual([null, null]);
  });

  it('começa pelo escolhido, depois pelo navegador, depois inglês', () => {
    expect(pickLang('en', ['pt-BR'])).toBe('en');
    expect(pickLang(null, ['pt-PT', 'en'])).toBe('pt-BR');
    expect(pickLang(null, ['es', 'pt'])).toBe('pt-BR');
    expect(pickLang('klingon', ['en-GB'])).toBe('en');
    expect(pickLang(null, ['ja'])).toBe('en');
    expect(pickLang('toString', ['pt'])).toBe('pt-BR');
  });

  it('nenhuma tela tem texto escrito direto', () => {
    const loose = (code: string) => [
      ...code.matchAll(/(?<![=-])>\s*([^<>{}();=]*[A-Za-zÀ-ú]{2,}[^<>{}();=]*)</g),
      ...code.matchAll(/(?:aria-label|title|placeholder|alt)="([^"]+)"/g),
    ].map((m) => m[1].trim());
    expect(loose('<p>Olá</p><b title="Oi">{t.x}</b>')).toEqual(['Olá', 'Oi']);
    const dir = join(import.meta.dirname, '../src/ui');
    const files = readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith('.tsx'));
    expect(files.flatMap((f) => loose(readFileSync(join(dir, f), 'utf8')).map((text) => `${f}: ${text}`))).toEqual([]);
  });
});

it('o guia chama cada botão pelo nome que ele tem na tela', () => {
  for (const d of [ptBR, en]) {
    const { guide: { steps, go, leave, hold, touch, lessons, tooMuch }, strip: { tools, tips }, game } = d;
    const { side } = d.strip, named: [string, string][] = [[go.strip, side.strip], [go.build, side.build], [go.counter, side.counter], [leave.yard, d.yard.leave], [leave.build, side.build], [steps.bell, d.counter.bell.split(' ').at(-1)!], [steps.offer, d.counter.offer.slice(0, 5)], [steps.closeDay, d.counter.close.split(' ').at(-1)!], [steps.show, d.clients.contrabandista.name], [steps.wrench, tools.wrench], [steps.pliers, tools.pliers], [steps.pliersAgain, tools.pliers], [steps.cutter, tools.cutter], [steps.torch, tools.torch], [steps.power, game.power], [steps.tip, tips.tri.replace('Ponteira ', '')]];
    for (const [text, name] of named) expect(text.toLowerCase()).toContain(name.toLowerCase());
    for (const text of [...Object.values(steps), ...Object.values(go), ...Object.values(leave), ...Object.values(hold), ...Object.values(touch), ...Object.values(lessons), tooMuch]) expect(text.length, text).toBeLessThanOrEqual(82); // cabe no cartão do menor celular
  }
});

it('cada cliente fala diferente ao comprar e ao vender, e a fala cabe em duas linhas do menor celular', () => {
  for (const { clients } of [ptBR, en]) {
    const all = Object.values(clients).flatMap(({ buying, selling }) => [...Object.values(buying), ...Object.values(selling)]);
    expect([all.length, new Set(all).size]).toEqual([80, 80]);
    for (const text of all) expect(text.length, text).toBeLessThanOrEqual(48);
  }
});
