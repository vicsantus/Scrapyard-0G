// Como a mão foi em cada gesto do desmonte: o quanto avançou e a tensão, de 0 a 100. Em 100 o erro acontece. Regra: docs/regras/bancada/desmonte.md
import { clamp } from '../math.ts';

/** O que se ajusta jogando. Distância em blocos, velocidade por segundo, tempo em ms, tensão em pontos. */
export const WORK = {
  /** A agulha fica vermelha daqui em diante. */
  alert: 60,
  /** Quanto a tensão cede por segundo quando a mão está certa. */
  ease: 60,
  /** Janela de medida: evento a evento, um mouse rápido daria velocidade zero ou absurda. */
  sample: 60,
  /** `turns`: voltas para soltar. `rush`: tensão por segundo, para cada unidade de velocidade acima de `fast`. `wrong`: tensão por volta no sentido errado ou com a ponteira errada. */
  screw: { turns: 2, fast: 2, rush: 160, wrong: 200 },
  /** `off` e `narrow`: quanto dá para sair da linha, sem e com cano atrás. `stray`: tensão por segundo fora dela. `end`: a esta distância do fim, já chegou. */
  seam: { fast: 2, rush: 160, off: 0.2, narrow: 0.12, stray: 250, end: 0.06 },
  /** `force`: tensão por curso inteiro além do batente. */
  valve: { hold: 800, force: 400 },
  /** `burn`: tensão por bloco movido no quente. `rail`: meia largura do trilho. */
  core: { lift: 1.5, cold: 2200, warn: 400, hot: 1400, burn: 200, rail: 0.5, stray: 200 },
  living: { calm: 2.5, slow: 0.5, fast: 1.5, rush: 80 },
  /** Passadas que limpam e que riscam, e que parte da área precisa de cada uma. `again`: tempo mínimo entre duas passadas no mesmo ponto. */
  crust: { clean: 2, scratch: 6, enough: 0.9, ruined: 0.2, again: 250 },
  /** Em "Segurar", a velocidade com que cada gesto anda sozinho. */
  hold: { screw: 1, seam: 1, valve: 0.25, core: 0.9, living: 1 },
} as const;

export interface Work {
  /** De 0 a 1. */
  progress: number; strain: number;
  done: boolean; hurt: boolean;
  /** Tensão que nunca cede: o parafuso já vem meio espanado. */
  base: number;
  /** Começo da janela de medida, e o que se moveu desde lá. */
  t: number; moved: number; speed: number;
  /** Última posição, para a válvula e o núcleo. */
  at: number;
}
export const startWork = (t: number, base = 0): Work => ({ progress: 0, strain: base, done: false, hurt: false, base, t, moved: 0, speed: 0, at: 0 });

/** Fecha as contas do passo. `rise`: quanto a tensão sobe; sem subir, ela cede. */
function settle(w: Work, progress: number, rise: number, seconds: number, more: Partial<Work> = {}): Work {
  const strain = clamp(rise > 0 ? w.strain + rise : w.strain - WORK.ease * seconds, w.base, 100), hurt = w.hurt || strain >= 100, p = clamp(progress, 0, 1);
  return { ...w, ...more, progress: p, strain, hurt, done: p >= 1 - 1e-9 };
}
/** Velocidade medida por janela. Antes de ela fechar, vale a anterior. */
function pace(w: Work, moved: number, t: number) {
  const total = w.moved + Math.abs(moved), time = t - w.t;
  return time >= WORK.sample ? { speed: total / (time / 1000), seconds: time / 1000, next: { t, moved: 0, speed: total / (time / 1000) } } : { speed: w.speed, seconds: 0, next: { moved: total } };
}

/** `turns`: quanto girou desde o último aviso, positivo no sentido que solta. `fits`: a ponteira é a da cabeça. */
export function turn(w: Work, turns: number, t: number, fits: boolean): Work {
  const { screw } = WORK, p = pace(w, turns, t), good = fits && turns > 0;
  const rise = good || !turns ? Math.max(0, p.speed - screw.fast) * screw.rush * p.seconds : Math.abs(turns) * screw.wrong;
  return settle(w, w.progress + (good ? turns / screw.turns : 0), rise, p.seconds, p.next);
}

/** `along`: até onde a ponta foi na costura, em blocos. `off`: a que distância está dela. */
export function cut(w: Work, along: number, off: number, length: number, t: number, tolerance: number = WORK.seam.off): Work {
  const { seam } = WORK, at = Math.max(w.at, along >= length - seam.end ? length : along), p = pace(w, at - w.at, t);
  const rise = Math.max(0, p.speed - seam.fast) * seam.rush * p.seconds + (off > tolerance ? seam.stray * p.seconds : 0);
  return settle(w, at / length, rise, p.seconds, { ...p.next, at });
}

/** `at`: onde o registro está, de 0 a 1; além disso, está forçando o batente. */
export function tune(w: Work, at: number, t: number, center: number, band: number): Work {
  const { valve } = WORK, seconds = (t - w.t) / 1000, beyond = (x: number) => Math.max(0, x - 1, -x);
  const inside = Math.abs(at - center) <= band / 2 && Math.abs(w.at - center) <= band / 2;
  const first = w.progress === 0 && Math.abs(at - center) <= band / 2;
  return settle(w, inside || first ? w.progress + (t - w.t) / valve.hold : 0, Math.max(0, beyond(at) - beyond(w.at)) * valve.force, seconds, { t, at });
}

export type Heat = 'cold' | 'warn' | 'hot';
/** Em que ponto do ciclo o núcleo está. */
export function heat(t: number): Heat {
  const { cold, warn, hot } = WORK.core, at = t % (cold + warn + hot);
  return at < cold ? 'cold' : at < cold + warn ? 'warn' : 'hot';
}
/** `up`: quanto já ergueu, em blocos. `side`: quanto saiu do trilho. */
export function pull(w: Work, up: number, side: number, t: number): Work {
  const { core } = WORK, at = Math.max(w.at, up), moved = at - w.at, seconds = (t - w.t) / 1000, stray = Math.abs(side) > core.rail && at > 0;
  return settle(w, at / core.lift, (heat(t) === 'hot' ? moved * core.burn : 0) + (stray ? core.stray * seconds : 0), seconds, { t, at });
}

/** `moved`: quanto a mão andou em cima da peça viva desde o último aviso. */
export function stroke(w: Work, moved: number, t: number): Work {
  const { living } = WORK, p = pace(w, moved, t), good = p.speed >= living.slow && p.speed <= living.fast;
  return settle(w, w.progress + (good ? (p.seconds ? p.speed * p.seconds : 0) / living.calm : 0), Math.max(0, p.speed - living.fast) * living.rush * p.seconds, p.seconds, p.next);
}

/** A crosta, casa por casa: quantas vezes o pano passou em cada uma. */
export interface Scrub { passes: readonly number[]; progress: number; strain: number; done: boolean; hurt: boolean }
export const scrub = (cells: number): Scrub => ({ passes: Array(cells).fill(0), progress: 0, strain: 0, done: false, hurt: false });
export function rub(s: Scrub, cell: number): Scrub {
  const { crust } = WORK, passes = s.passes.map((n, i) => (i === cell ? n + 1 : n)), share = (n: number) => passes.filter((x) => x >= n).length / passes.length;
  const progress = Math.min(1, share(crust.clean) / crust.enough), strain = Math.min(100, (share(crust.scratch) / crust.ruined) * 100);
  return { passes, progress, strain, done: progress >= 1, hurt: s.hurt || share(crust.scratch) > crust.ruined };
}
