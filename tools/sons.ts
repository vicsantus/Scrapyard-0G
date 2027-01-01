// A página de escuta: abre com `npm run dev`, em /Scrapyard-0G/sons.html. Não vai para o site, e por isso fica só em português.
import { newPart, PARTS } from '../src/engine/content/parts.ts';
import { CLIENT_IDS, type ClientId } from '../src/engine/types/schema.ts';
import { ptBR as t } from '../src/i18n/pt-BR.ts';
import { CLICKS, type Doing, gestureSound } from '../src/ui/audio/gestures.ts';
import { openAudio } from '../src/ui/audio/iosLifecycle.ts';
import { BACKGROUND, createBackground, STEP } from '../src/ui/audio/music.ts';
import { type Bus, createEngine, type Engine, type Held } from '../src/ui/audio/synthEngine.ts';
import { ATTRIBUTES, type Pole, POLES, type Shot, SHOTS, soundsOf } from '../src/ui/audio/voices.ts';

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, more: Record<string, unknown> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); Object.assign(e, more); e.append(...kids); return e; };
const LEVELS = ['Baixo', 'Médio', 'Alto'], SIDE: Record<string, string> = { '+': ' positiva', '-': ' negativa' };
const poleName = (p: Pole) => { const last = p.at(-1)!; return t.attributes[(last in SIDE ? p.slice(0, -1) : p) as keyof typeof t.attributes] + (SIDE[last] ?? ''); };
const SHOT_NAMES: Record<Shot, string> = {
  ratchet: 'Estalo da chave', pick: 'Pegar peça', drop: 'Soltar na bancada', snap: 'Encaixar', shelve: 'Guardar', scoop: 'Catar sucata', turn: 'Girar peça', screw: 'Parafuso solto', seam: 'Costura aberta', wire: 'Fio cortado', pin: 'Pino solto', valve: 'Válvula aberta', core: 'Núcleo erguido',
  stepSteel: 'Passo no aço', stepDirt: 'Passo na terra', open: 'Abrir estação', leave: 'Sair da estação',
  bell: 'Sino do Balcão', coins: 'Moedas', shutter: 'Fechar oficina', repair: 'Reparo da nave', bright: 'Cliente: olhos brilhando', smile: 'Cliente: sorriso', sigh: 'Cliente: suspiro', angry: 'Cliente: raiva',
  ...(Object.fromEntries(CLIENT_IDS.map((id) => [id, `Voz: ${t.clients[id].name}`])) as Record<ClientId, string>),
  living: 'Peça viva calma', crust: 'Crosta limpa', weld: 'Junta firme', patch: 'Fita ou arame', tear: 'Arrancar', error: 'Erro', treasure: 'Tesouro achado', finished: 'Objeto terminado', bring: 'Objeto novo na bancada', power: 'Puxar a alavanca', reaction: 'Reação acesa', stable: 'Criação estável', pulse: 'Criação pulsando', fused: 'Fundiu', click: 'Botão',
};

