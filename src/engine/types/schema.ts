export type RngState128 = [number, number, number, number];

/** Bancada em blocos de 32×32, igual em todo aparelho. */
export const BENCH = { cols: 8, rows: 6 } as const;
export const NAME_MAX = 24;

export type Turns = 0 | 1 | 2 | 3;
/** Uma peça do jogador. Mora aqui mesmo quando está na bancada, que só guarda o `id`: assim ela nunca some nem duplica. */
export interface Owned {
  peca: Peca;
  /** Na mochila, que vai com o jogador e é a única que as estações veem, ou na prateleira, que é infinita. */
  place: 'bag' | 'shelf';
  /** Vaga nesse lugar, da esquerda para a direita e de cima para baixo. Continua dela enquanto está na bancada. */
  slot: number;
  /** Dia em que chegou. */
  day: number;
  /** Com o pino de trava, não vai para a bancada, não se vende e fica em "Guardar tudo". */
  pinned: boolean;
}
/** Espaços da mochila. */
export const BAG = 36;
/** `x` e `y` são o canto de cima, à esquerda, da peça já girada. */
export interface Placed { id: string; x: number; y: number; turns: Turns }

/** O que vai no save. Mudou o formato: nova versão e um passo em persistence/migrations/registry.ts. */
export interface GameState {
  id: string;
  /** Nome da oficina, digitado pelo jogador. */
  name: string;
  worldSeed: number;
  /** Estado do sorteio `world`, que anda em sequência. */
  world: RngState128;
  day: number;
  /** Número do próximo `id` de peça: `p1`, `p2`... */
  nextId: number;
  stock: Owned[];
  bench: Placed[];
  joints: Conexao[];
  /** O objeto no lado Desmontar; null entre um e outro. */
  salvage: Salvage | null;
  /** Quantos objetos já apareceram, comprados ou não: dá o `seed` do próximo. */
  opened: number;
  /** O mais alto que os clientes já podem trazer. */
  unlocked: ObjectId;
  /** Créditos, sempre inteiros. */
  money: number;
  debt: number;
  /** Quem está no Balcão, e quem ainda vem hoje: o sino chama o primeiro. */
  client: Visit | null;
  visits: Visit[];
  /** Objetos comprados, ainda fechados. */
  queue: Salvage[];
  /** Vetores das 12 últimas vendas, da mais nova para a mais velha: a saturação do preço. */
  sales: VetorAtributos12D[];
  /** Clientes já atendidos, na ordem em que apareceram. */
  met: ClientId[];
  today: DaySummary;
  /** As duas encomendas para escolher, ou nenhuma. */
  offers: Order[];
  /** A encomenda aceita, com ao menos um módulo por entregar. */
  order: Order | null;
  /** Encomendas completas até hoje, e reparos já feitos na nave. */
  filled: number;
  repairs: number;
  /** Itens já entregues da lista do reparo atual, pela posição nela. */
  fitted: number[];
  /** O que há no chão da área de sucata. */
  scrap: Scrap[];
  /** Cada criação e fusão, na ordem em que nasceram. */
  lineageLedger: LineageRecord[];
}

// ───────── Balcão. Regras em docs/regras/conteudo/clientes-compradores.md. Os ids ficam aqui porque o validador do save e os textos não leem o conteúdo. ─────────
export const CLIENT_IDS = ['caminhoneiro', 'colecionadora', 'contrabandista', 'cultivadora', 'inspetor', 'novato', 'cientista', 'revendedor'] as const;
export type ClientId = (typeof CLIENT_IDS)[number];
/** Por que um cliente não compra uma peça. */
export type Refusal = 'NOISY' | 'FLAWED' | 'RADIATION' | 'ALIVE' | 'BOMB';
interface VisitBase {
  client: ClientId;
  patience: number;
  /** Ofertas já recusadas. */
  round: number;
  /** Em %, quanto ele paga a mais ou a menos hoje. Sorteado com a visita: recarregar não muda. */
  mood: number;
  /** Ferramentas já pagas com paciência: valem para o objeto inteiro. */
  usedTools: Inspector[];
}
/** `buy`: quer comprar. `sell`: trouxe um objeto, e pede `ask` por ele. */
export type Visit = VisitBase & ({ kind: 'buy' } | { kind: 'sell'; offer: Salvage; ask: number });
/** Os temas de encomenda. Um tema publicado não muda de cliente nem de nome: a partida só guarda o id. */
export const THEME_IDS = ['cabine', 'oficina', 'estufa', 'alarme', 'carga', 'vitrine', 'mostruario', 'experimento', 'berco', 'ancora'] as const;
export type ThemeId = (typeof THEME_IDS)[number];
export const OPS = ['>=', '<='] as const;
/** "Energia de 60 ou mais". */
export interface Rule { attr: AtributoId; op: (typeof OPS)[number]; value: number }
/** Um módulo da encomenda: o que ele exige e o que paga na entrega. */
export interface OrderModule { rules: Rule[]; pay: number; done: boolean }
/** Exigências e valores vão gravados: mudar a tabela depois não muda a encomenda aberta. */
export interface Order { theme: ThemeId; modules: OrderModule[]; bonus: number }
/** O que entrou e saiu hoje. `sold` e `bought` contam negócios; os outros, créditos. */
export interface DaySummary { earned: number; spent: number; debtPaid: number; sold: number; bought: number }
export interface LineageRecord {
  id: string;
  kind: 'BAKED' | 'FUSED';
  name: NomeRef;
  day: number;
  origin: TipoOrigem;
  /** Peça de catálogo pelo molde; criação e fusão, pelo `id`. Vazio no que já existia antes do livro. */
  parents: string[];
  anomaly?: AnomaliaId;
  soldTo?: ClientId;
  soldDay?: number;
  soldPrice?: number;
}

