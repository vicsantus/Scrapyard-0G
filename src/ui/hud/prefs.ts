// Som, vibração, contraste e a paciência dos clientes. São do aparelho, e não da partida.
import type { Buzz } from '../audio/buzz.ts';

/** `contrast`: null enquanto a pessoa não escolhe; aí vale o que o aparelho pede. */
export interface Prefs { effects: number; ambience: number; music: number; buzz: Buzz; contrast: boolean | null; /** Os clientes se cansam? */ patience: boolean }
export const DEFAULTS: Prefs = { effects: 80, ambience: 50, music: 40, buzz: 'off', contrast: null, patience: true };
const KEY = 'scrapyard-0g:prefs';

/** O que veio do armazenamento, campo a campo: o que não serve volta ao padrão. */
export function clean(x: unknown): Prefs {
  const from = (typeof x === 'object' && x !== null ? x : {}) as Record<string, unknown>, level = (k: 'effects' | 'ambience' | 'music') => (typeof from[k] === 'number' && Number.isFinite(from[k]) ? Math.round(Math.max(0, Math.min(100, from[k]))) : DEFAULTS[k]);
  return { effects: level('effects'), ambience: level('ambience'), music: level('music'), buzz: from.buzz === 'weak' || from.buzz === 'strong' ? from.buzz : 'off', contrast: typeof from.contrast === 'boolean' ? from.contrast : null, patience: from.patience !== false };
}

let now: Prefs | null = null;
const listeners = new Set<(p: Prefs) => void>();
export function prefs(): Prefs {
  if (!now) try { now = clean(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { now = DEFAULTS; } // sem armazenamento, o padrão
  return now;
}
export function setPrefs(more: Partial<Prefs>) {
  now = { ...prefs(), ...more };
  try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* sem armazenamento vale só até fechar */ }
  for (const f of listeners) f(now);
}
/** Avisa a cada mudança. Devolve como parar. */
export const onPrefs = (f: (p: Prefs) => void) => (listeners.add(f), () => void listeners.delete(f));
export const highContrast = () => prefs().contrast ?? matchMedia('(prefers-contrast: more)').matches;
