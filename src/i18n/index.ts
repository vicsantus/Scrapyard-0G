// Um idioma novo é um arquivo com todas as chaves do português e uma linha em DICTS e em LANGS.
// `t` é lido uma vez, na carga da página: trocar de idioma recarrega o jogo.
import { en } from './en.ts';
import { ptBR } from './pt-BR.ts';

export type Dict = typeof ptBR;
export type Lang = 'pt-BR' | 'en';
const DICTS: Record<Lang, Dict> = { 'pt-BR': ptBR, en };
/** Cada idioma com o nome que os falantes dele reconhecem. */
export const LANGS: [Lang, string][] = [['pt-BR', 'Português'], ['en', 'English']];

const KEY = 'scrapyard-0g:lang';

export function pickLang(stored: string | null, preferred: readonly string[]): Lang {
  const langs = LANGS.map(([l]) => l), base = (l: string) => l.toLowerCase().split('-')[0];
  const chosen = langs.find((l) => l === stored);
  if (chosen) return chosen;
  for (const p of preferred) {
    const match = langs.find((l) => base(l) === base(p));
    if (match) return match;
  }
  return 'en';
}

function stored(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // sem armazenamento vale o idioma do navegador
  }
}
export function storeLang(l: Lang) {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    // sem armazenamento a troca não fica
  }
}

export const lang = pickLang(stored(), navigator.languages);
export const t = DICTS[lang];
const when = new Intl.DateTimeFormat(lang, { dateStyle: 'short', timeStyle: 'short' });
export const dateTime = (ms: number) => when.format(ms);
