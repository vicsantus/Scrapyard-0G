// Escreve o nome que o motor escolheu. Cada idioma tem sua gramática: docs/regras/motor/nomes.md e docs/regras/tecnico/idiomas.md
import type { AtributoId, ModificadorId, NomeReceita, NomeRef, NucleoId, PrefixoId, SufixoId } from '../engine/types/schema.ts';
import { en } from './en.ts';
import type { Dict, Lang } from './index.ts';
import { ptBR } from './pt-BR.ts';

const MAX = 46;
const vowel = (letter: string) => 'aeiou'.includes(letter);
/** A letra minúscula, sem acento: em "Termo-órgão" as vogais são iguais. */
const plain = (letter: string) => letter.normalize('NFD')[0].toLowerCase();

/** Masculino e feminino; sem o segundo, a palavra não muda. */
type Word = [string, string?];
const PT = {
  prefixes: { CRONO: 'Crono', NEO: 'Neo', PSEUDO: 'Pseudo', HIPER: 'Hiper', PROTO: 'Proto', CRIO: 'Crio', TERMO: 'Termo', BIO: 'Bio', MINI: 'Mini' } satisfies Record<PrefixoId, string>,
  nuclei: {
    GELADEIRA: ['Geladeira', 'F'], CONDENSADOR: ['Condensador', 'M'], FRIGOBAR: ['Frigobar', 'M'], LANTERNA: ['Lanterna', 'F'], FAROL: ['Farol', 'M'], HOLOFOTE: ['Holofote', 'M'],
    REATOR: ['Reator', 'M'], DINAMO: ['Dínamo', 'M'], BATERIA: ['Bateria', 'F'], CHALEIRA: ['Chaleira', 'F'], PROPULSOR: ['Propulsor', 'M'], TURBINA: ['Turbina', 'F'], CATAPULTA: ['Catapulta', 'F'],
    ORGAO: ['Órgão', 'M'], SIRENE: ['Sirene', 'F'], BUZINA: ['Buzina', 'F'], CANHAO: ['Canhão', 'M'], RIFLE: ['Rifle', 'M'], MORTEIRO: ['Morteiro', 'M'],
    INCUBADORA: ['Incubadora', 'F'], ESTUFA: ['Estufa', 'F'], DIGESTOR: ['Digestor', 'M'], ESCULTURA: ['Escultura', 'F'], TOTEM: ['Totem', 'M'], MONOLITO: ['Monólito', 'M'], TRAMBOLHO: ['Trambolho', 'M'], BOMBA: ['Bomba', 'F'], PETARDO: ['Petardo', 'M'], DETONADOR: ['Detonador', 'M'],
  } satisfies Record<NucleoId, [string, 'M' | 'F']>,
  modifiers: {
    R01: ['Termoelétrico', 'Termoelétrica'], R02: ['a Vapor'], R03: ['Supercondutor', 'Supercondutora'], R04: ['de Indução'], R05: ['de Reator'], R06: ['Bioluminescente'],
    R07: ['Metânico', 'Metânica'], R08: ['de Arco Solar'], R09: ['Ressonante'], R10: ['de Fumaça'], R11: ['Eletromagnético', 'Eletromagnética'], R12: ['Eletrostático', 'Eletrostática'],
    R13: ['Giroscópico', 'Giroscópica'], R14: ['de Esporos'], R15: ['Nebular'], R26: ['Orbitante'],
    ATTR_RAD: ['Isotópico', 'Isotópica'], ATTR_CAL: ['de Plasma'], ATTR_FED: ['Fétido', 'Fétida'], ATTR_FRIO: ['Criogênico', 'Criogênica'], ATTR_ENER_POS: ['Elétrico', 'Elétrica'], ATTR_ENER_NEG: ['Faminto', 'Faminta'],
    ATTR_GRAV_POS: ['Pesado', 'Pesada'], ATTR_GRAV_NEG: ['Flutuante'], ATTR_UMID: ['Encharcado', 'Encharcada'], ATTR_FUM: ['Fumegante'], ATTR_BAR: ['Barulhento', 'Barulhenta'], ATTR_BRILHO: ['Reluzente'],
    ATTR_MAG: ['Magnético', 'Magnética'], ATTR_VIB: ['Trepidante'], ATTR_VIVO: ['Vivo', 'Viva'],
  } satisfies Record<ModificadorId, Word>,
  suffixes: {
    ANOM_SINGUL: ['do Colapso'], ANOM_QUIMERA: ['Mutante'], ANOM_PARASITA: ['Parasita'], ANOM_VITRIF: ['Vitrificado', 'Vitrificada'], ANOM_FRATURA: ['Estilhaçado', 'Estilhaçada'], ANOM_CURTO: ['em Curto'],
    ANOM_EMP: ['Ionizado', 'Ionizada'], ANOM_LENTE: ['Ofuscante'], ANOM_ESCORIA: ['de Escória'], ANOM_SONICO: ['Uivante'], REC_MK2: ['Mk-II'], ACAB_GAMBIARRA: ['Remendado', 'Remendada'],
    ORIG_COLONIA: ['da Colônia Morta'], ORIG_PIRATA: ['de Corsário'], ORIG_SONDA: ['da Sonda Velha'], ORIG_ORBITAL: ['Orbital'], ORIG_CARGUEIRO: ['do Cinturão'], ORIG_CORP: ['Corporativo', 'Corporativa'],
  } satisfies Record<SufixoId, Word>,
};
/** Os sufixos com "de" que viram adjetivo quando o modificador também começa com "de". */
const PT_ADJECTIVE: Partial<Record<SufixoId, Word>> = { ORIG_PIRATA: ['Corsário', 'Corsária'], ANOM_ESCORIA: ['Escorificado', 'Escorificada'] };