// ───────── Motor. Regras em docs/regras/motor/; os nomes dos campos são os de dados.md. ─────────
// Os ids abaixo vão para save e cartão: podem crescer, nunca mudar.

/** A ordem é a do vetor: `atributos_base[0]` é temperatura. */
export const ATTRS = ['temp', 'energia', 'gravidade', 'radiacao', 'umidade', 'fumaca', 'barulho', 'brilho', 'magnetismo', 'vibracao', 'fedor', 'vivo'] as const;
export type AtributoId = (typeof ATTRS)[number];
/** Posição de cada atributo no vetor. */
export const AT = Object.fromEntries(ATTRS.map((a, i) => [a, i])) as Record<AtributoId, number>;
/** 12 números, na ordem de ATTRS. Os 3 primeiros vão de -100 a +100; os outros, de 0 a 100. */
export type VetorAtributos12D = readonly number[];

export const PART_IDS = [
  'peca.01', 'peca.02', 'peca.03', 'peca.04', 'peca.05', 'peca.06', 'peca.07', 'peca.08', 'peca.09', 'peca.10', 'peca.11', 'peca.12',
  'peca.13', 'peca.14', 'peca.15', 'peca.16', 'peca.17', 'peca.18', 'peca.19', 'peca.20', 'peca.21', 'peca.22', 'peca.23', 'peca.24',
] as const;
export type PartId = (typeof PART_IDS)[number];

// ───────── Desmonte. Regras em docs/regras/bancada/desmonte.md. Os ids ficam aqui porque o validador do save não lê o catálogo. ─────────
export const OBJECT_IDS = [1, 2, 3, 4, 5, 6] as const;
export type ObjectId = (typeof OBJECT_IDS)[number];
/** O que prende cada peça no objeto: número da peça e do fixador. */
export const FIXADOR_IDS = [
  '01.1', '02.1', '02.2', '03.1', '03.2', '04.1', '04.2', '04.3',
  '05.1', '05.2', '06.1', '07.1', '07.2', '07.3', '08.1',
  '09.1', '10.1', '10.2', '10.3', '11.1', '12.1',
  '13.1', '13.2', '14.1', '15.1', '16.1', '16.2', '16.3', '16.4',
  '17.1', '17.2', '18.1', '18.2', '18.3', '18.4', '19.1', '20.1', '20.2',
  '21.1', '21.2', '21.3', '21.4', '22.1', '23.1', '24.1',
] as const;
export type FixadorId = (typeof FIXADOR_IDS)[number];
export type FixadorKind = 'screw' | 'seam' | 'wire' | 'pin' | 'valve' | 'core' | 'living' | 'crust';
/** Ponteira da Chave. A tri-lobada solta no sentido do relógio; as outras, ao contrário. */
export const TIPS = ['hex', 'cross', 'tri'] as const;
export type Tip = (typeof TIPS)[number];
/** As ferramentas de inspeção, na ordem das teclas 1 a 5. */
export const INSPECT = ['thermo', 'geiger', 'stetho', 'lens', 'scale'] as const;
export type Inspector = (typeof INSPECT)[number];
/** Por que a ordem estava errada; `SCREW_FIRST` só trava. */
export type Why = 'SCREW_FIRST' | 'EARTH' | 'AMBER' | 'NERVE' | 'TRIGGER' | 'PINS' | 'HOT_BARREL' | 'DRAIN' | 'JET' | 'AGITATED' | 'PRESSURE' | 'BARE_CORE';
export const TREASURES = ['LIGA_RARA', 'IA_PRESA', 'REPLICA', 'CONTRABANDO', 'SIMBIONTE', 'BRASAO'] as const;
export type TesouroId = (typeof TREASURES)[number];
/** As peças do objeto `n`: 4 por objeto, na ordem do catálogo. */
export const partsOf = (object: ObjectId): readonly PartId[] => PART_IDS.slice((object - 1) * 4, object * 4);
/** O objeto aberto. A peça lá dentro ainda não existe em `stock`: nasce ao sair, com as marcas que ganhou. */
export interface Salvage {
  object: ObjectId;
  /** Número de ordem do objeto: semente dos fios piratas e das válvulas dele. */
  seed: number;
  /** Tem tesouro ou réplica? Sem segredo, não há pista na tela. */
  secret: boolean;
  /** Na ordem em que saíram. */
  loose: FixadorId[];
  /** Parafusos espanados, que agora só saem com o cortador. */
  stripped: FixadorId[];
  out: PartId[];
  marks: { part: PartId; defect: DefectId }[];
  /** Uma ferramenta já confirmou o tesouro, e a crosta dele já foi polida. */
  found: boolean;
  polished: boolean;
}
/** Quantas coisas cabem no chão da área de sucata. */
export const SCRAP_MAX = 8;
/** Uma coisa no chão: uma peça, ainda sem `id`, ou um objeto inteiro e estragado. `spot`: qual dos lugares, de 0 a 7. */
export type Scrap = { spot: number; day: number } & ({ peca: Peca } | { object: Salvage });

