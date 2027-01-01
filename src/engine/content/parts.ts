// As 24 peças de docs/regras/conteudo/catalogo-pecas.md; test/content.test.ts compara as duas listas.
import { ATTRS, type AtributoId, type Canal, type Direcao, type EscolaId, type PartId, type PecaInteira, type SocketLocal, type TipoOrigem } from '../types/schema.ts';
import { lineageHash } from '../sim/lineage.ts';

interface Blueprint {
  escola: EscolaId; valor: number;
  /** Nível tecnológico. */
  tec: number;
  w: number; h: number;
  /** Lado, célula e canal extra: `O00E` é o lado oeste da célula (0,0), com energia. `F` é fluido. */
  sockets: string;
  origem: TipoOrigem; attrs: Partial<Record<AtributoId, number>>; tag?: 'BLINDADO' | 'ISOLANTE';
}
const CATALOG: Record<PartId, Blueprint> = {
  'peca.01': { escola: 'INDUSTRIAL', valor: 60, tec: 30, w: 2, h: 1, sockets: 'O00E L10F S00', origem: 'ORIG_ORBITAL', attrs: { temp: 75, brilho: 65, fumaca: 40 } },
  'peca.02': { escola: 'ALIENIGENA', valor: 140, tec: 60, w: 1, h: 1, sockets: 'O00E L00E', origem: 'ORIG_SONDA', attrs: { energia: 90, temp: 85, radiacao: 55 } },
  'peca.03': { escola: 'PIRATA', valor: 25, tec: 10, w: 1, h: 2, sockets: 'N00 L01', origem: 'ORIG_PIRATA', attrs: { vibracao: 45, fedor: 35 } },
  'peca.04': { escola: 'INDUSTRIAL', valor: 55, tec: 40, w: 1, h: 1, sockets: 'O00E L00E', origem: 'ORIG_ORBITAL', attrs: { magnetismo: 70, barulho: 50 } },
  'peca.05': { escola: 'INDUSTRIAL', valor: 45, tec: 25, w: 1, h: 2, sockets: 'N00 S01E', origem: 'ORIG_CARGUEIRO', attrs: { magnetismo: 60, energia: -35 } },
  'peca.06': { escola: 'ANCESTRAL', valor: 90, tec: 35, w: 1, h: 1, sockets: 'O00E L00 S00', origem: 'ORIG_ORBITAL', attrs: { barulho: 80, vibracao: 70, brilho: 35 } },
  'peca.07': { escola: 'ALIENIGENA', valor: 120, tec: 70, w: 1, h: 1, sockets: 'O00E S00E', origem: 'ORIG_SONDA', attrs: { energia: -60, temp: 35, barulho: 45 } },
  'peca.08': { escola: 'PIRATA', valor: 30, tec: 10, w: 2, h: 2, sockets: 'O00F L11F N10 S01', origem: 'ORIG_PIRATA', attrs: { umidade: 75, fedor: 50 }, tag: 'ISOLANTE' },
  'peca.09': { escola: 'INDUSTRIAL', valor: 80, tec: 45, w: 2, h: 1, sockets: 'O00F L10F S00', origem: 'ORIG_CORP', attrs: { temp: -85, umidade: 80 } },
  'peca.10': { escola: 'INDUSTRIAL', valor: 50, tec: 20, w: 2, h: 2, sockets: 'O01E L11F N00', origem: 'ORIG_CARGUEIRO', attrs: { barulho: 85, vibracao: 90, energia: -55 } },
  'peca.11': { escola: 'ALIENIGENA', valor: 150, tec: 80, w: 1, h: 1, sockets: 'O00E L00E S00', origem: 'ORIG_CORP', attrs: { gravidade: -80, temp: -50, brilho: 70 } },
  'peca.12': { escola: 'PIRATA', valor: 25, tec: 5, w: 2, h: 1, sockets: 'O00F L10F', origem: 'ORIG_PIRATA', attrs: { umidade: 90, fedor: 85, vivo: 30 } },
  'peca.13': { escola: 'INDUSTRIAL', valor: 75, tec: 40, w: 2, h: 2, sockets: 'S01E O00 L10', origem: 'ORIG_CARGUEIRO', attrs: { gravidade: -65, barulho: 75, vibracao: 65 } },
  'peca.14': { escola: 'ALIENIGENA', valor: 110, tec: 50, w: 1, h: 1, sockets: 'S00E O00', origem: 'ORIG_COLONIA', attrs: { brilho: 95, radiacao: 40, energia: -45 } },
  'peca.15': { escola: 'ORGANICA', valor: 65, tec: 35, w: 1, h: 1, sockets: 'S00F N00', origem: 'ORIG_COLONIA', attrs: { vivo: 70, umidade: 65, fedor: 60 } },
  'peca.16': { escola: 'PIRATA', valor: 35, tec: 15, w: 1, h: 2, sockets: 'N00F S01F', origem: 'ORIG_PIRATA', attrs: { fumaca: 85, fedor: 75, gravidade: -70 } },
  'peca.17': { escola: 'ORGANICA', valor: 130, tec: 55, w: 2, h: 2, sockets: 'O00F L10F S01E', origem: 'ORIG_COLONIA', attrs: { vivo: 95, temp: 65, vibracao: 80 } },
  'peca.18': { escola: 'ORGANICA', valor: 120, tec: 60, w: 1, h: 1, sockets: 'O00E L00E N00F', origem: 'ORIG_COLONIA', attrs: { energia: 85, brilho: 60, vivo: 65 } },
  'peca.19': { escola: 'ORGANICA', valor: 45, tec: 30, w: 2, h: 1, sockets: 'O00F L10F N10', origem: 'ORIG_CARGUEIRO', attrs: { fumaca: 75, umidade: 70, fedor: 90 } },
  'peca.20': { escola: 'PIRATA', valor: 30, tec: 10, w: 1, h: 1, sockets: 'O00F L00F', origem: 'ORIG_PIRATA', attrs: { barulho: 70, gravidade: -60, temp: 45 } },
  'peca.21': { escola: 'ANCESTRAL', valor: 130, tec: 45, w: 2, h: 2, sockets: 'O00 L10 N00 S11', origem: 'ORIG_SONDA', attrs: { gravidade: 90, radiacao: 65 }, tag: 'BLINDADO' },
  'peca.22': { escola: 'ANCESTRAL', valor: 110, tec: 50, w: 2, h: 2, sockets: 'O00 L10E S01', origem: 'ORIG_SONDA', attrs: { magnetismo: 85, barulho: 55, vibracao: 40 } },
  'peca.23': { escola: 'ANCESTRAL', valor: 220, tec: 85, w: 1, h: 1, sockets: 'N00E S00E L00E O00E', origem: 'ORIG_SONDA', attrs: { radiacao: 95, energia: 95, temp: 80 } },
  'peca.24': { escola: 'ALIENIGENA', valor: 140, tec: 75, w: 2, h: 1, sockets: 'O00 L10 S00E', origem: 'ORIG_CORP', attrs: { temp: -70, gravidade: 70, magnetismo: 65 }, tag: 'BLINDADO' },
};
export const PARTS = (Object.keys(CATALOG) as PartId[]).sort();

