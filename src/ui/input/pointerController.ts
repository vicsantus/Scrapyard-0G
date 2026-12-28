/** Mouse, dedo e teclado viram a mesma lista de ações. Coordenadas em pixels lógicos. */
export type Tool = 'hand' | 'torch' | 'patch';
interface At { x: number; y: number; touch: boolean; time: number }
export type Action =
  /** `tap`: apertou e soltou sem sair do lugar. `hold`: apertou e esperou. `miss`: apertou onde não há nada. `point`: o mouse passou, sem apertar. */
  | ({ type: 'grab' | 'move' | 'drop' | 'tap' | 'hold' | 'miss' | 'point' } & At)
  | { type: 'nudge'; x: number; y: number }
  | { type: 'wheel'; x: number; y: number; down: boolean }
  | { type: 'tool'; tool: Tool }
  /** `cancel`: o aparelho interrompeu o gesto. `escape`: foi a pessoa, com ou sem algo na mão. */
  | { type: 'cancel' | 'escape' | 'rotate' };

/** `slop`: quanto o ponteiro anda até o toque virar arraste. `time`: ms, no relógio de performance.now(). */
export interface PointerInput extends At { pointerId: number; button: number; buttons: number; slop: number }
export interface KeyInput { key: string; repeat: boolean; typing: boolean; command: boolean }

const LEFT = 1, RIGHT = 2;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const TOOLS: Record<string, Tool> = { 8: 'torch', 9: 'patch' };
const WHEEL_REST_MS = 150, HOLD_MS = 350, SLOP = { touch: 8, mouse: 4 };

/** O primeiro ponteiro que pega é o dono até soltar. `hits`: há algo para pegar neste ponto? */
export function createController(emit: (a: Action) => void, hits: (x: number, y: number) => boolean) {
  let owner: number | null = null, buttons = 0, lastWheel = -Infinity, held = false, dragging = false, timer: ReturnType<typeof setTimeout> | undefined;
  let start: PointerInput;
  const at = (type: 'grab' | 'move' | 'drop' | 'tap' | 'hold' | 'miss' | 'point', p: PointerInput) => emit({ type, x: p.x, y: p.y, touch: p.touch, time: p.time });
  const free = () => (clearTimeout(timer), (owner = null));
  const drag = (time: number) => {
    if (dragging) return;
    clearTimeout(timer);
    dragging = true;
    at('grab', { ...start, time });
  };
  const release = (p: PointerInput) => {
    free();
    if (dragging) at('drop', p);
    else if (!held) at('tap', start);
  };
  return {
    down(p: PointerInput) {
      if (owner !== null || p.button !== 0) return;
      if (!hits(p.x, p.y)) return at('miss', p);
      [owner, buttons, start, dragging, held] = [p.pointerId, p.buttons, p, false, false];
      timer = setTimeout(() => ((held = true), at('hold', p)), HOLD_MS);
    },
    /** Com um botão já apertado, os outros não geram pointerdown nem pointerup: chegam aqui, em `buttons`. */
    move(p: PointerInput) {
      if (owner === null && !p.buttons) return at('point', p);
      if (p.pointerId !== owner) return;
      const pressed = p.buttons & ~buttons;
      buttons = p.buttons;
      if (!(p.buttons & LEFT)) return release(p);
      if (pressed & RIGHT || Math.hypot(p.x - start.x, p.y - start.y) >= p.slop) drag(p.time);
      if (pressed & RIGHT) emit({ type: 'rotate' });
      if (dragging) at('move', p);
    },
    up(p: PointerInput) {
      if (p.pointerId === owner) release(p);
    },
    /** pointercancel e lostpointercapture. Depois de soltar já não há dono, então não faz nada. */
    cancel(pointerId: number) {
      if (pointerId !== owner) return;
      free();
      if (dragging) emit({ type: 'cancel' });
    },
    /** O touchpad manda dezenas de eventos por gesto: só o primeiro de cada rajada conta. */
    wheel({ time, ...a }: { x: number; y: number; down: boolean; time: number }) {
      if (time - lastWheel >= WHEEL_REST_MS) emit({ type: 'wheel', ...a });
      lastWheel = time;
    },
    /** Devolve se a tecla foi usada. `typing`: foco em campo de texto. `command`: Ctrl, Alt ou Cmd. */
    key(e: KeyInput): boolean {
      if (e.typing || e.command) return false;
      const arrow = ARROWS[e.key];
      if (e.key === 'Escape') {
        free();
        emit({ type: 'escape' });
      } else if (e.key.toLowerCase() === 'r' && !e.repeat) emit({ type: 'rotate' });
      else if (TOOLS[e.key] && !e.repeat) emit({ type: 'tool', tool: TOOLS[e.key] });
      else if (arrow && owner === null) emit({ type: 'nudge', x: arrow[0], y: arrow[1] });
      else return false;
      return true;
    },
    stop: free,
  };
}
export type Controller = ReturnType<typeof createController>;

/** Liga o controlador ao canvas e ao teclado. `toLogical` recebe px CSS da janela. Devolve como desligar. */
export function bindController(canvas: HTMLCanvasElement, c: Controller, toLogical: (clientX: number, clientY: number) => { x: number; y: number; unit: number }): () => void {
  const stop = new AbortController(), { signal } = stop;
  const read = (e: PointerEvent): PointerInput => {
    const { x, y, unit } = toLogical(e.clientX, e.clientY), touch = e.pointerType === 'touch'; // pelo evento, nunca pelo aparelho: há notebook com tela de toque
    return { pointerId: e.pointerId, button: e.button, buttons: e.buttons, x, y, touch, slop: SLOP[touch ? 'touch' : 'mouse'] / unit, time: e.timeStamp };
  };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId); // o arrasto continua fora do canvas e por baixo da barra
    c.down(read(e));
  }, { signal });
  canvas.addEventListener('pointermove', (e) => c.move(read(e)), { signal });
  canvas.addEventListener('pointerup', (e) => c.up(read(e)), { signal });
  canvas.addEventListener('pointercancel', (e) => c.cancel(e.pointerId), { signal });
  canvas.addEventListener('lostpointercapture', (e) => c.cancel(e.pointerId), { signal });
  canvas.addEventListener('pointerleave', (e) => c.move({ ...read(e), x: -1, y: -1 }), { signal }); // o mouse foi para um botão: não paira mais sobre nada
  canvas.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  canvas.addEventListener('wheel', (e) => (e.preventDefault(), c.wheel({ ...toLogical(e.clientX, e.clientY), down: e.deltaY > 0, time: e.timeStamp })), { signal, passive: false });
  window.addEventListener('keydown', (e) => {
    const typing = e.target instanceof HTMLElement && e.target.matches('input, textarea, select');
    if (c.key({ key: e.key, repeat: e.repeat, typing, command: e.ctrlKey || e.metaKey || e.altKey })) e.preventDefault();
  }, { signal });
  return () => (stop.abort(), c.stop());
}
