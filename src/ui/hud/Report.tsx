import { type ReactNode, useEffect, useRef } from 'react';
import { clientPrice, refusalOf } from '../../engine/sim/counter.ts';
import { gaps } from '../../engine/sim/orders.ts';
import { ATTRS, type GameState, type Peca, type VetorAtributos12D } from '../../engine/types/schema.ts';
import { lang, t } from '../../i18n/index.ts';
import { writeName } from '../../i18n/names.ts';
import { gapText } from './Office.tsx';
import type { Run } from './run.ts';

const number = (x: number, digits = 2) => x.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
const list = (l: readonly string[]) => l.join(', ') || t.report.none;
const attributes = (v: VetorAtributos12D) => list(ATTRS.flatMap((a, i) => (Math.abs(v[i]) >= 15 ? `${t.attributes[a]} ${number(Math.round(v[i]) || 0, 0)}` : [])));
const names = (l: readonly Peca[]) => list(l.map((p) => writeName(p.nome, lang)));

/** Quanto cada cliente já atendido pagaria hoje: do que paga mais ao que paga menos, e no fim quem recusa, com o motivo. O humor do Cientista só se sabe na hora. Serve ao laudo e à Lupa. */
export function Buyers({ game, peca }: { game: GameState; peca: Peca }) {
  const w = t.report, buyers = game.met.map((id) => ({ id, no: refusalOf(id, peca), pays: clientPrice(id, peca, game.sales) })).sort((x, y) => Number(!!x.no) - Number(!!y.no) || y.pays - x.pays);
  return buyers.length > 0 && <dl aria-label={w.buyers} className="buyers"><div><dt className="muted">{w.buyers}</dt></div>{buyers.map(({ id, no, pays }) => <div key={id}><dt>{t.clients[id].name}</dt><dd>{no ? t.refusals[no] : `${id === 'cientista' ? '~' : ''}${w.credits(number(pays, 0))}`}</dd></div>)}</dl>;
}

/** O que saiu da alavanca. `onKeep` só existe no que ficou estável: a fusão já é peça. */
/** `children`: o cartão do guia, no alto do laudo. */
export function Report({ run, onKeep, onClose, children }: { run: Run; onKeep: () => void; onClose: () => void; children?: ReactNode }) {
  const box = useRef<HTMLElement>(null), { result: r, before } = run, a = r.avaliacao, w = t.report, name = writeName(r.peca.nome, lang);
  // No título, e não num botão: quem pulou os ticks com Espaço apertaria Guardar sem querer.
  useEffect(() => box.current!.focus(), []);
  const defects = a && [...new Set(a.defeitos)].map((d) => { const n = a.defeitos.filter((x) => x === d).length; return t.defects[d] + (n > 1 ? ` ×${n}` : ''); });
  const idle = a ? before.stock.map((o) => o.peca).filter((p) => a.pecas_ociosas_ids.includes(p.id)) : [];
  const rows: [string, string][] = a
    ? [
        [w.functions, list([a.funcao_primaria, ...a.funcoes_secundarias].map((f) => t.functions[f]))],
        [w.vector, attributes(r.vetor_resultante)],
        [w.reactions, list(a.bonus_reacoes.map((b) => `${t.reactions[b.reacao_id]} +${number(b.bonus)}`))],
        [w.conflicts, list(a.conflitos.map((c) => `${t.conflicts[c.conflito_id]} -${number(c.desconto)}`))],
        [w.defects, list(defects!)],
        [w.idle, names(idle)],
      ]
    : [[w.newPart, attributes(r.peca.atributos_base)], [w.baseValue, w.credits(number(r.peca.valor_base, 0))], [w.loose, names(r.soltas)]];
  /** O que falta para cada módulo por entregar. Vale também para a peça que nasceu da fusão. */
  const open = before.order?.modules.flatMap((m, i) => (m.done ? [] : [{ i, l: gaps(m.rules, r.peca) }])) ?? [];
  return (
    <section ref={box} className="report" role="dialog" aria-label={w.title} tabIndex={-1}>
      {children}
      <h2>{name}</h2>
      <p className="muted">{r.falha ? w.fusedBy(t.reactions[r.falha]) : t.status[r.status_simulacao]} · {w.ticks(r.ticks_ate_resolucao)} · {w.instability(number(r.instabilidade_final, 0))}</p>
      {a && <p className="total">{w.price}: <strong>{w.credits(number(a.preco_final_creditos))}</strong></p>}
      <Buyers game={before} peca={r.peca} />
      {open.length > 0 && <dl aria-label={w.order} className="order"><div><dt className="muted">{w.order}: {t.themes[before.order!.theme].name}</dt></div>{open.map(({ i, l }) => <div key={i}><dt>{t.office.module(i + 1)}</dt><dd className={l.length ? undefined : 'asks'}>{gapText(l)}</dd></div>)}</dl>}
      <dl>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      {a && (
        <dl>
          <div><dt>{w.baseValue}</dt><dd>{w.credits(number(a.valor_base_bruto, 0))}{a.valor_base_efetivo < a.valor_base_bruto && ` → ${w.credits(number(a.valor_base_efetivo, 0))}`}</dd></div>
          {(Object.keys(w.factors) as (keyof typeof w.factors)[]).map((k) => <div key={k}><dt>{w.factors[k]}</dt><dd>× {number(a.multiplicadores[k])}</dd></div>)}
        </dl>
      )}
      <div className="row actions">
        {a && <button className={children ? 'primary next' : 'primary'} onClick={onKeep}>{w.keep}</button>}
        <button onClick={onClose}>{a ? w.off : t.common.close}</button>
      </div>
    </section>
  );
}
