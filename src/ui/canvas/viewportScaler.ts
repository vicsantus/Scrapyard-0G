/** `k`: pixels físicos por pixel de arte, sempre inteiro. `w` e `h`: área lógica. */
export interface Scale { k: number; w: number; h: number }

/** Fórmula de docs/regras/tecnico/mobile.md. A área cresce no lugar de deixar barra preta. */
export function scaleFor(physW: number, physH: number): Scale {
  const fit = physW >= physH ? Math.min(physW / 480, physH / 270) : Math.min(physW / 240, physH / 320);
  const k = Math.max(2, Math.floor(fit));
  return { k, w: Math.floor(physW / k), h: Math.floor(physH / k) };
}

/** O lado do retrato, de 64 pixels de arte, em px CSS. No computador, na escala da bancada. No celular (`small`), perto de 64 px, sempre com um número inteiro de pixels do aparelho por pixel de arte. */
export const faceSize = (k: number, density: number, small: boolean) => ((small ? Math.max(1, Math.round(density)) : k) * 64) / density;

/** A largura da nave de 224 px, em px CSS, também em pixels inteiros: a escala da bancada ou, se faltar espaço, a maior que cabe em `room`. */
export const shipSize = (k: number, density: number, room: number) => (Math.max(1, Math.min(k, Math.floor((room * density) / 224))) * 224) / density;

/** Mantém o canvas com um pixel de memória por pixel físico da tela. Devolve como parar. */
// shortcut: no Safari, levar a janela para um monitor de outra densidade só corrige no próximo redimensionamento.
export function watchCanvas(canvas: HTMLCanvasElement, onScale: (s: Scale) => void): () => void {
  const observer = new ResizeObserver(([entry]) => {
    const exact = entry.devicePixelContentBoxSize?.[0]; // o Safari não tem; com densidade quebrada só este acerta o último pixel
    // Na emulação de celular do Chrome este campo vem sem a densidade: longe da conta, não vale.
    const physical = (css: number, px = Infinity) => (Math.abs(px - css * devicePixelRatio) <= 1 ? px : Math.round(css * devicePixelRatio));
    const w = physical(entry.contentRect.width, exact?.inlineSize), h = physical(entry.contentRect.height, exact?.blockSize);
    if (!w || !h) return;
    canvas.width = w;
    canvas.height = h;
    onScale(scaleFor(w, h));
  });
  try {
    observer.observe(canvas, { box: 'device-pixel-content-box' });
  } catch {
    observer.observe(canvas);
  }
  return () => observer.disconnect();
}
