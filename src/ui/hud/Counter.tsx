// O lado Balcão: o sino, o cliente e a barganha. As contas são de engine/sim/counter.ts; aqui só se mostra e se pergunta.
import type { ReactNode } from 'react';
import { ECONOMY } from '../../engine/content/clients.ts';
import { type Answer, buyFrom, dismiss, type Face, type Item, limitOf, referenceOf, refusalOf, ringBell, sellable, sellTo } from '../../engine/sim/counter.ts';
import { billOf, closeDay } from '../../engine/sim/day.ts';
import type { ClientId, GameState } from '../../engine/types/schema.ts';
import { lang, t } from '../../i18n/index.ts';
import { replyCues } from '../audio/cues.ts';
import { sound } from '../audio/sound.ts';
import { nameOf } from '../input/hands.ts';
import type { Ask } from './Confirm.tsx';
import type { Knob } from './guide.ts';
import { Portrait } from './Portrait.tsx';
import { prefs } from './prefs.ts';

/** O que o cliente veio fazer, como nas falas. */
type Manner = 'buying' | 'selling';

/** O que se conversa no Balcão e a partida não guarda: o objeto fechado da fila que está à mostra, a oferta em curso, e a última cara de quem ouviu uma. Mora na Bancada, para trocar de lado não apagar nada. */
export interface Talk { closed: number | null; bid: { on: string; amount: number } | null; last: { client: ClientId; kind: Manner; face: Face } | null }
export const QUIET: Talk = { closed: null, bid: null, last: null };

export const credits = (n: number) => n.toLocaleString(lang);

interface Props {
  game: GameState;
  /** A peça tocada na prateleira. */
  shown: string | null;
  onShow: (id: string | null) => void;
  talk: Talk;
  onTalk: (more: Partial<Talk>) => void;
  onChange: (change: (g: GameState) => GameState) => boolean;
  onSay: (text: string) => void;
  onAsk: (ask: Ask) => void;
  /** O que o guia deixa apertar, e o que ele faz piscar. */
  can: (knob: Knob) => boolean;
  next: Knob | null;
}

