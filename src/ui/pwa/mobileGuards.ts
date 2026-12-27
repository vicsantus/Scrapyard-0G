export const isInstalled = () => navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

/** iPhone ou iPad em aba comum, onde o Safari limpa os dados depois de 7 dias sem uso. */
export const isIosTab = () => 'standalone' in navigator && navigator.maxTouchPoints > 0 && !isInstalled();

/** O iOS empurra a página para mostrar o teclado e às vezes não a devolve ao fechar. */
export function undoKeyboardScroll() {
  let height = visualViewport?.height ?? 0;
  visualViewport?.addEventListener('resize', () => {
    if (visualViewport!.height > height) window.scrollTo(0, 0);
    height = visualViewport!.height;
  });
}
