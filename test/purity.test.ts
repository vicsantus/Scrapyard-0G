// Faz o papel do ESLint, que ainda não lê TypeScript 7: motor puro e módulos que só importam o que arquitetura.md permite.
import { readdirSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { describe, expect, it } from 'vitest';

const MATH = ['imul', 'floor', 'ceil', 'trunc', 'round', 'abs', 'min', 'max', 'sign'];
const GLOBALS = /\b(window|document|globalThis|self|navigator|localStorage|sessionStorage|indexedDB|performance|Date|Intl|crypto|fetch|setTimeout|setInterval|requestAnimationFrame|process|Buffer|localeCompare)\b/g;
/** Pasta de src/ e de onde ela pode importar. A ui/ pode tudo. */
const ALLOWED: Record<string, string[]> = {
  engine: ['engine/'],
  sharing: ['sharing/', 'engine/types/', 'engine/rng/'],
  persistence: ['persistence/', 'engine/types/', 'sharing/binary/'],
  i18n: ['i18n/', 'engine/types/'],
};

/** `path` é relativo a src/, com barras normais. */
function violations(path: string, source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\/|(^|[^:])\/\/.*$/gm, '$1'), module = path.split('/')[0], out: string[] = [];
  for (const [, from] of code.matchAll(/(?:from\s*|import\s*\(?\s*)['"]([^'"]+)['"]/g)) {
    const target = from.startsWith('.') ? posix.join(posix.dirname(path), from) : from;
    if (ALLOWED[module] && !ALLOWED[module].some((ok) => target.startsWith(ok))) out.push(`import ${target}`);
  }
  if (module !== 'engine') return out;
  for (const [name] of code.matchAll(GLOBALS)) out.push(name);
  for (const [, name] of code.matchAll(/\bMath\s*(?:\.\s*(\w+))?/g)) if (!MATH.includes(name)) out.push(`Math.${name}`);
  if (code.includes('**')) out.push('**');
  return out;
}

describe('pureza e fronteiras', () => {
  it.each([
    ['engine/a.ts', 'const x = Date.now();', 'Date'],
    ['engine/a.ts', 'Math.sqrt(2)', 'Math.sqrt'],
    ['engine/a.ts', 'Math["random"]()', 'Math.undefined'],
    ['engine/a.ts', 'const { random } = Math;', 'Math.undefined'],
    ['engine/a.ts', 'x ** 2', '**'],
    ['engine/a.ts', 'a.localeCompare(b)', 'localeCompare'],
    ['engine/sim/a.ts', "import { t } from '../../i18n/index.ts';", 'import i18n/index.ts'],
    ['engine/a.ts', "import x from 'react';", 'import react'],
    ['persistence/idb/a.ts', "import { newGame } from '../../engine/sim/worldState.ts';", 'import engine/sim/worldState.ts'],
    ['i18n/a.ts', "import type { X } from '../persistence/x.ts';", 'import persistence/x.ts'],
    ['i18n/a.ts', "import { powerOn } from '../engine/sim/workbench.ts';", 'import engine/sim/workbench.ts'],
  ])('%s reprova: %s', (path, source, found) => expect(violations(path, source)).toEqual([found]));

  it('i18n lê os ids do motor', () => expect(violations('i18n/a.ts', "import type { NomeRef } from '../engine/types/schema.ts';")).toEqual([]));

  it('comentário e conta permitida passam', () =>
    expect(violations('engine/a.ts', "// Date.now() é proibido\n/* window */ import { a } from './b.ts';\nMath.floor(a / 2);")).toEqual([]));

  it('src/ inteira obedece', () => {
    const src = join(import.meta.dirname, '../src');
    const files = readdirSync(src, { recursive: true }).map((f) => String(f).replaceAll('\\', '/')).filter((f) => /\.tsx?$/.test(f));
    expect(files.length).toBeGreaterThan(0);
    expect(files.flatMap((f) => violations(f, readFileSync(join(src, f), 'utf8')).map((v) => `${f}: ${v}`))).toEqual([]);
  });
});
