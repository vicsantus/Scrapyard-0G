import { describe, expect, it } from 'vitest';
import type { Lang } from '../src/i18n/index.ts';
import { WORDS, writeName } from '../src/i18n/names.ts';
import { chooseName, type NameFacts } from '../src/engine/sim/naming.ts';
import type { ModificadorId, NomeReceita, NucleoId, PrefixoId, SufixoId } from '../src/engine/types/schema.ts';
import { vector } from './helpers.ts';

const base: NameFacts = { vector: vector({}), reactions: [], instability: 0, tape: 0, fused: 0, depth: 0, parts: 3, marks: [], origins: [] };
const both = (r: Omit<NomeReceita, 'tipo'>) => (['pt-BR', 'en'] as Lang[]).map((l) => writeName({ tipo: 'receita', ...r }, l));

// Os 15 de nomes.md, com os do inglês em idiomas.md: das razões da tabela até a frase.
const NAMES: [string, string, NucleoId, Partial<NameFacts>][] = [
  ['Geladeira de Fumaça Orbital', 'Orbital Smoke Fridge', 'GELADEIRA', { vector: vector({ temp: -60 }), reactions: ['R10'], origins: ['ORIG_ORBITAL'] }],
  ['Chaleira de Reator da Sonda Velha', 'Reactor Kettle of the Old Probe', 'CHALEIRA', { reactions: ['R05'], origins: ['ORIG_SONDA'] }],
  ['Hipercanhão Eletromagnético Remendado', 'Patched-Up Electromagnetic Hypercannon', 'CANHAO', { instability: 72, reactions: ['R11'], tape: 1, origins: ['ORIG_PIRATA'] }],
  ['Escultura Nebular Mutante', 'Mutant Nebular Sculpture', 'ESCULTURA', { reactions: ['R15'], fused: 1, depth: 1, marks: ['ANOM_QUIMERA'], origins: ['ORIG_COLONIA'] }],
  ['Protorreator Supercondutor Corporativo', 'Corporate Superconducting Protoreactor', 'REATOR', { depth: 2, reactions: ['R03'], origins: ['ORIG_CORP'] }],
  ['Incubadora Metânica da Colônia Morta', 'Methane Incubator of the Dead Colony', 'INCUBADORA', { reactions: ['R07'], origins: ['ORIG_COLONIA'] }],
  ['Órgão a Vapor Orbital', 'Orbital Steam Organ', 'ORGAO', { reactions: ['R02'], origins: ['ORIG_ORBITAL'] }],
  ['Minilanterna Bioluminescente do Cinturão', 'Bioluminescent Minilantern of the Belt', 'LANTERNA', { parts: 2, reactions: ['R06'], origins: ['ORIG_CARGUEIRO'] }],
  ['Crioturbina de Indução Corsária', 'Corsair Induction Cryoturbine', 'TURBINA', { vector: vector({ temp: -80 }), reactions: ['R04'], origins: ['ORIG_PIRATA'] }],
  ['Condensador Eletrostático Estilhaçado', 'Shattered Electrostatic Condenser', 'CONDENSADOR', { reactions: ['R12'], fused: 1, depth: 1, marks: ['ANOM_FRATURA'], origins: ['ORIG_CORP'] }],
  ['Cronomonólito de Arco Solar do Colapso', 'Solar-Arc Chronomonolith of the Collapse', 'MONOLITO', { reactions: ['R08'], fused: 1, depth: 1, marks: ['ANOM_SINGUL'], origins: ['ORIG_SONDA'] }],
  ['Termomorteiro Fétido Vitrificado', 'Vitrified Rancid Thermomortar', 'MORTEIRO', { vector: vector({ temp: 80, fedor: 60 }), fused: 1, depth: 1, marks: ['ANOM_VITRIF'], origins: ['ORIG_CORP'] }],
  ['Neoestufa Isotópica Parasita', 'Parasitic Isotopic Neogreenhouse', 'ESTUFA', { vector: vector({ radiacao: 60 }), fused: 2, depth: 1, marks: ['ANOM_PARASITA'], origins: ['ORIG_COLONIA'] }],
  ['Pseudossirene Ressonante em Curto', 'Shorted Resonant Pseudosiren', 'SIRENE', { tape: 2, reactions: ['R09'], fused: 1, depth: 1, marks: ['ANOM_CURTO'], origins: ['ORIG_CORP'] }],
  ['Trambolho Fétido Remendado', 'Patched-Up Rancid Contraption', 'TRAMBOLHO', { vector: vector({ fedor: 50 }), tape: 1, origins: ['ORIG_CARGUEIRO'] }],
];