/** Na ordem de prioridade do sufixo do nome, que desempata a origem dominante. */
export const ORIGINS = ['ORIG_COLONIA', 'ORIG_PIRATA', 'ORIG_SONDA', 'ORIG_ORBITAL', 'ORIG_CARGUEIRO', 'ORIG_CORP'] as const;
export type TipoOrigem = (typeof ORIGINS)[number];
export const SCHOOLS = ['INDUSTRIAL', 'ORGANICA', 'ALIENIGENA', 'ANCESTRAL', 'PIRATA'] as const;
export type EscolaId = (typeof SCHOOLS)[number];
export const DEFECTS = [
  'SOLDA_TORTA', 'PONTA_CHAMUSCADA', 'RISCO_LIXA', 'PARAFUSO_ESPANADO', 'RISCO_CORTE', 'MANCHA_TEMPERA', 'VALVULA_EMPENADA', 'GAMBIARRA', 'CICATRIZ_NECROSADA',
] as const;
export type DefectId = (typeof DEFECTS)[number];
export const FINISHES = ['SOLDA_LIMPA', 'SOLDA_TORTA', 'PARAFUSO_ESPANADO', 'GAMBIARRA'] as const;
export type TipoAcabamento = (typeof FINISHES)[number];
export const CHANNELS = ['ENERGIA', 'TERMICO', 'MECANICO', 'FLUIDO'] as const;
export type Canal = (typeof CHANNELS)[number];
export const DIRECTIONS = ['N', 'L', 'S', 'O'] as const;
export type Direcao = (typeof DIRECTIONS)[number];

export type FuncaoUtil =
  | 'REFRIGERACAO' | 'ILUMINACAO' | 'GERADOR_ENERGIA' | 'PROPULSOR' | 'MUSICA_ALERTA' | 'ARMA_IMPROVISADA' | 'BIOCULTIVO_SUPORTE' | 'ARTE_BIZARRA';
/** `BOMBA` vale por cima da função que a criação teria. */
export type FuncaoEmergente = FuncaoUtil | 'BOMBA' | 'SUCATA_INDEFINIDA';
export const USEFUL_IDS = ['R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R08', 'R09', 'R10', 'R11', 'R12', 'R13', 'R14', 'R15', 'R26'] as const;
export type UtilId = (typeof USEFUL_IDS)[number];
export const FAILURE_IDS = ['R16', 'R17', 'R18', 'R19', 'R20', 'R21', 'R22', 'R23', 'R24', 'R25'] as const;
export type FalhaId = (typeof FAILURE_IDS)[number];
export type ReacaoId = UtilId | FalhaId;
export type ConflitoId = 'CONF_UMID_ENER' | 'CONF_GRAV_OPOSTA' | 'CONF_SIFAO_ENER' | 'CONF_VIVO_TEMP' | 'CONF_FUM_BRILHO' | 'CONF_VIB_ENER';
/** Na ordem de prioridade do sufixo do nome, a mesma em que as falhas dão nome à fusão. */
export const ANOMALIES = ['ANOM_SINGUL', 'ANOM_QUIMERA', 'ANOM_PARASITA', 'ANOM_VITRIF', 'ANOM_FRATURA', 'ANOM_CURTO', 'ANOM_EMP', 'ANOM_LENTE', 'ANOM_ESCORIA', 'ANOM_SONICO'] as const;
export type AnomaliaId = (typeof ANOMALIES)[number];
export const SCARS = ['VITRIFICADO', 'CRISTALIZADO', 'MUTANTE', 'COLAPSADO', 'ESTILHACADO'] as const;
export type CicatrizId = (typeof SCARS)[number];