let engine: Engine | null = null, held: Held[] = [], pressed: HTMLButtonElement | null = null, ratchet = 0, turned = 0;
const volumes: Record<Bus, number> = { effects: 80, ambience: 50, music: 40 }, bad = new Set<string>(), waiting: ((e: Engine) => void)[] = [];
/** O primeiro toque ainda está criando o som: guarda o pedido para logo depois. */
const withSound = (f: (e: Engine) => void) => (engine ? f(engine) : void waiting.push(f));
openAudio((ctx) => {
  engine = createEngine(ctx);
  for (const [bus, v] of Object.entries(volumes)) engine.volume(bus as Bus, v);
  engine.warm([...Object.values(ATTRIBUTES).flat().filter((v) => v !== null), ...BACKGROUND.chords]);
  for (const f of waiting.splice(0)) f(engine);
});
/** Um laço de cada vez, como no jogo: a peça em foco ou o gesto. */
function hold(button: HTMLButtonElement | null, list: Held[]) {
  const same = button !== null && button === pressed;
  pressed?.setAttribute('aria-pressed', 'false');
  [pressed, held, ratchet] = [same ? null : button, same ? [] : list, 0];
  pressed?.setAttribute('aria-pressed', 'true');
  withSound((e) => e.sustain(held));
}
const toggle = (text: string, list: () => Held[]) => { const b = h('button', { textContent: text }); b.setAttribute('aria-pressed', 'false'); b.onclick = () => hold(b, list()); return b; };
/** Marca o que não agradou; vai para o resumo. */
const dislike = (name: string) => { const b = h('button', { className: 'bad', textContent: '✗', title: `Não gostei: ${name}` }); b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', 'false'); b.onclick = () => { if (!bad.delete(name)) bad.add(name); b.setAttribute('aria-pressed', String(bad.has(name))); write(); }; return b; };
const slider = (text: string, value: number, max: number, on: (v: number) => void) => { const i = h('input', { type: 'range', min: '0', max: String(max), step: String(max / 100), value: String(value) }); i.oninput = () => on(Number(i.value)); return h('label', {}, text, i); };

// Volumes e fundo.
const background = h('button', { textContent: 'Ambiente e música' });
let playing = false, back: ReturnType<typeof createBackground> | null = null;
background.setAttribute('aria-pressed', 'false');
background.onclick = () => { playing = !playing; background.setAttribute('aria-pressed', String(playing)); withSound((e) => { back ??= createBackground(e, Math.random); (['ambience', 'music'] as const).forEach((b) => e.volume(b, playing ? volumes[b] : 0)); }); };
setInterval(() => { if (playing) back?.tick(); }, STEP * 1000);
const volume = (text: string, bus: Bus) => slider(text, volumes[bus], 100, (v) => { volumes[bus] = v; withSound((e) => e.volume(bus, bus === 'effects' || playing ? v : 0)); });

// Gestos. Cada um com o que muda o som dele, e a tensão que vale para todos.
let strain = 0, doing: Doing | null = null;
const refresh = () => { if (doing && pressed) { held = gestureSound(doing, strain); withSound((e) => e.sustain(held)); } };
function gesture(name: string, text: string, value: number, max: number, make: (v: number) => Doing) {
  let v = value;
  const b = h('button', { textContent: name }), set = () => { doing = make(v); if (doing.kind === 'screw') ratchet = v; refresh(); };
  b.setAttribute('aria-pressed', 'false');
  b.onclick = () => { hold(b, []); if (pressed) set(); };
  return h('div', { className: 'row' }, b, slider(text, value, max, (x) => { v = x; if (pressed === b) set(); }), dislike(`gesto ${name}`));
}
setInterval(() => { if (ratchet && pressed && (turned += ratchet * CLICKS * 0.02) >= 1) { turned %= 1; withSound((e) => e.shot(SHOTS.ratchet, Math.random())); } }, 20);

// Teste às cegas.
interface Try { pole: Pole; level: number; guess: Pole; guessed: number }
const tries: Try[] = [], score = h('output'), verdict = h('p'), pole = h('select', { ariaLabel: 'Atributo' }, ...POLES.map((p) => h('option', { value: p, textContent: poleName(p) }))), level = h('select', { ariaLabel: 'Faixa' }, ...LEVELS.map((l, i) => h('option', { value: String(i), textContent: l })));
let secret: { pole: Pole; level: number } | null = null;
const answer = h('button', { textContent: 'Responder', disabled: true }), ask = h('button', { textContent: 'Tocar um' });
ask.onclick = () => {
  if (!secret) { const p = POLES[Math.floor(Math.random() * POLES.length)], l = Math.floor(Math.random() * 3); secret = { pole: p, level: ATTRIBUTES[p][l] ? l : 1 }; }
  ask.textContent = 'Ouvir de novo';
  answer.disabled = false;
  verdict.textContent = 'Que atributo é, e em que faixa?';
  hold(null, [{ key: 'cego', voice: ATTRIBUTES[secret.pole][secret.level]! }]);
};
answer.onclick = () => {
  if (!secret) return;
  tries.push({ ...secret, guess: pole.value as Pole, guessed: Number(level.value) });
  const { pole: p, level: l } = secret, right = p === pole.value, close = l === Number(level.value);
  verdict.textContent = `${right && close ? 'Acertou tudo' : right ? 'Acertou o atributo' : close ? 'Acertou só a faixa' : 'Errou'}: era ${poleName(p)}, ${LEVELS[l].toLowerCase()}.`;
  hold(null, []);
  [secret, ask.textContent, answer.disabled] = [null, 'Tocar um', true];
  write();
};
const summary = h('textarea', { readOnly: true }), copy = h('button', { textContent: 'Copiar resumo' });
copy.onclick = () => { summary.select(); void navigator.clipboard?.writeText(summary.value).then(() => { copy.textContent = 'Copiado'; }, () => {}); };
function write() {
  const n = tries.length, right = tries.filter((x) => x.pole === x.guess), both = right.filter((x) => x.level === x.guessed);
  score.textContent = n ? `${n} tentativas: atributo certo em ${right.length}, atributo e faixa em ${both.length}.` : '';
  summary.value = [`Teste às cegas: ${n} tentativas, atributo certo em ${right.length}, atributo e faixa em ${both.length}.`, ...tries.filter((x) => x.pole !== x.guess || x.level !== x.guessed).map((x) => `- era ${poleName(x.pole)} ${LEVELS[x.level]}, respondi ${poleName(x.guess)} ${LEVELS[x.guessed]}`), `Não gostei: ${[...bad].join('; ') || 'nada marcado'}.`].join('\n');
}

document.body.append(
  h('h1', {}, 'Sons do Scrapyard 0G'), h('p', {}, 'Toque num botão para ouvir, e de novo para parar. Marque com ✗ o que não gostou. No fim, copie o resumo e mande para mim.'),
  h('h2', {}, 'Volume'), volume('Efeitos', 'effects'), volume('Ambiente', 'ambience'), volume('Música', 'music'),
  h('h2', {}, 'Ambiente e música'), h('p', {}, 'A primeira nota leva alguns segundos. Deixe tocar um ou dois minutos.'), h('div', { className: 'row' }, background, dislike('ambiente'), 'ambiente', dislike('música'), 'música'),
  h('h2', {}, 'Os 12 atributos'), h('p', {}, 'Temperatura, Energia e Gravidade têm dois lados. O Brilho baixo é silêncio.'),
  ...POLES.map((p) => h('div', { className: 'row' }, h('span', {}, poleName(p)), ...ATTRIBUTES[p].map((voice, l) => { const b = toggle(LEVELS[l], () => [{ key: `${p} ${l}`, voice: voice! }]); b.disabled = !voice; return b; }), dislike(poleName(p)))),
  h('h2', {}, 'Peças em foco'), h('p', {}, 'O que se ouve ao passar o mouse ou tocar em cada peça: os atributos dela juntos.'),
  h('div', { className: 'grid' }, ...PARTS.map((id) => toggle(t.parts[id], () => soundsOf(newPart(id, id).atributos_base)))),
  h('h2', {}, 'Gestos'), h('div', { className: 'row' }, slider('Tensão: de 60 para cima, entra a aspereza', 0, 100, (v) => { strain = v; refresh(); })),
  gesture('Chave', 'Voltas por segundo', 1, 3, () => ({ kind: 'screw' })),
  gesture('Corte', 'Velocidade', 1, 3, (speed) => ({ kind: 'cut', speed })),
  gesture('Solda', 'Devagar, no ritmo, depressa', 1.5, 3, (v) => ({ kind: 'weld', pace: v < 1 ? 'slow' : v < 2 ? 'good' : 'fast' })),
  gesture('Polidor', 'Velocidade', 1, 3, (speed) => ({ kind: 'polish', speed })),
  gesture('Peça viva', 'Calma', 0.2, 1, (calm) => ({ kind: 'living', calm })),
  gesture('Núcleo', 'Frio, aviso, quente', 0.5, 3, (v) => ({ kind: 'core', heat: v < 1 ? 'cold' : v < 2 ? 'warn' : 'hot' })),
  gesture('Válvula', 'Posição: a faixa certa fica em 60%', 0, 1, (at) => ({ kind: 'valve', off: Math.max(0, Math.abs(at - 0.6) - 0.05) })),
  h('h2', {}, 'Acontecimentos'), ...(Object.keys(SHOTS) as Shot[]).map((s) => { const b = h('button', { textContent: 'Tocar' }); b.onclick = () => withSound((e) => e.shot(SHOTS[s], Math.random())); return h('div', { className: 'row' }, h('span', {}, SHOT_NAMES[s]), b, dislike(SHOT_NAMES[s])); }),
  h('h2', {}, 'Teste às cegas'), h('p', {}, 'Umas 15 tentativas já mostram o que se confunde. Vale ouvir a tabela de cima antes.'), h('div', { className: 'row' }, ask, pole, level, answer), verdict, score,
  h('h2', {}, 'Resumo para mandar'), summary, copy,
);
write();
/** Para o teste de navegador ouvir sem alto-falante. */
Object.assign(window, { sons: { createEngine, soundsOf, ATTRIBUTES, SHOTS, BACKGROUND, gestureSound, POLES, state: () => (engine ? { voices: engine.voices(), held: held.map((x) => x.key) } : null) } });
