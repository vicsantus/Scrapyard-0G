// Escolhe as chaves do nome. A frase é de i18n/names.ts. Regra e tabelas: docs/regras/motor/nomes.md
import { USEFUL } from '../content/reactions.ts';
import { Sfc32Stream } from '../rng/prng.ts';
import {
  AT, ATTRS, type AnomaliaId, type AtributoId, type FuncaoEmergente, type ModificadorId, type NomeReceita, type NucleoId, type PrefixoId, type SufixoId, type TipoOrigem, type UtilId, type VetorAtributos12D,
} from '../types/schema.ts';

/** Etiqueta de sentido: duas palavras com a mesma nunca entram no mesmo nome. */
type Lex = string;

const NUCLEI: Record<FuncaoEmergente, [NucleoId, Lex][]> = {
  REFRIGERACAO: [['GELADEIRA', 'frio'], ['CONDENSADOR', 'umidade'], ['FRIGOBAR', 'frio']],
  ILUMINACAO: [['LANTERNA', 'luz_simples'], ['FAROL', 'luz_simples'], ['HOLOFOTE', 'luz_simples']],
  GERADOR_ENERGIA: [['REATOR', 'reator'], ['DINAMO', 'inducao'], ['BATERIA', 'bateria'], ['CHALEIRA', 'calor']],
  PROPULSOR: [['PROPULSOR', 'empuxo'], ['TURBINA', 'rotacao'], ['CATAPULTA', 'empuxo']],
  MUSICA_ALERTA: [['ORGAO', 'musica'], ['SIRENE', 'alerta'], ['BUZINA', 'som']],
  ARMA_IMPROVISADA: [['CANHAO', 'arma'], ['RIFLE', 'arma'], ['MORTEIRO', 'arma']],
  BIOCULTIVO_SUPORTE: [['INCUBADORA', 'cultivo'], ['ESTUFA', 'cultivo'], ['DIGESTOR', 'metano']],
  ARTE_BIZARRA: [['ESCULTURA', 'arte'], ['TOTEM', 'arte'], ['MONOLITO', 'arte']],
  BOMBA: [['BOMBA', 'bomba'], ['PETARDO', 'bomba'], ['DETONADOR', 'bomba']],
  SUCATA_INDEFINIDA: [['TRAMBOLHO', 'sucata']],
};
const REACTION_LEX: Record<UtilId, Lex> = {
  R01: 'calor', R02: 'vapor', R03: 'supercond', R04: 'inducao', R05: 'reator', R06: 'bio', R07: 'metano', R08: 'solar', R09: 'ressonancia', R10: 'fumaca',
  R11: 'mag', R12: 'estatico', R13: 'rotacao', R14: 'esporo', R15: 'nebula', R26: 'orbital',
};
/** Polo positivo e, nos três bipolares, o negativo. */
const ATTR_WORDS: Record<AtributoId, [ModificadorId, Lex][]> = {
  temp: [['ATTR_CAL', 'calor'], ['ATTR_FRIO', 'frio']],
  energia: [['ATTR_ENER_POS', 'eletrico'], ['ATTR_ENER_NEG', 'dreno']],
  gravidade: [['ATTR_GRAV_POS', 'peso'], ['ATTR_GRAV_NEG', 'empuxo']],
  radiacao: [['ATTR_RAD', 'rad']], umidade: [['ATTR_UMID', 'umidade']], fumaca: [['ATTR_FUM', 'fumaca']], barulho: [['ATTR_BAR', 'som']],
  brilho: [['ATTR_BRILHO', 'luz_simples']], magnetismo: [['ATTR_MAG', 'mag']], vibracao: [['ATTR_VIB', 'vibra']], fedor: [['ATTR_FED', 'fedor']], vivo: [['ATTR_VIVO', 'bio']],
};
const SUFFIX_LEX: Record<SufixoId, Lex> = {
  ANOM_SINGUL: 'colapso', ANOM_QUIMERA: 'mutante', ANOM_PARASITA: 'parasita', ANOM_VITRIF: 'vitrif', ANOM_FRATURA: 'fratura', ANOM_CURTO: 'curto',
  ANOM_EMP: 'ion', ANOM_LENTE: 'ofusca', ANOM_ESCORIA: 'escoria', ANOM_SONICO: 'som', REC_MK2: 'recursivo', ACAB_GAMBIARRA: 'gambiarra',
  ORIG_COLONIA: 'colonia', ORIG_PIRATA: 'pirata', ORIG_SONDA: 'sonda', ORIG_ORBITAL: 'orbital', ORIG_CARGUEIRO: 'cinturao', ORIG_CORP: 'corp',
};