export const PREFIXES = ['CRONO', 'NEO', 'PSEUDO', 'HIPER', 'PROTO', 'CRIO', 'TERMO', 'BIO', 'MINI'] as const;
export type PrefixoId = (typeof PREFIXES)[number];
export const NUCLEI = [
  'GELADEIRA', 'CONDENSADOR', 'FRIGOBAR', 'LANTERNA', 'FAROL', 'HOLOFOTE', 'REATOR', 'DINAMO', 'BATERIA', 'CHALEIRA', 'PROPULSOR', 'TURBINA', 'CATAPULTA',
  'ORGAO', 'SIRENE', 'BUZINA', 'CANHAO', 'RIFLE', 'MORTEIRO', 'INCUBADORA', 'ESTUFA', 'DIGESTOR', 'ESCULTURA', 'TOTEM', 'MONOLITO', 'TRAMBOLHO', 'BOMBA', 'PETARDO', 'DETONADOR',
] as const;
export type NucleoId = (typeof NUCLEI)[number];
export const MODIFIERS = [
  ...USEFUL_IDS, 'ATTR_RAD', 'ATTR_CAL', 'ATTR_FED', 'ATTR_FRIO', 'ATTR_ENER_POS', 'ATTR_ENER_NEG', 'ATTR_GRAV_POS', 'ATTR_GRAV_NEG',
  'ATTR_UMID', 'ATTR_FUM', 'ATTR_BAR', 'ATTR_BRILHO', 'ATTR_MAG', 'ATTR_VIB', 'ATTR_VIVO',
] as const;
export type ModificadorId = (typeof MODIFIERS)[number];
export const SUFFIXES = [...ANOMALIES, 'REC_MK2', 'ACAB_GAMBIARRA', ...ORIGINS] as const;
export type SufixoId = (typeof SUFFIXES)[number];
export interface NomeReceita { tipo: 'receita'; prefixo?: PrefixoId; nucleo: NucleoId; modificador?: ModificadorId; sufixo?: SufixoId }
export type ChavePeca = PartId | `fundida.${FalhaId}`;
/** Nome sem idioma: i18n/names.ts escreve a frase. */
export type NomeRef = { tipo: 'chave'; chave: ChavePeca } | NomeReceita | { tipo: 'livre'; texto: string };

export interface LinhagemComprimida {
  /** 0 na sucata original; 1 ou mais em criação e peça fundida. */
  profundidade_recursiva: number;
  /** Sucatas originais somadas: 1 na peça de catálogo. */
  total_pecas_ancestrais: number;
  /** Até 4, da maior para a menor; as proporções somam 1. */
  origens_dominantes: { origem: TipoOrigem; proporcao: number }[];
  qtd_fusoes_anomalas: number;
  /** Até 3, na ordem de ANOMALIES. */
  tags_marcos: AnomaliaId[];
  /** 64 bits em hexadecimal, feitos das peças e nunca do `id`. */
  hash_linhagem: string;
}

export const MATERIALS = ['BLINDADO', 'ISOLANTE'] as const;
export type MaterialId = (typeof MATERIALS)[number];
export interface SocketLocal { socket_id: string; dx: number; dy: number; direcao: Direcao; canais_suportados: Canal[] }

export interface ResumoConsumida { nome: NomeRef; origem_principal: TipoOrigem }

