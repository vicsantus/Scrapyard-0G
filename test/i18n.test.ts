import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { en } from '../src/i18n/en.ts';
import { pickLang } from '../src/i18n/index.ts';
import { ptBR } from '../src/i18n/pt-BR.ts';

/** Todas as frases de um dicionário, com as funções chamadas com valores de exemplo. */
function phrases(d: object, path = ''): [string, string][] {
  return Object.entries(d).flatMap(([k, v]): [string, string][] =>
    typeof v === 'object' ? phrases(v, `${path}${k}.`) : [[path + k, typeof v === 'function' ? String(v(2, 3, 1)) : v]]);
}
const SAME = ['menu.title', 'game.menu'];

describe('idiomas', () => {
  it('toda frase existe nos dois e muda de um para o outro', () => {
    const a = phrases(ptBR), b = new Map(phrases(en));
    expect([...b.keys()].sort()).toEqual(a.map(([k]) => k).sort());
    for (const [k, text] of a) {
      expect(text.trim(), k).not.toBe('');
      if (!SAME.includes(k)) expect(b.get(k), k).not.toBe(text);
    }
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