export function Counter({ game, shown, onShow, talk: { closed, bid, last }, onTalk, onChange, onSay, onAsk, can: may, next }: Props) {
  const c = game.client, w = t.counter, look = (knob: Knob, primary = false) => [primary && 'primary', next === knob && 'next'].filter(Boolean).join(' ') || undefined;
  const item: Item | null = c?.kind !== 'buy' ? null : (shown ?? (closed !== null && game.queue[closed] ? closed : null));

  const close = () => {
    const bill = billOf(game), { earned, spent, debtPaid } = game.today, d = w.day, minus = (n: number) => (n ? `-${credits(n)}` : '0');
    const rows: [string, string][] = [[d.earned, credits(earned)], [d.spent, minus(spent)], [d.debtPaid, minus(debtPaid)], [d.light, minus(ECONOMY.light)], ...(bill.debt ? [[d.owed, credits(bill.debt)] as [string, string]] : []), [d.left, t.report.credits(credits(game.money - bill.paid))], ...(game.debt + bill.debt ? [[d.debt, t.report.credits(credits(game.debt + bill.debt))] as [string, string]] : [])];
    const left = game.visits.length;
    onAsk({
      title: `${w.close}: ${t.common.day(game.day)}`, yes: w.close, calm: true,
      text: <><dl>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>{c && <p>{w.stillHere}</p>}{left > 0 && <p>{w.waiting(left)}</p>}</>,
      onYes: () => {
        onTalk(QUIET);
        onChange((g) => {
          const next = closeDay(g), gift = !g.salvage && next.salvage, news = !g.offers.length && next.offers.length > 0;
          onSay([bill.debt ? w.dark(next.day) : w.morning(next.day), ...(gift ? [w.help(t.objects[gift.object])] : []), ...(news ? [t.office.arrived] : [])].join(' '));
          return next;
        });
      },
    });
  };
  if (!c) {
    return (
      <section className="client home" aria-label={t.strip.side.counter}>
        {last && <Speech client={last.client} face={last.face} text={t.clients[last.client][last.kind][last.face]}><span className="muted">{w.gone(t.clients[last.client].name)}</span></Speech>}
        <p>{game.visits.length ? w.waiting(game.visits.length) : w.empty}</p>
        <div className="row">
          <button className={look('bell', true)} disabled={!game.visits.length || !may('bell')} onClick={() => (onTalk(QUIET), onShow(null), onSay(''), onChange(ringBell))}>{w.bell}</button>
          <button className={look('closeDay')} disabled={!may('closeDay')} onClick={close}>{w.close}</button>
        </div>
      </section>
    );
  }

  const selling = c.kind === 'sell', kind: Manner = selling ? 'selling' : 'buying', base = selling ? c.ask : item === null ? 0 : referenceOf(game, item), step = Math.max(1, Math.round(base * ECONOMY.step));
  const on = `${c.client} ${item}`, amount = bid?.on === on ? bid.amount : selling ? Math.max(1, Math.min(game.money, Math.round(c.ask * ECONOMY.open))) : base;
  /** Até onde a oferta sobe: ninguém paga mais do que tem, nem do que ele pede. */
  const most = selling ? Math.min(game.money, c.ask) : Infinity, set = (n: number) => onTalk({ bid: { on, amount: Math.max(1, Math.min(most, n)) } });
  const what = selling ? t.objects[c.offer.object] : item === null ? null : typeof item === 'number' ? t.objects[game.queue[item].object] : nameOf(game, item);
  const refusal = typeof item === 'string' ? (sellable(game, item) ? refusalOf(c.client, game.stock.find((o) => o.peca.id === item)!.peca) : 'PINNED') : null;
  const why = refusal === 'PINNED' ? w.pinned : refusal ? t.refusals[refusal] : selling && game.money < c.ask ? w.poor : null;
  const can = selling ? game.money > 0 : item !== null && limitOf(game, item) !== null;
  /** Faz a oferta, e guarda a cara dele, que pode já estar saindo. */
  const make = (n: number) => {
    let face: Face | null = null;
    onChange((g) => {
      const patient = prefs().patience, a: Answer = selling ? buyFrom(g, n, patient) : sellTo(g, item!, n, patient);
      face = a.face;
      if (!a.game.client && (face === 'smile' || face === 'bright')) onSay((selling ? w.bought : w.sold)(what!, credits(n)));
      return a.game;
    });
    if (!face) return;
    sound.cue(replyCues(c.client, face));
    onTalk({ last: { client: c.client, kind, face }, ...((face === 'smile' || face === 'bright') && { closed: null }) });
    if (face === 'smile' || face === 'bright') onShow(null);
  };
  // No guia a oferta recusada não conta, mas a cara dele fica.
  const heard = last?.client === c.client ? last.face : null, { name, [kind]: lines } = t.clients[c.client];
  return (
    <section className={selling ? 'client selling' : 'client buying'} aria-label={name}>
      <Speech client={c.client} face={heard ?? 'smile'} text={lines[heard ?? 'hello']} asks={selling ? w.asks(credits(c.ask)) : undefined}>
        <span className="pips">
          {prefs().patience && <span aria-label={w.patience(c.patience)} role="img">{'■'.repeat(c.patience)}</span>} <span className="muted">{w.round(c.round + 1, ECONOMY.rounds)}</span>
        </span>
      </Speech>
      <p className="what"><span>{what ?? w.show}</span>{why && <span className="error"> {why}</span>}</p>
      <div className="row haggle">
        <button aria-label={w.less} disabled={!can || amount <= 1} onClick={() => set(amount - step)}>−</button>
        <output aria-label={w.you}>{can ? credits(amount) : '—'}</output>
        <button aria-label={w.more} disabled={!can || amount >= most} onClick={() => set(amount + step)}>+</button>
        <button className={look('offer', true)} disabled={!can || !may('offer')} onClick={() => make(amount)}>{w.offer}</button>
      </div>
      <div className="row">
        {selling && <button disabled={game.money < c.ask} onClick={() => make(c.ask)}>{w.accept(credits(c.ask))}</button>}
        {!selling && game.queue.length > 0 && <button aria-pressed={typeof item === 'number'} onClick={() => (onShow(null), onTalk({ closed: typeof item === 'number' ? (item + 1) % game.queue.length : 0 }))}>{w.closed}</button>}
        <button disabled={!may('dismiss')} onClick={() => (onTalk(QUIET), onShow(null), onChange(dismiss))}>{w.refuse}</button>
      </div>
    </section>
  );
}

function Speech({ client, face, text, asks, children }: { client: ClientId; face: Face; text: string; asks?: string; children: ReactNode }) {
  return (
    <header className="speech">
      <Portrait client={client} face={face} />
      <div><p className="who"><strong>{t.clients[client].name}</strong>{asks && <strong className="asks">{asks}</strong>}</p><p aria-live="polite">{text}</p>{children}</div>
    </header>
  );
}
