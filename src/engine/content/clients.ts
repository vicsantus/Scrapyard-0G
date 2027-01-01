// Quem vem ao Balcão: os 5 perfis de preço e os 8 clientes. Regra e tabelas: docs/regras/conteudo/clientes-compradores.md
import type { Buyer } from '../sim/appraisal.ts';
import { AT, ATTRS, type AtributoId, type ClientId, type FuncaoEmergente, type ObjectId, type VetorAtributos12D, type Visit } from '../types/schema.ts';

/** Os números da economia. Saem de `npm run economia`. `ask`: o pedido por um objeto, sobre a soma dos valores-base, ± `spread`%. `floor`: até onde quem vende desce na primeira rodada.
 * `closed`: quanto vale revender o objeto fechado. `sigh`: a folga antes de a oferta virar absurda. `anomaly`: o que o Cientista paga a mais. `junk`: peças que valem juntas menos que isto não seguram o lote grátis do governo. */
export const ECONOMY = { start: 150, light: 40, ask: 1.1, spread: 10, floor: 0.95, closed: 0.6, sigh: 0.15, anomaly: 1.3, rounds: 3, open: 0.85, step: 0.05, junk: 150 };

type Weights = Record<FuncaoEmergente, number>;
const FUNCTIONS: readonly FuncaoEmergente[] = ['REFRIGERACAO', 'ILUMINACAO', 'GERADOR_ENERGIA', 'PROPULSOR', 'MUSICA_ALERTA', 'ARMA_IMPROVISADA', 'BIOCULTIVO_SUPORTE', 'ARTE_BIZARRA', 'SUCATA_INDEFINIDA', 'BOMBA'];
const weights = (...l: number[]) => Object.fromEntries(FUNCTIONS.map((f, i) => [f, l[i]])) as Weights;
const likes = (o: Partial<Record<AtributoId, number>>, from: VetorAtributos12D) => ATTRS.map((a) => o[a] ?? from[AT[a]]);

/** Iguais aos de docs/etapas/etapa1/conferir.mjs: test/clients.test.ts compara. */
export const PROFILES = {
  fazendeiro: { pref_atributos: [-0.4, 0.35, 0, -0.95, 0.65, -0.65, -0.45, 0.3, 0, -0.35, -0.7, 0.5], w_instab: -0.7, s_defeito: 1.1, s_limpo: 1, w_linhagem_extra: 0.05, peso_funcao: weights(1.3, 1.15, 1.1, 0.9, 0.85, 0.55, 1.3, 0.75, 1.15, 0.5) },
  engenheiro: { pref_atributos: [-0.3, 0.6, -0.35, -0.3, -0.35, -0.7, -0.55, 0.25, 0.55, -0.6, -0.8, -0.55], w_instab: -0.8, s_defeito: 1.3, s_limpo: 1.5, w_linhagem_extra: 0.1, peso_funcao: weights(1.15, 1.3, 1.35, 1.5, 1.05, 0.95, 0.8, 0.75, 1.2, 0.7) },
  pirata: { pref_atributos: [0.45, 0.45, -0.45, 0.65, -0.35, 0.25, 0.4, 0.1, 0.45, 0.35, 0.15, -0.1], w_instab: 0.5, s_defeito: -0.45, s_limpo: 0, w_linhagem_extra: 0.1, peso_funcao: weights(0.85, 0.95, 0.75, 0.75, 1.45, 1.4, 0.75, 0.85, 0.75, 1.6) },
  colecionador: { pref_atributos: [0, 0.1, 0.5, 0.55, 0.1, 0.3, 0.25, 0.55, 0.35, 0.25, 0.25, 0.75], w_instab: 0.35, s_defeito: -0.6, s_limpo: 0.25, w_linhagem_extra: 0.55, peso_funcao: weights(0.75, 0.8, 0.65, 0.75, 1.2, 0.75, 0.8, 1.45, 0.6, 0.8) },
  bio: { pref_atributos: [0.15, 0.2, 0.1, 0.75, 0.5, 0.25, -0.1, 0.35, 0, 0.1, 0.65, 0.85], w_instab: 0.3, s_defeito: -0.3, s_limpo: 0.25, w_linhagem_extra: 0.35, peso_funcao: weights(0.95, 1.05, 0.8, 0.75, 0.7, 0.9, 1.35, 0.95, 0.7, 0.5) },
} satisfies Record<string, Buyer>;

