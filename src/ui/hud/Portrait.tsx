import type { Face } from '../../engine/sim/counter.ts';
import type { ClientId } from '../../engine/types/schema.ts';

/** Os 32 retratos, desenhados em arte/fontes/retratos.py. O tamanho sai de `faceSize`. */
const FACES = import.meta.glob<string>('../canvas/art/clients/*.png', { eager: true, query: '?url', import: 'default' });
/** Só enfeite: a fala diz o mesmo a quem não vê. */
export const Portrait = ({ client, face }: { client: ClientId; face: Face }) => <img className="portrait" src={FACES[`../canvas/art/clients/${client}-${face}.png`]} alt="" draggable={false} />;
