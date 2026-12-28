export type RngState128 = [number, number, number, number];

/** Bancada em blocos de 32×32, igual em todo aparelho. */
export const BENCH = { cols: 8, rows: 6 } as const;
export const NAME_MAX = 24;

export type Turns = 0 | 1 | 2 | 3;
/** Bloco provisório que prova entrada e save. Sai na etapa 4, com uma migração que apaga o campo. */
export interface TestBlock { x: number; y: number; turns: Turns }

/** O que vai no save. Mudou o formato: nova versão e um passo em persistence/migrations/registry.ts. */
export interface GameState {
  id: string;
  /** Nome da oficina, digitado pelo jogador. */
  name: string;
  worldSeed: number;
  /** Estado do sorteio `world`, que anda em sequência. */
  world: RngState128;
  day: number;
  testBlock: TestBlock;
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

export type PartId =
  | 'peca.01' | 'peca.02' | 'peca.03' | 'peca.04' | 'peca.05' | 'peca.06' | 'peca.07' | 'peca.08' | 'peca.09' | 'peca.10' | 'peca.11' | 'peca.12'
  | 'peca.13' | 'peca.14' | 'peca.15' | 'peca.16' | 'peca.17' | 'peca.18' | 'peca.19' | 'peca.20' | 'peca.21' | 'peca.22' | 'peca.23' | 'peca.24';
/** Na ordem de prioridade do sufixo do nome, que desempata a origem dominante. */
export const ORIGINS = ['ORIG_COLONIA', 'ORIG_PIRATA', 'ORIG_SONDA', 'ORIG_ORBITAL', 'ORIG_CARGUEIRO', 'ORIG_CORP'] as const;
export type TipoOrigem = (typeof ORIGINS)[number];
export type EscolaId = 'INDUSTRIAL' | 'ORGANICA' | 'ALIENIGENA' | 'ANCESTRAL' | 'PIRATA';
export type DefectId =
  | 'SOLDA_TORTA' | 'PONTA_CHAMUSCADA' | 'RISCO_LIXA' | 'PARAFUSO_ESPANADO' | 'RISCO_CORTE'
  | 'MANCHA_TEMPERA' | 'VALVULA_EMPENADA' | 'GAMBIARRA' | 'CICATRIZ_NECROSADA';
export type TipoAcabamento = 'SOLDA_LIMPA' | 'SOLDA_TORTA' | 'PARAFUSO_ESPANADO' | 'GAMBIARRA';
export type Canal = 'ENERGIA' | 'TERMICO' | 'MECANICO' | 'FLUIDO';
export type Direcao = 'N' | 'L' | 'S' | 'O';

export type FuncaoUtil =
  | 'REFRIGERACAO' | 'ILUMINACAO' | 'GERADOR_ENERGIA' | 'PROPULSOR' | 'MUSICA_ALERTA' | 'ARMA_IMPROVISADA' | 'BIOCULTIVO_SUPORTE' | 'ARTE_BIZARRA';
export type FuncaoEmergente = FuncaoUtil | 'SUCATA_INDEFINIDA';
export type UtilId = 'R01' | 'R02' | 'R03' | 'R04' | 'R05' | 'R06' | 'R07' | 'R08' | 'R09' | 'R10' | 'R11' | 'R12' | 'R13' | 'R14' | 'R15' | 'R26';
export type FalhaId = 'R16' | 'R17' | 'R18' | 'R19' | 'R20' | 'R21' | 'R22' | 'R23' | 'R24' | 'R25';
export type ReacaoId = UtilId | FalhaId;
export type ConflitoId = 'CONF_UMID_ENER' | 'CONF_GRAV_OPOSTA' | 'CONF_SIFAO_ENER' | 'CONF_VIVO_TEMP' | 'CONF_FUM_BRILHO' | 'CONF_VIB_ENER';
/** Na ordem de prioridade do sufixo do nome, a mesma em que as falhas dão nome à fusão. */
export const ANOMALIES = ['ANOM_SINGUL', 'ANOM_QUIMERA', 'ANOM_PARASITA', 'ANOM_VITRIF', 'ANOM_FRATURA', 'ANOM_CURTO', 'ANOM_EMP', 'ANOM_LENTE', 'ANOM_ESCORIA', 'ANOM_SONICO'] as const;
export type AnomaliaId = (typeof ANOMALIES)[number];
export type CicatrizId = 'VITRIFICADO' | 'CRISTALIZADO' | 'MUTANTE' | 'COLAPSADO' | 'ESTILHACADO';

export type PrefixoId = 'CRONO' | 'NEO' | 'PSEUDO' | 'HIPER' | 'PROTO' | 'CRIO' | 'TERMO' | 'BIO' | 'MINI';
export type NucleoId =
  | 'GELADEIRA' | 'CONDENSADOR' | 'FRIGOBAR' | 'LANTERNA' | 'FAROL' | 'HOLOFOTE' | 'REATOR' | 'DINAMO' | 'BATERIA' | 'CHALEIRA'
  | 'PROPULSOR' | 'TURBINA' | 'CATAPULTA' | 'ORGAO' | 'SIRENE' | 'BUZINA' | 'CANHAO' | 'RIFLE' | 'MORTEIRO'
  | 'INCUBADORA' | 'ESTUFA' | 'DIGESTOR' | 'ESCULTURA' | 'TOTEM' | 'MONOLITO' | 'TRAMBOLHO';
export type ModificadorId =
  | UtilId | 'ATTR_RAD' | 'ATTR_CAL' | 'ATTR_FED' | 'ATTR_FRIO' | 'ATTR_ENER_POS' | 'ATTR_ENER_NEG' | 'ATTR_GRAV_POS' | 'ATTR_GRAV_NEG'
  | 'ATTR_UMID' | 'ATTR_FUM' | 'ATTR_BAR' | 'ATTR_BRILHO' | 'ATTR_MAG' | 'ATTR_VIB' | 'ATTR_VIVO';
export type SufixoId = AnomaliaId | 'REC_MK2' | 'ACAB_GAMBIARRA' | TipoOrigem;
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

export interface SocketLocal { socket_id: string; dx: number; dy: number; direcao: Direcao; canais_suportados: Canal[] }

interface PecaBase {
  /** Da instância, sorteado por quem cria. Não entra em conta nem em desempate. */
  id: string;
  nome: NomeRef;
  escola: EscolaId;
  valor_base: number;
  /** 2 a 3 valores diferentes de zero. */
  atributos_base: VetorAtributos12D;
  forma_celulas: { dx: number; dy: number }[];
  sockets_locais: SocketLocal[];
  tags_material: ('BLINDADO' | 'ISOLANTE')[];
  /** Do desmonte e de montagens anteriores; pode repetir. */
  defeitos: DefectId[];
  linhagem: LinhagemComprimida;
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
export interface PecaInteira extends PecaBase { blueprint_id: PartId | 'BAKED'; eh_fundida: false }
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
  multiplicadores: { m_funcao: number; m_reacoes: number; m_eficiencia: number; m_linhagem: number; m_acabamento: number; m_novidade: number; m_cliente: number };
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
  /** A falha que deu nome à fusão, ou null se não fundiu. */
  falha: FalhaId | null;
  /** Null se fundiu: o que se vende é a peça nova. */
  avaliacao: Avaliacao | null;
  /** A criação, ou a peça fundida, pronta para a prateleira. */
  peca: Peca;
  /** Peças que a fusão não alcançou, inteiras. */
  soltas: Peca[];
}
