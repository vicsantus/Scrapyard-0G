/** Mouse, dedo e teclado viram a mesma lista de ações. Coordenadas em pixels lógicos. */
export type Action =
  | { type: 'grab' | 'move' | 'drop'; x: number; y: number }
  | { type: 'nudge'; x: number; y: number }
  | { type: 'cancel' | 'rotate' | 'menu' };

export interface PointerInput { pointerId: number; button: number; buttons: number; x: number; y: number }
export interface KeyInput { key: string; repeat: boolean; typing: boolean; command: boolean }

const LEFT = 1, RIGHT = 2;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const WHEEL_REST_MS = 150;

/** O primeiro ponteiro que pega é o dono até soltar. `hits`: há algo para pegar neste ponto? */
export function createController(emit: (a: Action) => void, hits: (x: number, y: number) => boolean) {
  let owner: number | null = null, buttons = 0, lastWheel = -Infinity;
  const release = (a: Action) => ((owner = null), emit(a));
  return {
    down(p: PointerInput) {
      if (owner !== null || p.button !== 0 || !hits(p.x, p.y)) return;
      owner = p.pointerId;
      buttons = p.buttons;
      emit({ type: 'grab', x: p.x, y: p.y });
    },
    /** Com um botão já apertado, os outros não geram pointerdown nem pointerup: chegam aqui, em `buttons`. */
    move(p: PointerInput) {
      if (p.pointerId !== owner) return;
      const pressed = p.buttons & ~buttons;
      buttons = p.buttons;
      if (!(p.buttons & LEFT)) return release({ type: 'drop', x: p.x, y: p.y });
      if (pressed & RIGHT) emit({ type: 'rotate' });
      emit({ type: 'move', x: p.x, y: p.y });
    },
    up(p: PointerInput) {
      if (p.pointerId === owner) release({ type: 'drop', x: p.x, y: p.y });
    },
    /** pointercancel e lostpointercapture. Depois de soltar já não há dono, então não faz nada. */
    cancel(pointerId: number) {
      if (pointerId === owner) release({ type: 'cancel' });
    },
    /** O touchpad manda dezenas de eventos por gesto: só o primeiro de cada rajada conta. */
    wheel(time: number) {
      if (time - lastWheel >= WHEEL_REST_MS) emit({ type: 'rotate' });
      lastWheel = time;
    },
    /** Devolve se a tecla foi usada. `typing`: foco em campo de texto. `command`: Ctrl, Alt ou Cmd. */
    key(e: KeyInput): boolean {
      if (e.typing || e.command) return false;
      const arrow = ARROWS[e.key];
      if (e.key === 'Escape') owner !== null ? release({ type: 'cancel' }) : emit({ type: 'menu' });
      else if (e.key.toLowerCase() === 'r' && !e.repeat) emit({ type: 'rotate' });
      else if (arrow && owner === null) emit({ type: 'nudge', x: arrow[0], y: arrow[1] });
      else return false;
      return true;
    },
  };
}
export type Controller = ReturnType<typeof createController>;

/** Liga o controlador ao canvas e ao teclado. Devolve como desligar. */
export function bindController(canvas: HTMLCanvasElement, c: Controller, toLogical: (clientX: number, clientY: number) => { x: number; y: number }): () => void {
  const stop = new AbortController(), { signal } = stop;
  const read = (e: PointerEvent): PointerInput => ({ pointerId: e.pointerId, button: e.button, buttons: e.buttons, ...toLogical(e.clientX, e.clientY) });
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId); // o arrasto continua fora do canvas e por baixo da barra
    c.down(read(e));
  }, { signal });
  canvas.addEventListener('pointermove', (e) => c.move(read(e)), { signal });
  canvas.addEventListener('pointerup', (e) => c.up(read(e)), { signal });
  canvas.addEventListener('pointercancel', (e) => c.cancel(e.pointerId), { signal });
  canvas.addEventListener('lostpointercapture', (e) => c.cancel(e.pointerId), { signal });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  canvas.addEventListener('wheel', (e) => (e.preventDefault(), c.wheel(e.timeStamp)), { signal, passive: false });
  window.addEventListener('keydown', (e) => {
    const typing = e.target instanceof HTMLElement && e.target.matches('input, textarea, select');
    if (c.key({ key: e.key, repeat: e.repeat, typing, command: e.ctrlKey || e.metaKey || e.altKey })) e.preventDefault();
  }, { signal });
  return () => stop.abort();
}