const EXTRA: Record<string, Canal[]> = { E: ['ENERGIA'], F: ['FLUIDO'], '': [] };
/** Todo socket passa calor e vibração. */
export const socket = (direcao: Direcao, dx: number, dy: number, extra: '' | 'E' | 'F'): SocketLocal =>
  ({ socket_id: `${direcao}${dx}${dy}`, dx, dy, direcao, canais_suportados: ['TERMICO', 'MECANICO', ...EXTRA[extra]] });
export const rectangle = (w: number, h: number) => Array.from({ length: w * h }, (_, i) => ({ dx: i % w, dy: Math.floor(i / w) }));

/** Uma peça de catálogo, nova. Quem chama sorteia o `id`. */
export function newPart(blueprint: PartId, id: string): PecaInteira {
  const b = CATALOG[blueprint];
  return {
    id, blueprint_id: blueprint, eh_fundida: false, nome: { tipo: 'chave', chave: blueprint }, escola: b.escola, valor_base: b.valor, tecnologia: b.tec,
    atributos_base: ATTRS.map((a) => b.attrs[a] ?? 0),
    forma_celulas: rectangle(b.w, b.h),
    sockets_locais: b.sockets.split(' ').map((s) => socket(s[0] as Direcao, Number(s[1]), Number(s[2]), s.slice(3) as '' | 'E' | 'F')),
    tags_material: b.tag ? [b.tag] : [],
    defeitos: [],
    linhagem: {
      profundidade_recursiva: 0, total_pecas_ancestrais: 1, origens_dominantes: [{ origem: b.origem, proporcao: 1 }],
      qtd_fusoes_anomalas: 0, tags_marcos: [], hash_linhagem: lineageHash(blueprint),
    },
  };
}
