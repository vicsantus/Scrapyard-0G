import type { GameState } from '../../engine/types/schema.ts';
import { type SaveEnvelope, SaveFailure, unseal } from '../migrations/registry.ts';

const PREFIX = 'S0G1-';
/** Folga para um save de muitos meses. Existe porque o código pode vir de outra pessoa e inchar ao abrir. */
const MAX_BYTES = 16 * 1024 * 1024;

export const toJson = (env: SaveEnvelope) => JSON.stringify(env);

export async function toCode(env: SaveEnvelope): Promise<string> {
  const stream = new Blob([toJson(env)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  let binary = '';
  for (const b of new Uint8Array(await new Response(stream).arrayBuffer())) binary += String.fromCharCode(b);
  return PREFIX + btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

async function inflate(code: string): Promise<string> {
  const bytes = Uint8Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const text = new TextDecoder();
  let out = '', size = 0;
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    size += next.value.length;
    if (size > MAX_BYTES) {
      void reader.cancel().catch(() => {});
      throw new SaveFailure('TOO_BIG');
    }
    out += text.decode(next.value, { stream: true });
  }
  return out + text.decode();
}

/** Aceita o conteúdo do arquivo ou o código. INVALID: não é um backup, ou veio cortado. */
export async function fromText(text: string): Promise<{ game: GameState; savedAt: number }> {
  if (text.length > MAX_BYTES) throw new SaveFailure('TOO_BIG');
  const clean = text.trim();
  let parsed: unknown;
  try {
    const code = clean.replace(/\s+/g, '');
    if (!clean.startsWith('{') && !code.startsWith(PREFIX)) throw new SaveFailure('INVALID');
    parsed = JSON.parse(clean.startsWith('{') ? clean : await inflate(code.slice(PREFIX.length)));
  } catch (e) {
    throw e instanceof SaveFailure ? e : new SaveFailure('INVALID', e);
  }
  const { env, game } = unseal(parsed);
  return { game, savedAt: env.savedAtUtcMs };
}
