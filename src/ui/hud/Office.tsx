// O lado Escritório: a nave dos sonhos e as encomendas. As contas são de engine/sim/orders.ts; aqui só se mostra e se pergunta.
import { REPAIRS, THEMES } from '../../engine/content/orders.ts';
import { sellable } from '../../engine/sim/counter.ts';
import { accept, canRepair, deliver, fitPart, fits, type Gap, gaps, installs, isMade, quit, repair, repairOf } from '../../engine/sim/orders.ts';
import type { Item } from '../../engine/content/orders.ts';
import type { GameState, Order, OrderModule, Rule } from '../../engine/types/schema.ts';
import { lang, t } from '../../i18n/index.ts';
import { nameOf } from '../input/hands.ts';
import { partName } from '../input/strip.ts';
import type { Ask } from './Confirm.tsx';
import { credits } from './credits.ts';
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
  /** A peça tocada na mochila. */
  shown: string | null;
  onShow: (id: string | null) => void;
  onChange: (change: (g: GameState) => GameState) => boolean;
  onSay: (text: string) => void;
  onAsk: (ask: Ask) => void;
}

export function Office({ game, shown, onShow, onChange, onSay, onAsk }: Props) {
  const w = t.office, { order, offers, repairs, filled } = game, now = repairOf(game), peca = game.stock.find((o) => o.peca.id === shown)?.peca;
  const fix = () => onChange((g) => { const next = repair(g); if (next !== g) onSay(w.repaired[next.repairs - 1]); return next; });
  const fit = (at: number) => {
    const what = nameOf(game, shown!);
    if (onChange((g) => { const next = fitPart(g, shown!, at); if (next !== g) onSay(w.installed(what, credits(now!.fee))); return next; })) onShow(null);
  };
  const nameOfItem = (item: Item) => ('part' in item ? partName(item.part) : w.creation);
  /** O item da lista em que a peça à mostra serve; -1 se em nenhum. */
  const serves = now && peca ? now.items.findIndex((_, i) => installs(game, peca.id, i)) : -1;
  /** Por que a peça à mostra não entra neste item, se parece que entraria. */
  const unfit = (item: Item) => (!peca ? null : 'part' in item ? (peca.blueprint_id === item.part ? w.worn : null) : isMade(peca) ? gapText(gaps(item.rules, peca)) : null);
  return (
    <section className="client buying office" aria-label={t.strip.side.office}>
      <div className="yard">
        <img className="ship" src={SHIPS[`../canvas/art/ship/${repairs}.png`]} alt={w.ship[repairs]} draggable={false} />
        <div className="row">
          {!now ? <p>{w.ready}</p> : (
            <>
              <p><strong>{w.repair(repairs + 1, REPAIRS.length)}</strong><br /><span className="muted">{w.needs(Math.min(filled, now.orders), now.orders)}<br />{w.each(credits(now.fee))}</span></p>
              {/* Ao lado do título, e não na linha do item: no celular mais baixo, a lista passa do pé da tela. */}
              {serves >= 0 && <button className="primary" disabled={game.money < now.fee} aria-label={w.installThis(nameOfItem(now.items[serves]))} onClick={() => fit(serves)}>{w.install}</button>}
              {serves >= 0 && game.money < now.fee && <span className="error">{t.counter.poor}</span>}
              {game.fitted.length === now.items.length && <button className={canRepair(game) ? 'primary' : undefined} disabled={!canRepair(game)} onClick={fix}>{w.fix}</button>}
            </>
          )}
        </div>
        {now && (
          <ul className="modules list" aria-label={w.repair(repairs + 1, REPAIRS.length)}>
            {now.items.map((item, i) => {
              const done = game.fitted.includes(i), no = done || i === serves ? null : unfit(item);
              return (
                <li key={i} className={done ? 'done' : undefined}>
                  <span aria-hidden="true">{done ? '✓' : '·'}</span> {nameOfItem(item)}{'part' in item && ','}{done && <span className="sr-only"> {t.office.done}</span>} <span className="muted">{'part' in item ? w.from[Math.ceil(Number(item.part.slice(5)) / 4)] : ruleText(item.rules)}</span>
                  {no && <em>{no}</em>}
                </li>
              );
            })}
          </ul>
        )}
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