export interface NameFacts {
  /** O vetor final da criação. */
  vector: VetorAtributos12D;
  reactions: readonly UtilId[];
  instability: number;
  /** Gambiarras, somando juntas e defeitos das peças. */
  tape: number;
  /** Peças fundidas na montagem, maior profundidade entre as peças e número de peças. */
  fused: number; depth: number; parts: number;
  /** Anomalias da linhagem, por prioridade. */
  marks: readonly AnomaliaId[];
  /** Origens da linhagem, da dominante para a menor. */
  origins: readonly TipoOrigem[];
}

/** As mesmas peças sorteiam sempre a mesma palavra. */
export function drawNucleus(job: FuncaoEmergente, hash: string): NucleoId {
  const options = NUCLEI[job];
  return options[Sfc32Stream.fromDomain(`v1|name|${hash}`).nextInt(options.length)][0];
}

export function chooseName(nucleo: NucleoId, f: NameFacts): NomeReceita {
  const temp = f.vector[AT.temp], alive = f.vector[AT.vivo];
  const poles: [PrefixoId, Lex, boolean, number][] = [['CRIO', 'frio', temp <= -75, -temp], ['TERMO', 'calor', temp >= 75, temp], ['BIO', 'bio', alive >= 75, alive]];
  const prefixes: [PrefixoId, Lex, boolean][] = [
    ['CRONO', 'singularidade', f.marks.includes('ANOM_SINGUL')],
    ['NEO', 'fusao', f.fused >= 2],
    ['PSEUDO', 'gambiarra', f.tape >= 2],
    ['HIPER', 'instavel', f.instability >= 65],
    ['PROTO', 'recursivo', f.depth >= 2],
    ...poles.sort((a, b) => b[3] - a[3]).map(([id, lex, on]): [PrefixoId, Lex, boolean] => [id, lex, on]),
    ['MINI', 'compacto', f.parts <= 2],
  ];
  const modifiers: [ModificadorId, Lex][] = [
    ...USEFUL.filter((r) => f.reactions.includes(r.id)).sort((a, b) => b.bonus - a.bonus).map((r): [ModificadorId, Lex] => [r.id, REACTION_LEX[r.id]]),
    ...ATTRS.map((a, i) => ({ a, v: f.vector[i] })).filter(({ v }) => Math.abs(v) >= 15).sort((x, y) => Math.abs(y.v) - Math.abs(x.v)).map(({ a, v }) => ATTR_WORDS[a][v < 0 ? 1 : 0]),
  ];
  const suffixes: SufixoId[] = [...f.marks, ...(f.depth >= 1 ? ['REC_MK2' as const] : []), ...(f.tape >= 1 ? ['ACAB_GAMBIARRA' as const] : []), ...f.origins];

  const used = new Set<Lex>([Object.values(NUCLEI).flat().find(([id]) => id === nucleo)![1]]);
  /** O primeiro cuja etiqueta ainda não apareceu. */
  const take = <Id>(options: readonly [Id, Lex][]): Id | undefined => {
    const found = options.find(([, lex]) => !used.has(lex));
    if (found) used.add(found[1]);
    return found?.[0];
  };
  const prefixo = take(prefixes.filter(([, , on]) => on).map(([id, lex]): [PrefixoId, Lex] => [id, lex]));
  const modificador = take(modifiers);
  const sufixo = take(suffixes.map((id): [SufixoId, Lex] => [id, SUFFIX_LEX[id]]));
  return { tipo: 'receita', nucleo, ...(prefixo && { prefixo }), ...(modificador && { modificador }), ...(sufixo && { sufixo }) };
}