/** Hífen antes de h, de vogal igual e de Hiper com r. Depois de vogal, r e s dobram. O resto cola. */
function gluePt(prefix: string, nucleus: string): string {
  const next = nucleus.toLowerCase(), last = prefix.at(-1)!, first = plain(next[0]);
  if (first === 'h' || (vowel(first) && first === last) || (last === 'r' && first === 'r')) return `${prefix}-${next}`;
  return prefix + (vowel(last) && 'rs'.includes(first) ? first : '') + next;
}
function writePt({ prefixo, nucleo, modificador, sufixo }: NomeReceita): string[] {
  const [word, gender] = PT.nuclei[nucleo], agree = ([m, f]: Word) => (gender === 'F' && f) || m;
  const middle = modificador && agree(PT.modifiers[modificador]), swap = middle?.startsWith('de ') && sufixo && PT_ADJECTIVE[sufixo];
  return [prefixo ? gluePt(PT.prefixes[prefixo], word) : word, middle ?? '', sufixo ? agree(swap || PT.suffixes[sufixo]) : ''];
}

const EN = {
  prefixes: { CRONO: 'Chrono', NEO: 'Neo', PSEUDO: 'Pseudo', HIPER: 'Hyper', PROTO: 'Proto', CRIO: 'Cryo', TERMO: 'Thermo', BIO: 'Bio', MINI: 'Mini' } satisfies Record<PrefixoId, string>,
  nuclei: {
    GELADEIRA: 'Fridge', CONDENSADOR: 'Condenser', FRIGOBAR: 'Minibar', LANTERNA: 'Lantern', FAROL: 'Beacon', HOLOFOTE: 'Floodlight', REATOR: 'Reactor', DINAMO: 'Dynamo', BATERIA: 'Battery', CHALEIRA: 'Kettle',
    PROPULSOR: 'Thruster', TURBINA: 'Turbine', CATAPULTA: 'Catapult', ORGAO: 'Organ', SIRENE: 'Siren', BUZINA: 'Horn', CANHAO: 'Cannon', RIFLE: 'Rifle', MORTEIRO: 'Mortar',
    INCUBADORA: 'Incubator', ESTUFA: 'Greenhouse', DIGESTOR: 'Digester', ESCULTURA: 'Sculpture', TOTEM: 'Totem', MONOLITO: 'Monolith', TRAMBOLHO: 'Contraption', BOMBA: 'Bomb', PETARDO: 'Firecracker', DETONADOR: 'Detonator',
  } satisfies Record<NucleoId, string>,
  modifiers: {
    R01: 'Thermoelectric', R02: 'Steam', R03: 'Superconducting', R04: 'Induction', R05: 'Reactor', R06: 'Bioluminescent', R07: 'Methane', R08: 'Solar-Arc', R09: 'Resonant', R10: 'Smoke',
    R11: 'Electromagnetic', R12: 'Electrostatic', R13: 'Gyroscopic', R14: 'Spore', R15: 'Nebular', R26: 'Orbiting',
    ATTR_RAD: 'Isotopic', ATTR_CAL: 'Plasma', ATTR_FED: 'Rancid', ATTR_FRIO: 'Cryogenic', ATTR_ENER_POS: 'Electric', ATTR_ENER_NEG: 'Hungry', ATTR_GRAV_POS: 'Heavy', ATTR_GRAV_NEG: 'Floating',
    ATTR_UMID: 'Soggy', ATTR_FUM: 'Smoking', ATTR_BAR: 'Noisy', ATTR_BRILHO: 'Gleaming', ATTR_MAG: 'Magnetic', ATTR_VIB: 'Rattling', ATTR_VIVO: 'Living',
  } satisfies Record<ModificadorId, string>,
  /** Adjetivo vai no começo; os outros, no fim. */
  suffixes: {
    ANOM_SINGUL: ['of the Collapse', 'end'], ANOM_QUIMERA: ['Mutant'], ANOM_PARASITA: ['Parasitic'], ANOM_VITRIF: ['Vitrified'], ANOM_FRATURA: ['Shattered'], ANOM_CURTO: ['Shorted'],
    ANOM_EMP: ['Ionized'], ANOM_LENTE: ['Blinding'], ANOM_ESCORIA: ['Slagged'], ANOM_SONICO: ['Howling'], REC_MK2: ['Mk II', 'end'], ACAB_GAMBIARRA: ['Patched-Up'],
    ORIG_COLONIA: ['of the Dead Colony', 'end'], ORIG_PIRATA: ['Corsair'], ORIG_SONDA: ['of the Old Probe', 'end'], ORIG_ORBITAL: ['Orbital'], ORIG_CARGUEIRO: ['of the Belt', 'end'], ORIG_CORP: ['Corporate'],
  } satisfies Record<SufixoId, [string, 'end'?]>,
};
function writeEn({ prefixo, nucleo, modificador, sufixo }: NomeReceita): string[] {
  const prefix = prefixo && EN.prefixes[prefixo], word = EN.nuclei[nucleo], next = word.toLowerCase();
  const whole = prefix ? prefix + (vowel(next[0]) && prefix.at(-1) === next[0] ? '-' : '') + next : word;
  const [text, place]: [string, 'end'?] = sufixo ? EN.suffixes[sufixo] : [''], middle = modificador ? EN.modifiers[modificador] : '';
  return place ? [middle, whole, text] : [text, middle, whole];
}

