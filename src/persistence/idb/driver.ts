import { SaveFailure } from '../migrations/registry.ts';

const STORE = 'saves';

const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('scrapyard-0g:v1', 1);
    req.onupgradeneeded = () => void req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

/**
 * Uma transação. `fn` faz os pedidos e devolve como ler o resultado, lido só quando a transação fecha: falta de espaço aparece no fim dela.
 * Abre e fecha a conexão a cada vez, porque o iOS derruba conexão parada quando o app vai para o fundo.
 */
export async function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => () => T): Promise<T> {
  const attempt = async () => {
    const db = await open();
    try {
      // Sem 'strict' o navegador diz "pronto" antes de o dado chegar ao disco.
      const tx = db.transaction(STORE, mode, { durability: 'strict' }), result = fn(tx.objectStore(STORE));
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error ?? new DOMException('', 'AbortError'));
      });
      return result;
    } finally {
      db.close();
    }
  };
  const name = (e: unknown) => (e as Error | null)?.name ?? '';
  const result = await attempt()
    .catch((e) => (['AbortError', 'InvalidStateError'].includes(name(e)) ? attempt() : Promise.reject(e)))
    .catch((e) => Promise.reject(new SaveFailure(name(e) === 'QuotaExceededError' ? 'NO_SPACE' : 'FAILED', e)));
  return result();
}