describe('frase do nome', () => {
  it.each(NAMES)('%s · %s', (pt, en, nucleo, f) => {
    const { tipo: _, ...r } = chooseName(nucleo, { ...base, ...f });
    expect(both(r)).toEqual([pt, en]);
  });
  it.each<[string, string, PrefixoId, NucleoId]>([
    ['Termo-órgão', 'Thermo-organ', 'TERMO', 'ORGAO'], ['Crio-órgão', 'Cryo-organ', 'CRIO', 'ORGAO'], ['Mini-incubadora', 'Mini-incubator', 'MINI', 'INCUBADORA'],
    ['Termo-holofote', 'Thermofloodlight', 'TERMO', 'HOLOFOTE'], ['Hiper-reator', 'Hyperreactor', 'HIPER', 'REATOR'], ['Hiper-rifle', 'Hyperrifle', 'HIPER', 'RIFLE'], ['Hipersirene', 'Hypersiren', 'HIPER', 'SIRENE'],
    ['Hiperórgão', 'Hyperorgan', 'HIPER', 'ORGAO'], ['Neoestufa', 'Neogreenhouse', 'NEO', 'ESTUFA'], ['Minirrifle', 'Minirifle', 'MINI', 'RIFLE'], ['Biodínamo', 'Biodynamo', 'BIO', 'DINAMO'],
  ])('%s · %s', (pt, en, prefixo, nucleo) => expect(both({ prefixo, nucleo })).toEqual([pt, en]));
  it('dois "de" seguidos viram adjetivo, no gênero do núcleo; "da" e "do" ficam', () => {
    const pt = (nucleo: NucleoId, modificador: ModificadorId, sufixo: SufixoId) => both({ nucleo, modificador, sufixo })[0];
    expect(pt('CANHAO', 'R04', 'ORIG_PIRATA')).toBe('Canhão de Indução Corsário');
    expect(pt('CANHAO', 'R02', 'ORIG_PIRATA')).toBe('Canhão a Vapor de Corsário');
    expect(pt('SIRENE', 'ATTR_CAL', 'ANOM_ESCORIA')).toBe('Sirene de Plasma Escorificada');
    expect(pt('SIRENE', 'ATTR_MAG', 'ANOM_ESCORIA')).toBe('Sirene Magnética de Escória');
    expect(pt('SIRENE', 'R04', 'ORIG_COLONIA')).toBe('Sirene de Indução da Colônia Morta');
  });
  it('peça de catálogo, peça fundida e nome digitado', () => {
    const names = (chave: 'peca.16' | 'fundida.R23') => (['pt-BR', 'en'] as Lang[]).map((l) => writeName({ tipo: 'chave', chave }, l));
    expect(names('peca.16')).toEqual(['Tanque de Spray Adulterado', 'Tampered Spray Tank']);
    expect(names('fundida.R23')).toEqual(['Diapasão Fraturado Uivante', 'Howling Fractured Tuning Fork']);
    expect(writeName({ tipo: 'livre', texto: 'Trovão do Zé' }, 'en')).toBe('Trovão do Zé');
  });
  it('nenhuma combinação passa de 46: cai só o sufixo, e a receita fica', () => {
    const long: NomeReceita = { tipo: 'receita', prefixo: 'CRONO', nucleo: 'CONDENSADOR', modificador: 'R11', sufixo: 'ORIG_COLONIA' }, copy = { ...long };
    expect((['pt-BR', 'en'] as Lang[]).map((l) => writeName(long, l))).toEqual(['Cronocondensador Eletromagnético', 'Electromagnetic Chronocondenser']);
    expect(long).toEqual(copy);
    for (const lang of ['pt-BR', 'en'] as Lang[]) {
      const w = WORDS[lang], keys = <K extends string>(o: Record<K, unknown>) => Object.keys(o) as K[];
      let longest = 0;
      for (const prefixo of [undefined, ...keys<PrefixoId>(w.prefixes)]) for (const nucleo of keys<NucleoId>(w.nuclei)) for (const modificador of [undefined, ...keys<ModificadorId>(w.modifiers)]) {
        for (const sufixo of [undefined, ...keys<SufixoId>(w.suffixes)]) longest = Math.max(longest, writeName({ tipo: 'receita', prefixo, nucleo, modificador, sufixo }, lang).length);
      }
      expect(longest).toBeLessThanOrEqual(46);
    }
  });
});
