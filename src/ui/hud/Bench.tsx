import { useEffect, useRef } from 'react';
import { moveBlock, rotateBlock } from '../../engine/sim/worldState.ts';
import type { GameState } from '../../engine/types/schema.ts';
import { t } from '../../i18n/index.ts';
import { type Scale, watchCanvas } from '../canvas/viewportScaler.ts';
import { benchOrigin, BLOCK, cellAt, drawBench, type Point } from '../canvas/workbenchRenderer.ts';
import { type Action, bindController, createController } from '../input/pointerController.ts';

interface Props {
  game: GameState | null;
  /** Falso com o menu aberto: a bancada continua desenhada atrás, sem receber entrada. */
  active: boolean;
  /** Recebe a mudança, e não o estado pronto: dois eventos podem chegar antes de a tela redesenhar. */
  onChange: (change: (g: GameState) => GameState) => void;
  onMenu: () => void;
  onScale: (s: Scale) => void;
}

/** O canvas ocupa a tela inteira, por baixo do notch; só a barra respeita a área segura. */
export function Bench(props: Props) {
  const { game, active } = props;
  const canvas = useRef<HTMLCanvasElement>(null), bar = useRef<HTMLElement>(null), scale = useRef<Scale>(null);
  const latest = useRef(props), draw = useRef(() => {});
  latest.current = props;

  useEffect(() => {
    const el = canvas.current!, ctx = el.getContext('2d', { alpha: false })!;
    let grip: Point = { x: 0, y: 0 }, held: Point | null = null;
    const origin = () => benchOrigin(scale.current!, ((bar.current?.getBoundingClientRect().bottom ?? 0) * devicePixelRatio) / scale.current!.k);
    draw.current = () => scale.current && drawBench(ctx, scale.current, origin(), latest.current.game?.testBlock ?? null, held);
    const stopWatching = watchCanvas(el, (s) => {
      scale.current = s;
      // A barra e os botões crescem junto com o pixel de arte; em 4K sumiriam.
      document.documentElement.style.setProperty('--unit', `${s.k / devicePixelRatio}px`);
      latest.current.onScale(s);
      draw.current();
    });

    const act = (a: Action) => {
      const { game: g, onChange, onMenu } = latest.current;
      if (!g) return;
      const o = origin(), b = g.testBlock;
      if (a.type === 'menu') return onMenu();
      if (a.type === 'rotate') return onChange(rotateBlock);
      if (a.type === 'nudge') return onChange((now) => moveBlock(now, now.testBlock.x + a.x, now.testBlock.y + a.y));
      if (a.type === 'grab') grip = { x: a.x - o.x - b.x * BLOCK, y: a.y - o.y - b.y * BLOCK };
      held = a.type === 'cancel' ? null : { x: (a as Point).x - grip.x, y: (a as Point).y - grip.y };
      if (a.type === 'drop') {
        const c = cellAt(o, held!.x + BLOCK / 2, held!.y + BLOCK / 2); // a casa que estava acesa
        held = null;
        onChange((now) => moveBlock(now, c.x, c.y));
      }
      draw.current();
    };
    const hits = (x: number, y: number) => {
      const c = cellAt(origin(), x, y), b = latest.current.game?.testBlock;
      return c.x === b?.x && c.y === b.y;
    };
    const toLogical = (x: number, y: number) => {
      const r = el.getBoundingClientRect(), { k } = scale.current!;
      return { x: ((x - r.left) * el.width) / r.width / k, y: ((y - r.top) * el.height) / r.height / k };
    };
    const unbind = active ? bindController(el, createController(act, hits), toLogical) : () => {};
    return () => (stopWatching(), unbind());
  }, [active]);

  useEffect(() => void draw.current(), [game, active]);

  const rotate = () => props.onChange(rotateBlock);
  return (
    <>
      <canvas ref={canvas} aria-hidden="true" />
      {active && game && (
        <>
          <header className="bar" ref={bar}>
            <button onClick={props.onMenu}>{t.game.menu}</button>
            <strong>{game.name}</strong>
            <span>{t.common.day(game.day)}</span>
          </header>
          {/* pointerdown: com um dedo já na tela, o navegador não gera click para o segundo. detail 0 é teclado ou leitor de tela. */}
          <button className="rotate" onPointerDown={(e) => e.button === 0 && rotate()} onClick={(e) => e.detail === 0 && rotate()}>{t.game.rotate}</button>
          <p className="sr-only" role="status">{t.game.block(game.testBlock.x + 1, game.testBlock.y + 1, game.testBlock.turns)}</p>
        </>
      )}
    </>
  );
}
