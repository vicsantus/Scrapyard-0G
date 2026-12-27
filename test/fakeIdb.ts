/** IndexedDB de mentira, em memória: só o que driver.ts usa. Transações em fila e atômicas, como no banco de verdade. */
export function fakeIdb(stored = new Map<string, unknown>()) {
  /** `abort`: quantas das próximas transações o aparelho derruba. `full`: disco cheio. */
  const box = { stored, abort: 0, full: false, writes: [] as (string | undefined)[] };
  let tail = Promise.resolve();
  const tick = () => new Promise<void>((r) => setTimeout(r));

  function transaction(_: string, mode: string, options?: { durability?: string }) {
    const queue: { req: any; op: (m: Map<string, unknown>) => unknown }[] = [];
    const ask = (op: (m: Map<string, unknown>) => unknown) => { const req: any = {}; queue.push({ req, op }); return req; };
    const store = {
      put: (v: unknown, k: string) => { const copy = structuredClone(v); return ask((m) => void m.set(k, copy)); },
      get: (k: string) => ask((m) => structuredClone(m.get(k))),
      getAll: () => ask((m) => sorted(m).map(([, v]) => structuredClone(v))),
      getAllKeys: () => ask((m) => sorted(m).map(([k]) => k)),
      delete: (k: string) => ask((m) => void m.delete(k)),
    };
    const tx: any = { error: null, objectStore: () => store };
    if (mode === 'readwrite') box.writes.push(options?.durability);
    tail = tail.then(async () => {
      await tick();
      const work = new Map(box.stored);
      for (let next = queue.shift(); next; next = queue.shift()) {
        next.req.result = next.op(work);
        next.req.onsuccess?.();
      }
      const failure = box.abort > 0 ? (box.abort--, 'AbortError') : box.full && mode === 'readwrite' ? 'QuotaExceededError' : null;
      if (failure) return (tx.error = new DOMException('', failure)), tx.onabort?.();
      box.stored = work;
      tx.oncomplete?.();
    });
    return tx;
  }

  const indexedDB = {
    open() {
      const req: any = { result: { transaction, close() {}, createObjectStore() {} } };
      void tick().then(() => req.onsuccess?.());
      return req;
    },
  };
  return { box, indexedDB };
}
const sorted = (m: Map<string, unknown>) => [...m].sort(([a], [b]) => (a < b ? -1 : 1));
