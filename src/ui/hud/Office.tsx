// O lado Escritório: a nave dos sonhos e as encomendas. As contas são de engine/sim/orders.ts; aqui só se mostra e se pergunta.
import { SHIP, THEMES } from '../../engine/content/orders.ts';
import { sellable } from '../../engine/sim/counter.ts';
import { accept, canRepair, deliver, fits, type Gap, gaps, isMade, quit, repair } from '../../engine/sim/orders.ts';
import type { GameState, Order, OrderModule, Rule } from '../../engine/types/schema.ts';
import { lang, t } from '../../i18n/index.ts';
import { nameOf } from '../input/hands.ts';
import type { Ask } from './Confirm.tsx';
import { credits } from './Counter.tsx';
import { Portrait } from './Portrait.tsx';

/** Os 4 estados da nave, desenhados em arte/fontes/nave.py. O tamanho sai de `shipSize`. */
const SHIPS = import.meta.glob<string>('../canvas/art/ship/*.png', { eager: true, query: '?url', import: 'default' });
const sum = (l: readonly number[]) => l.reduce((a, b) => a + b, 0);
/** "Brilho ≥ 75 · Radiação ≤ 10", com os números do laudo. */
const ruleText = (rules: readonly Rule[]) => rules.map(({ attr, op, value }) => `${t.attributes[attr]} ${op === '>=' ? '≥' : '≤'} ${value.toLocaleString(lang)}`).join(' · ');
/** "serve", ou o que falta e o que passou. */
export const gapText = (l: readonly Gap[]) => l.map(({ attr, op, by }) => (op === '>=' ? t.office.short : t.office.over)(t.attributes[attr], credits(by))).join(', ') || t.office.fits;

interface Props {
  game: GameState;
  /** A peça tocada na prateleira. */
  shown: string | null;
  onShow: (id: string | null) => void;
  onChange: (change: (g: GameState) => GameState) => boolean;
  onSay: (text: string) => void;
  onAsk: (ask: Ask) => void;
}

export function Office({ game, shown, onShow, onChange, onSay, onAsk }: Props) {
  const w = t.office, { order, offers, repairs, filled } = game, ready = repairs >= SHIP.repairs;
  const fix = () => onChange((g) => { const next = repair(g); if (next !== g) onSay(w.repaired[next.repairs - 1]); return next; });
  return (
    <section className="client buying office" aria-label={t.strip.side.office}>
      <div className="yard">
        <img className="ship" src={SHIPS[`../canvas/art/ship/${repairs}.png`]} alt={w.ship[repairs]} draggable={false} />
        <div className="row">
          {ready ? <p>{w.ready}</p> : (
            <>
              <p><strong>{w.repair(repairs + 1, SHIP.repairs)}</strong><br /><span className="muted">{w.needs(Math.min(filled, repairs + 1), repairs + 1)} · {t.report.credits(credits(SHIP.cost))}</span></p>
              <button className={canRepair(game) ? 'primary' : undefined} disabled={!canRepair(game)} onClick={fix}>{w.fix}</button>
            </>
          )}
        </div>
      </div>
      <div className="orders">
        {order ? <Open game={game} order={order} shown={shown} onShow={onShow} onChange={onChange} onSay={onSay} onAsk={onAsk} />
          : offers.length ? offers.map((o, i) => <Offer key={o.theme} order={o} onAccept={() => (onShow(null), onSay(''), onChange((g) => accept(g, i)))} />)
          : <p className="muted">{game.unlocked < 2 ? w.locked : w.tomorrow}</p>}
      </div>
    </section>
  );
}

const Rules = ({ module: m }: { module: OrderModule }) => <span>{ruleText(m.rules)} <span className="muted">({t.report.credits(credits(m.pay))})</span></span>;

function Offer({ order, onAccept }: { order: Order; onAccept: () => void }) {
  const { client } = THEMES[order.theme], { name, why } = t.themes[order.theme], total = sum(order.modules.map((m) => m.pay)) + order.bonus;
  return (
    <article className="offer" aria-label={name}>
      <Portrait client={client} face="smile" />
      <div>
        <p><strong>{name}</strong> <strong className="asks">{t.report.credits(credits(total))}</strong></p>
        <p className="why">{t.clients[client].name}: {why}</p>
      </div>
      <ul>{order.modules.map((m, i) => <li key={i}>{ruleText(m.rules)}</li>)}</ul>
      <button aria-label={t.office.acceptThis(name)} onClick={onAccept}>{t.office.accept}</button>
    </article>
  );
}

function Open({ game, order, shown, onShow, onChange, onSay, onAsk }: Props & { order: Order }) {
  const w = t.office, { name } = t.themes[order.theme], peca = game.stock.find((o) => o.peca.id === shown)?.peca;
  /** Por que esta peça não entra em encomenda nenhuma; null se pode entrar. */
  const why = !peca ? null : !sellable(game, peca.id) ? t.counter.pinned : isMade(peca) ? null : w.raw;
  const give = (at: number) => {
    const what = nameOf(game, shown!);
    if (onChange((g) => { const next = deliver(g, shown!, at); if (next !== g) onSay(next.order ? w.delivered(what, credits(order.modules[at].pay)) : w.complete(name, credits(order.modules[at].pay + order.bonus))); return next; })) onShow(null);
  };
  return (
    <>
      <p><strong>{name}</strong> <span className="muted">{t.clients[THEMES[order.theme].client].name} · {w.bonus(credits(order.bonus))}</span></p>
      <ol className="modules">
        {order.modules.map((m, i) => (
          <li key={i} className={m.done ? 'done' : undefined}>
            <span aria-hidden="true">{m.done ? '✓' : i + 1}</span> <Rules module={m} />{m.done && <span className="sr-only">{w.done}</span>}
            {peca && !why && !m.done && <em className={fits(game, peca.id, i) ? 'asks' : undefined}>{gapText(gaps(m.rules, peca))}</em>}
          </li>
        ))}
      </ol>
      <p className="what" aria-live="polite">{peca ? nameOf(game, peca.id) : w.show}{why && <span className="error"> {why}</span>}</p>
      <div className="row">
        {peca && order.modules.map((_, i) => fits(game, peca.id, i) && <button key={i} className="primary" onClick={() => give(i)}>{w.deliver(i + 1)}</button>)}
        <button onClick={() => onAsk({ title: w.quitTitle(name), text: w.quitText, yes: w.quit, onYes: () => void onChange(quit) })}>{w.quit}</button>
      </div>
    </>
  );
}
