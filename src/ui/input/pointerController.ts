import { INSPECT, type Inspector } from '../../engine/types/schema.ts';

/** Mouse, dedo e teclado viram a mesma lista de ações. Coordenadas em pixels lógicos. */
export type Tool = 'hand' | Inspector | 'wrench' | 'polish' | 'cutter' | 'pliers' | 'torch' | 'patch';
/** Os três lados da bancada, na ordem da tecla M: o cliente, o objeto e a montagem. */
export const SIDES = ['counter', 'strip', 'build', 'office'] as const;
export type Side = (typeof SIDES)[number];
/** As teclas 1 a 9, que são também os lugares da barra. O Balcão só inspeciona; nos outros, 8 e 9 mudam com o lado. */
export const SLOTS: Record<Side, readonly Tool[]> = { counter: INSPECT, strip: [...INSPECT, 'wrench', 'polish', 'cutter', 'pliers'], build: [...INSPECT, 'wrench', 'polish', 'torch', 'patch'], office: [] };
interface At { x: number; y: number; touch: boolean; time: number }
export type Action =
  /** `tap`: apertou e soltou sem sair do lugar. `hold`: apertou e esperou. `miss`: apertou onde não há nada. `point`: o mouse passou, sem apertar. */
  | ({ type: 'grab' | 'move' | 'drop' | 'tap' | 'hold' | 'miss' | 'point' } & At)
  /** O instante em que apertou e o em que soltou, com ou sem arraste: é o que "Segurar" usa. */
  | ({ type: 'press' | 'release' } & At)
  | { type: 'nudge'; x: number; y: number }
  | { type: 'wheel'; x: number; y: number; down: boolean }
  /** De 1 a 9. */
  | { type: 'slot'; slot: number }
  /** `cancel`: o aparelho interrompeu o gesto. `escape`: foi a pessoa, com ou sem algo na mão. `power`: a alavanca. `flip`: passa ao próximo lado. `tip`: troca a ponteira. */
  | { type: 'cancel' | 'escape' | 'rotate' | 'power' | 'flip' | 'tip' };

/** `slop`: quanto o ponteiro anda até o toque virar arraste. `time`: ms, no relógio de performance.now(). */
export interface PointerInput extends At { pointerId: number; button: number; buttons: number; slop: number }
export interface KeyInput { key: string; repeat: boolean; typing: boolean; command: boolean }

const LEFT = 1, RIGHT = 2;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const WHEEL_REST_MS = 150, HOLD_MS = 350, SLOP = { touch: 8, mouse: 4 };

/** O primeiro ponteiro que pega é o dono até soltar. `hits`: há algo para pegar neste ponto? */
export function createController(emit: (a: Action) => void, hits: (x: number, y: number) => boolean) {
  let owner: number | null = null, buttons = 0, lastWheel = -Infinity, held = false, dragging = false, timer: ReturnType<typeof setTimeout> | undefined;
  let start: PointerInput;
  const at = (type: 'grab' | 'move' | 'drop' | 'tap' | 'hold' | 'miss' | 'point' | 'press' | 'release', p: PointerInput) => emit({ type, x: p.x, y: p.y, touch: p.touch, time: p.time });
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
    at('release', p);
  };
  return {
    down(p: PointerInput) {
      if (owner !== null || p.button !== 0) return;
      if (!hits(p.x, p.y)) return at('miss', p);
      [owner, buttons, start, dragging, held] = [p.pointerId, p.buttons, p, false, false];
      timer = setTimeout(() => ((held = true), at('hold', p)), HOLD_MS);
      at('press', p);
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
      emit({ type: 'cancel' });
    },
    /** O touchpad manda dezenas de eventos por gesto: só o primeiro de cada rajada conta. */
    wheel({ time, ...a }: { x: number; y: number; down: boolean; time: number }) {
      if (time - lastWheel >= WHEEL_REST_MS) emit({ type: 'wheel', ...a });
      lastWheel = time;
    },
    /** Devolve se a tecla foi usada. `typing`: a tecla é do elemento com o foco. `command`: Ctrl, Alt ou Cmd. */
    key(e: KeyInput): boolean {
      if (e.typing || e.command) return false;
      const arrow = ARROWS[e.key];
      if (e.key === 'Escape') {
        free();
        emit({ type: 'escape' });
      } else if (e.key.toLowerCase() === 'r' && !e.repeat) emit({ type: 'rotate' });
      else if (e.key === ' ' && !e.repeat) emit({ type: 'power' });
      else if (e.key.toLowerCase() === 'm' && !e.repeat) emit({ type: 'flip' });
      else if (e.key.toLowerCase() === 't' && !e.repeat) emit({ type: 'tip' });
      else if (/^[1-9]$/.test(e.key) && !e.repeat) emit({ type: 'slot', slot: Number(e.key) });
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
  // O mouse foi para um botão: não paira mais sobre nada. O dedo sai toda vez que levanta, e isso apagaria o que ele acabou de medir.
  canvas.addEventListener('pointerleave', (e) => e.pointerType !== 'touch' && c.move({ ...read(e), x: -1, y: -1 }), { signal });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  canvas.addEventListener('wheel', (e) => (e.preventDefault(), c.wheel({ ...toLogical(e.clientX, e.clientY), down: e.deltaY > 0, time: e.timeStamp })), { signal, passive: false });
  window.addEventListener('keydown', (e) => {
    const typing = e.target instanceof HTMLElement && e.target.matches(e.key === ' ' ? 'input, textarea, select, button' : 'input, textarea, select');
    if (c.key({ key: e.key, repeat: e.repeat, typing, command: e.ctrlKey || e.metaKey || e.altKey })) e.preventDefault();
  }, { signal });
  return () => (stop.abort(), c.stop());
}
