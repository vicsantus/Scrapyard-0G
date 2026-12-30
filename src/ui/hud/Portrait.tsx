import type { Face } from '../../engine/sim/counter.ts';
import type { ClientId } from '../../engine/types/schema.ts';
import type { MasterColor } from '../canvas/palette.ts';

/** Rosto provisório, até os retratos da etapa 7 ficarem prontos: a cor diz quem é, e os traços, o que sente. */
const SKIN: Record<ClientId, MasterColor> = { caminhoneiro: '#eb9a5a', colecionadora: '#cfa6ff', contrabandista: '#c0623a', cultivadora: '#6fa84a', inspetor: '#aebfce', novato: '#fff0b0', cientista: '#4fc3a4', revendedor: '#b3802b' };
type Bit = [x: number, y: number, w: number, h: number];
const INK: MasterColor = '#0d1117', EYES: Bit[] = [[4, 6, 2, 2], [10, 6, 2, 2]];
const TRAITS: Record<Face, Bit[]> = {
  bright: [[4, 5, 2, 3], [10, 5, 2, 3], [4, 10, 8, 1], [5, 11, 6, 2]],
  smile: [...EYES, [4, 10, 1, 1], [5, 11, 6, 1], [11, 10, 1, 1]],
  sigh: [...EYES, [3, 4, 3, 1], [10, 4, 3, 1], [5, 11, 6, 1]],
  angry: [...EYES, [3, 4, 2, 1], [5, 5, 1, 1], [11, 4, 2, 1], [10, 5, 1, 1], [5, 10, 6, 1], [4, 11, 1, 1], [11, 11, 1, 1]],
};
export const Portrait = ({ client, face }: { client: ClientId; face: Face }) => (
  <svg className="portrait" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
    <rect x={1} y={1} width={14} height={14} fill={INK} />
    <rect x={2} y={2} width={12} height={12} fill={SKIN[client]} />
    {TRAITS[face].map(([x, y, width, height]) => <rect key={`${x} ${y}`} {...{ x, y, width, height }} fill={INK} />)}
    {face === 'bright' && EYES.map(([x]) => <rect key={x} x={x} y={5} width={1} height={1} fill="#eef5fa" />)}
  </svg>
);