export interface Client {
  buyer: Buyer;
  /** Até quanto paga, sobre o preço do motor, e o que cede na 2ª e na 3ª rodada. */
  cap: number; gives: readonly [number, number];
  patience: number;
  brings: readonly ObjectId[];
}
/** Um perfil com o gosto deste cliente por cima. */
const who = (base: Buyer, more: Partial<Buyer> = {}, taste: Partial<Record<AtributoId, number>> = {}, needs: Partial<Weights> = {}): Buyer =>
  ({ ...base, ...more, pref_atributos: likes(taste, base.pref_atributos), peso_funcao: { ...base.peso_funcao, ...needs } });
const { fazendeiro, engenheiro, pirata, colecionador, bio } = PROFILES, ALL: readonly ObjectId[] = [1, 2, 3, 4, 5, 6];

/** Os pesos e gostos à parte dão um nicho a cada um: quem tem o mesmo perfil não pode querer as mesmas coisas. */
export const CLIENTS: Record<ClientId, Client> = {
  // Desde que funcione: não vê defeito nem capricho.
  caminhoneiro: { buyer: who(engenheiro, { s_defeito: 0, s_limpo: 0 }, {}, { REFRIGERACAO: 1.05, ILUMINACAO: 1.5, SUCATA_INDEFINIDA: 1.35 }), cap: 1, gives: [0.04, 0.02], patience: 3, brings: [2, 3] },
  colecionadora: { buyer: who(colecionador, { s_defeito: 1.3, s_limpo: 1, w_instab: 0 }, { brilho: 0.8, vivo: 0.3, radiacao: 0.2 }, { ILUMINACAO: 0.75, MUSICA_ALERTA: 1, ARTE_BIZARRA: 1.25 }), cap: 1.2, gives: [0, 0], patience: 4, brings: [6] },
  contrabandista: { buyer: who(pirata, {}, { barulho: -0.4 }), cap: 1, gives: [0.05, 0.05], patience: 3, brings: [1, 4] },
  cultivadora: { buyer: who(bio, { w_instab: 0 }), cap: 0.95, gives: [0.05, 0.03], patience: 7, brings: [4, 5] },
  // Alarme e gerador, com acabamento de fábrica.
  inspetor: { buyer: who(engenheiro, { s_limpo: 2.5 }, {}, { REFRIGERACAO: 0.95, ILUMINACAO: 1.2, GERADOR_ENERGIA: 1.5, PROPULSOR: 1.35, MUSICA_ALERTA: 1.55, SUCATA_INDEFINIDA: 1.1 }), cap: 1, gives: [0.03, 0], patience: 5, brings: ALL },
  novato: { buyer: who(fazendeiro, { s_defeito: 0 }), cap: 0.9, gives: [0.1, 0.1], patience: 6, brings: ALL },
  // Quanto mais instável, melhor.
  cientista: { buyer: who(colecionador, { w_instab: 0.9, s_limpo: 0 }, { radiacao: 0.9, gravidade: 0.8, vibracao: 0.6 }, { REFRIGERACAO: 0.55, ILUMINACAO: 0.65, GERADOR_ENERGIA: 0.55, PROPULSOR: 0.6, BOMBA: 1.2 }), cap: 1.05, gives: [0.05, 0], patience: 5, brings: [5, 6] },
  // Peça limpa se revende mais fácil.
  revendedor: { buyer: who(engenheiro, { s_limpo: 2 }, { magnetismo: 0.9 }, { REFRIGERACAO: 1, ILUMINACAO: 1.25, BOMBA: 0.9 }), cap: 0.95, gives: [0, 0.1], patience: 5, brings: [1, 2, 3] },
};

/** Uma visita que acaba de chegar, para comprar. */
export const visitOf = (client: ClientId, mood = 100): Visit => ({ client, kind: 'buy', patience: CLIENTS[client].patience, round: 0, mood, usedTools: [] });
