export const isInstalled = () => navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

/** iPhone ou iPad em aba comum, onde o Safari limpa os dados depois de 7 dias sem uso. */
export const isIosTab = () => 'standalone' in navigator && navigator.maxTouchPoints > 0 && !isInstalled();

/** A tela não apaga enquanto a partida está aberta e à vista. O aparelho solta a trava ao esconder a página, então pede de novo ao voltar. Devolve como soltar. */
export function keepAwake(): () => void {
  let lock: WakeLockSentinel | null = null, on = true, asking = false;
  const ask = async () => {
    if (!on || asking || (lock && !lock.released) || document.visibilityState !== 'visible') return;
    asking = true;
    try {
      const got = (await navigator.wakeLock?.request('screen')) ?? null;
      if (on) lock = got;
      else void got?.release(); // saiu para o menu enquanto o aparelho respondia
    } catch {
      // bateria fraca ou aparelho sem isto: a tela apaga como sempre
    }
    asking = false;
  };
  document.addEventListener('visibilitychange', ask);
  void ask();
  return () => { on = false; document.removeEventListener('visibilitychange', ask); void lock?.release().catch(() => {}); };
}

/** O iOS empurra a página para mostrar o teclado e às vezes não a devolve ao fechar. */
export function undoKeyboardScroll() {
  let height = visualViewport?.height ?? 0;
  visualViewport?.addEventListener('resize', () => {
    if (visualViewport!.height > height) window.scrollTo(0, 0);
    height = visualViewport!.height;
  });
}
