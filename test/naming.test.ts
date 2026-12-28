import { describe, expect, it } from 'vitest';
import { chooseName, drawNucleus, type NameFacts } from '../src/engine/sim/naming.ts';
import type { FuncaoEmergente, NomeReceita, NucleoId } from '../src/engine/types/schema.ts';
import { vector } from './helpers.ts';

const facts = (f: Partial<NameFacts>): NameFacts => ({ vector: vector({}), reactions: [], instability: 0, tape: 0, fused: 0, depth: 0, parts: 3, marks: [], origins: ['ORIG_ORBITAL'], ...f });
const pick = (nucleo: NucleoId, f: Partial<NameFacts>) => { const { tipo: _, ...r } = chooseName(nucleo, facts(f)) as NomeReceita; return r; };

describe('chaves do nome', () => {
  it('o núcleo sai da função e do hash, e todos aparecem', () => {
    const of = (job: FuncaoEmergente) => new Set(Array.from({ length: 200 }, (_, i) => drawNucleus(job, `h${i}`)));
    expect(of('GERADOR_ENERGIA')).toEqual(new Set(['REATOR', 'DINAMO', 'BATERIA', 'CHALEIRA']));
    expect(of('SUCATA_INDEFINIDA')).toEqual(new Set(['TRAMBOLHO']));
    expect(drawNucleus('PROPULSOR', 'abc')).toBe(drawNucleus('PROPULSOR', 'abc'));
  });
  it('prefixo: a fila inteira, da maior prioridade para a menor', () => {
    const all: Partial<NameFacts> = { marks: ['ANOM_SINGUL'], fused: 2, tape: 2, instability: 65, depth: 2, vector: vector({ temp: 75, vivo: 90 }), parts: 2 };
    const steps: [string | undefined, Partial<NameFacts>][] = [['CRONO', {}], ['NEO', { marks: [] }], ['PSEUDO', { fused: 1 }], ['HIPER', { tape: 1 }], ['PROTO', { instability: 64 }], ['BIO', { depth: 1 }], ['TERMO', { vector: vector({ temp: 75, vivo: 75 }) }], ['MINI', { vector: vector({ temp: 74, vivo: 74 }) }], [undefined, { parts: 3 }]];
    let now = all;
    for (const [prefix, change] of steps) { now = { ...now, ...change }; expect(pick('TOTEM', now).prefixo).toBe(prefix); }
    expect(pick('TOTEM', { vector: vector({ temp: -75 }) }).prefixo).toBe('CRIO');
  });
  it('gravidade alta sozinha não dá Crono', () => expect(pick('TOTEM', { vector: vector({ gravidade: 99 }) }).prefixo).toBeUndefined());
  it('prefixo pula a etiqueta do núcleo e tenta o próximo', () => {
    expect(pick('GELADEIRA', { vector: vector({ temp: -90 }) }).prefixo).toBeUndefined();
    expect(pick('GELADEIRA', { vector: vector({ temp: -90 }), parts: 2 }).prefixo).toBe('MINI');
    expect(pick('CHALEIRA', { vector: vector({ temp: 90, vivo: 80 }) }).prefixo).toBe('BIO');
  });
  it('modificador: maior bônus, depois menor id, depois o atributo mais forte', () => {
    expect(pick('TOTEM', { reactions: ['R01', 'R05'] }).modificador).toBe('R05');
    expect(pick('TOTEM', { reactions: ['R10', 'R08', 'R01'] }).modificador).toBe('R01');
    expect(pick('CHALEIRA', { reactions: ['R10', 'R08', 'R01'] }).modificador).toBe('R08');
    expect(pick('TOTEM', { vector: vector({ gravidade: -40, fedor: 39 }) }).modificador).toBe('ATTR_GRAV_NEG');
    expect(pick('PROPULSOR', { vector: vector({ gravidade: -40, fedor: 39 }) }).modificador).toBe('ATTR_FED');
    expect(pick('TOTEM', { vector: vector({ umidade: 50, vivo: 50 }) }).modificador).toBe('ATTR_UMID');
  });
  it.each<[string, string, string?]>([['temp', 'ATTR_CAL', 'ATTR_FRIO'], ['energia', 'ATTR_ENER_POS', 'ATTR_ENER_NEG'], ['gravidade', 'ATTR_GRAV_POS', 'ATTR_GRAV_NEG'], ['radiacao', 'ATTR_RAD'], ['umidade', 'ATTR_UMID'], ['fumaca', 'ATTR_FUM'], ['barulho', 'ATTR_BAR'], ['brilho', 'ATTR_BRILHO'], ['magnetismo', 'ATTR_MAG'], ['vibracao', 'ATTR_VIB'], ['fedor', 'ATTR_FED'], ['vivo', 'ATTR_VIVO']])('%s tem palavra própria', (a, plus, minus) => {
    expect(pick('TOTEM', { vector: vector({ [a]: 15 }) }).modificador).toBe(plus);
    expect(pick('TOTEM', { vector: vector({ [a]: 14 }) }).modificador).toBeUndefined();
    if (minus) expect(pick('TOTEM', { vector: vector({ [a]: -15 }) }).modificador).toBe(minus);
  });
  it('sufixo: anomalia, Mk-II, gambiarra e origem', () => {
    const all: Partial<NameFacts> = { marks: ['ANOM_EMP', 'ANOM_ESCORIA'], depth: 1, tape: 1, origins: ['ORIG_SONDA', 'ORIG_CORP'] };
    expect(pick('TOTEM', all).sufixo).toBe('ANOM_EMP');
    expect(pick('TOTEM', { ...all, marks: [] }).sufixo).toBe('REC_MK2');
    expect(pick('TOTEM', { ...all, marks: [], depth: 0 }).sufixo).toBe('ACAB_GAMBIARRA');
    expect(pick('TOTEM', { ...all, marks: [], depth: 0, tape: 0 }).sufixo).toBe('ORIG_SONDA');
  });
  it('sufixo respeita as etiquetas de prefixo e modificador', () => {
    expect(pick('TOTEM', { depth: 2 })).toMatchObject({ prefixo: 'PROTO', sufixo: 'ORIG_ORBITAL' });
    expect(pick('TOTEM', { reactions: ['R26'], origins: ['ORIG_ORBITAL', 'ORIG_CORP'] })).toMatchObject({ modificador: 'R26', sufixo: 'ORIG_CORP' });
    expect(pick('BUZINA', { marks: ['ANOM_SONICO'], depth: 1 }).sufixo).toBe('REC_MK2');
  });
  it('sem nada a dizer, sobra só o núcleo', () => expect(chooseName('TOTEM', facts({ origins: [] }))).toStrictEqual({ tipo: 'receita', nucleo: 'TOTEM' }));
});