/** Exportado para o teste varrer todas as combinações. */
export const WORDS = { 'pt-BR': PT, en: EN } satisfies Record<Lang, unknown>;
const GRAMMAR: Record<Lang, { dict: Dict; write: (r: NomeReceita) => string[] }> = { 'pt-BR': { dict: ptBR, write: writePt }, en: { dict: en, write: writeEn } };

/** Passou de 46 letras, a frase sai sem o sufixo. A receita guardada não muda. */
export function writeName(name: NomeRef, lang: Lang): string {
  const { dict, write } = GRAMMAR[lang];
  if (name.tipo === 'livre') return name.texto;
  if (name.tipo === 'chave') return dict.parts[name.chave];
  const phrase = (r: NomeReceita) => write(r).filter(Boolean).join(' '), full = phrase(name);
  return full.length > MAX ? phrase({ ...name, sufixo: undefined }) : full;
}

/** O lado negativo dos três bipolares tem nome próprio. */
type Pole = 'temp' | 'energia' | 'gravidade';
const LEVELS = {
  'pt-BR': { M: ['baixo', 'médio', 'alto'], F: ['baixa', 'média', 'alta'], negative: { temp: 'Frio', energia: 'Dreno', gravidade: 'Empuxo' } satisfies Record<Pole, string> },
  en: { words: ['Low', 'Medium', 'High'], negative: { temp: 'cold', energia: 'drain', gravidade: 'lift' } satisfies Record<Pole, string> },
};
const FEMININE: readonly AtributoId[] = ['temp', 'energia', 'gravidade', 'radiacao', 'umidade', 'fumaca', 'vibracao'];

/** "Temperatura alta", "Frio médio": as faixas do motor (15, 40, 75) em palavras. Na banda morta, null. */
export function writeLevel(attr: AtributoId, value: number, lang: Lang): string | null {
  const size = Math.abs(value), level = size >= 75 ? 2 : size >= 40 ? 1 : size >= 15 ? 0 : -1, pole = value < 0 ? (attr as Pole) : null;
  if (level < 0) return null;
  if (lang === 'en') return `${LEVELS.en.words[level]} ${pole ? LEVELS.en.negative[pole] : en.attributes[attr].toLowerCase()}`;
  return pole ? `${LEVELS['pt-BR'].negative[pole]} ${LEVELS['pt-BR'].M[level]}` : `${ptBR.attributes[attr]} ${LEVELS['pt-BR'][FEMININE.includes(attr) ? 'F' : 'M'][level]}`;
}
