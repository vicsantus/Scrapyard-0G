// Quantos quadros por segundo a bancada consegue, medido jogando. Aparece em Opções.
/** Quadros guardados, e quantos bastam para dizer algo. */
const KEEP = 300, ENOUGH = 20;
const middle = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1];

export function createMeter() {
  let last: number | null = null;
  const gaps: number[] = [], costs: number[] = [], add = (l: number[], v: number) => { l.push(v); if (l.length > KEEP) l.shift(); };
  return {
    /** `flowing`: veio logo depois do anterior, num gesto ou com a alavanca. Parada, a bancada desenha devagar de propósito, e isso não conta. */
    frame(time: number, cost: number, flowing: boolean) {
      if (flowing && last !== null) { add(gaps, time - last); add(costs, cost); }
      last = time;
    },
    /** O quadro do meio, para um engasgo só não pesar. Null: ainda não houve gesto bastante. */
    read: () => (gaps.length < ENOUGH ? null : { fps: 1000 / middle(gaps), cost: middle(costs) }),
  };
}
export const meter = createMeter();
