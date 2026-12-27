/** Pede para ficar fora da limpeza automática do navegador. "Não" é resposta normal. */
export const requestPersistence = async () => (await navigator.storage?.persist?.().catch(() => false)) ?? false;
export const isPersisted = async () => (await navigator.storage?.persisted?.().catch(() => false)) ?? false;

const key = (id: string) => `scrapyard-0g:backup:${id}`;
/** Data do último backup de cada partida. Descartável: se o localStorage falhar, a tela só diz que não houve. */
export function lastBackup(id: string): number | null {
  try {
    return Number(localStorage.getItem(key(id))) || null;
  } catch {
    return null;
  }
}
export function markBackup(id: string, now: number | null) {
  try {
    if (now === null) localStorage.removeItem(key(id));
    else localStorage.setItem(key(id), String(now));
  } catch {
    // sem armazenamento, a data não fica
  }
}