interface PecaBase {
  /** Da instância, sorteado por quem cria. Não entra em conta nem em desempate. */
  id: string;
  nome: NomeRef;
  escola: EscolaId;
  valor_base: number;
  /** Nível tecnológico, de 0 a 100: o 13º atributo. Fora do vetor, porque não se propaga nem reage. */
  tecnologia: number;
  /** Perdeu a força: atributos pela metade. Só na área de sucata. */
  esgotada?: true;
  /** 2 a 3 valores diferentes de zero. */
  atributos_base: VetorAtributos12D;
  forma_celulas: { dx: number; dy: number }[];
  sockets_locais: SocketLocal[];
  tags_material: MaterialId[];
  /** Do desmonte e de montagens anteriores; pode repetir. */
  defeitos: DefectId[];
  linhagem: LinhagemComprimida;
  /** De que peças foi feita, só na última montagem e até 6. Peça de catálogo não tem. */
  pecas_consumidas_resumo?: ResumoConsumida[];
  /** Não revelado: só a réplica que ninguém desmascarou. O laudo revela. */
  tesouro?: { id: TesouroId; revelado: boolean };
}
export interface PecaFundida extends PecaBase {
  blueprint_id: 'FUSED';
  eh_fundida: true;
  reacao_falha_origem: FalhaId;
  tag_anomalia: AnomaliaId;
  /** Instabilidade com que começa a montagem que usar a peça. */
  volatilidade: number;
  cicatriz_visual_tipo: CicatrizId;
}
/** O que o motor usou no preço da criação. Sem os defeitos, que ela pode ganhar depois, nem as vendas. */
export interface Laudo {
  /** Os 12 atributos; a peça só guarda os 3 mais fortes. */
  vector: VetorAtributos12D; reactions: UtilId[];
  parts: number; idle: number;
  /** Soma dos valores-base. */
  value: number;
  /** Origens diferentes, peças fundidas e a maior profundidade. */
  origins: number; fused: number; depth: number;
  /** Nível tecnológico: a média das peças, pesada pelo valor-base. */
  tech: number;
  /** Soma dos descontos dos conflitos. */
  discount: number;
  instability: number;
}
/** `laudo`: só em criação. A guardada antes da versão 4 do save não tem. */
export interface PecaInteira extends PecaBase { blueprint_id: PartId | 'BAKED'; eh_fundida: false; laudo?: Laudo }
export type Peca = PecaInteira | PecaFundida;

/** `grid_x` e `grid_y` são o canto de cima, à esquerda, da peça já girada. */
export interface Posicionada { peca: Peca; grid_x: number; grid_y: number; rotacao_graus: 0 | 90 | 180 | 270 }
export interface Conexao { peca_a_id: string; socket_a_id: string; peca_b_id: string; socket_b_id: string; tipo_acabamento: TipoAcabamento }
export interface Montagem { pecas_posicionadas: Posicionada[]; conexoes: Conexao[] }
export type MontagemInvalida = 'EMPTY' | 'OUTSIDE' | 'OVERLAP' | 'SAME_ID' | 'BAD_JOINT';

export type StatusSimulacao = 'ESTAVEL' | 'PULSANTE' | 'FALHA_FUSAO';
export interface ReacaoAtiva { reacao_id: ReacaoId; pecas_envolvidas_ids: string[] }

export interface Avaliacao {
  funcao_primaria: FuncaoEmergente;
  score_funcao_primaria: number;
  /** Até 2. */
  funcoes_secundarias: FuncaoUtil[];
  valor_base_bruto: number;
  valor_base_efetivo: number;
  multiplicadores: { m_funcao: number; m_reacoes: number; m_eficiencia: number; m_linhagem: number; m_acabamento: number; m_novidade: number; m_cliente: number; m_tecnologia: number };
  /** As parcelas de `m_reacoes`, uma por reação ativa; a repetida vale metade. */
  bonus_reacoes: { reacao_id: UtilId; bonus: number }[];
  conflitos: { conflito_id: ConflitoId; desconto: number }[];
  pecas_ociosas_ids: string[];
  /** Das peças e das juntas; pode repetir. */
  defeitos: DefectId[];
  preco_final_creditos: number;
}

/** O que sai quando a alavanca é puxada. */
export interface Resultado {
  status_simulacao: StatusSimulacao;
  ticks_ate_resolucao: number;
  /** 0 a 99; 100 se fundiu. */
  instabilidade_final: number;
  /** Instabilidade antes do primeiro tick e depois de cada um. */
  historico_instabilidade: number[];
  vetor_resultante: VetorAtributos12D;
  reacoes_ativas: ReacaoAtiva[];
  /** As reações acesas em cada tick, para a tela acompanhar. */
  historico_reacoes: ReacaoAtiva[][];
  /** A falha que deu nome à fusão, ou null se não fundiu. */
  falha: FalhaId | null;
  /** Null se fundiu: o que se vende é a peça nova. */
  avaliacao: Avaliacao | null;
  /** A criação, ou a peça fundida, pronta para a prateleira. */
  peca: Peca;
  /** Peças que a fusão não alcançou, inteiras. */
  soltas: Peca[];
}
