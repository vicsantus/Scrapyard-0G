/** Registra o worker. `onReady` recebe a função que troca para a versão nova; a página recarrega sozinha depois dela. */
export async function registerSw(onReady: (apply: () => void) => void): Promise<void> {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  let reloading = false;
  // Vale também para a aba que está na fila: sem recarregar, ela assumiria o jogo com o código velho.
  sw.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    location.reload();
  });
  // updateViaCache: o GitHub Pages manda guardar tudo por 10 minutos, inclusive o sw.js.
  const reg = await sw.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL, updateViaCache: 'none' });
  const watch = (worker: ServiceWorker | null) => {
    // Sem controller é a primeira visita: não há versão velha para trocar.
    const check = () => worker!.state === 'installed' && sw.controller && onReady(() => reg.waiting?.postMessage({ type: 'SKIP_WAITING' }));
    worker?.addEventListener('statechange', check);
    if (worker) check();
  };
  watch(reg.waiting);
  watch(reg.installing); // a atualização pode ter começado antes desta linha
  reg.addEventListener('updatefound', () => watch(reg.installing));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') reg.update().catch(() => {}); // sem internet, tenta na próxima
  });
}
