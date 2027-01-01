import type { ReactNode } from 'react';
import { t } from '../../i18n/index.ts';
import type { Side, Tool } from '../input/pointerController.ts';
import { type Lesson, type Step, STEPS } from './guide.ts';

/** Como a pessoa joga: muda a frase do gesto. `near`: a linha de corte está ampliada. */
export interface Manner { touch: boolean; hold: boolean; near: boolean; tool: Tool }

export function wordsOf({ text, place }: Step, { touch, hold, near, tool }: Manner): string {
  if (text === 'putAway') return t.guide.putAway(t.strip.tools[tool]);
  if (text === 'go') return t.guide.go[place as Side];
  if (text === 'leave') return t.guide.leave[place];
  const pick = (words: Partial<Record<Step['text'], string>>) => words[text];
  return (near ? t.guide.touch.cutNear : hold ? pick(t.guide.hold) : touch ? pick(t.guide.touch) : undefined) ?? t.guide.steps[text as keyof typeof t.guide.steps];
}

/** O cartão do guia. Depois de um erro só diz que voltou: o motivo está na linha de leitura, e a frase do passo retorna no próximo toque. `className` diz onde ele cabe sem tapar o alvo. */
function Card({ text, undone, back = t.guide.undone, count, className = '', children }: { text: string; undone: boolean; back?: string; count?: string; className?: string; children: ReactNode }) {
  return (
    <section className={`guide ${className}`} aria-label={t.guide.title}>
      <p aria-live="polite">{undone ? <strong>{back}</strong> : text}{count && <span className="muted"> {count}</span>}</p>
      {children}
    </section>
  );
}
export const StepCard = ({ step, manner, undone, onSkip, className }: { step: Step; manner: Manner; undone: boolean; onSkip: () => void; className?: string }) => (
  <Card text={wordsOf(step, manner)} undone={undone} back={step.text === 'offer' ? t.guide.tooMuch : undefined} count={t.guide.step(step.n, STEPS)} className={className}><button onClick={onSkip}>{t.guide.skip}</button></Card>
);
/** `onGot` só tira o cartão da frente: o erro continua sendo desfeito até o primeiro acerto. */
export const LessonCard = ({ lesson, undone, onGot, onSkip, className }: { lesson: Lesson; undone: boolean; onGot: () => void; onSkip: () => void; className?: string }) => (
  <Card text={t.guide.lessons[lesson.id]} undone={undone} className={className}><button aria-label={t.guide.got} title={t.guide.got} onClick={onGot}>✓</button><button aria-label={t.guide.skipAll} title={t.guide.skipAll} onClick={onSkip}>{t.guide.skip}</button></Card>
);
