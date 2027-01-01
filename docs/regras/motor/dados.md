# Modelo de dados

Entidades do motor. É o esquema do dossiê 1 com ajustes, marcados com `AJUSTE`: o nome é chave ou receita, e não frase pronta ([idiomas.md](../tecnico/idiomas.md)); a peça tem escola e lista de defeitos; a volatilidade tem uso.

```ts
// Tipos utilitários base
type AtributoId =
  | "temp" | "energia" | "gravidade"                      // Bipolares: -100..+100
  | "radiacao" | "umidade" | "fumaca" | "barulho"
  | "brilho" | "magnetismo" | "vibracao" | "fedor" | "vivo"; // Unipolares: 0..100

type VetorAtributos12D = Record<AtributoId, number>; // No código: 12 números, na ordem acima (`ATTRS` e `AT`)

type TipoOrigem =
  | "ORIG_ORBITAL" | "ORIG_PIRATA" | "ORIG_COLONIA"
  | "ORIG_CORP" | "ORIG_SONDA" | "ORIG_CARGUEIRO";

// AJUSTE: quem construiu a peça
type EscolaId = "INDUSTRIAL" | "ORGANICA" | "ALIENIGENA" | "ANCESTRAL" | "PIRATA";

// AJUSTE: marcas permanentes; pesos e efeitos em bancada/oficio.md
type DefectId =
  | "SOLDA_TORTA" | "PONTA_CHAMUSCADA" | "RISCO_LIXA" | "PARAFUSO_ESPANADO" | "RISCO_CORTE"
  | "MANCHA_TEMPERA" | "VALVULA_EMPENADA" | "GAMBIARRA" | "CICATRIZ_NECROSADA";

type TipoAcabamento = "SOLDA_LIMPA" | "SOLDA_TORTA" | "PARAFUSO_ESPANADO" | "GAMBIARRA";

type FuncaoEmergente =
  | "REFRIGERACAO" | "ILUMINACAO" | "GERADOR_ENERGIA" | "PROPULSOR"
  | "MUSICA_ALERTA" | "ARMA_IMPROVISADA" | "BIOCULTIVO_SUPORTE"
  | "ARTE_BIZARRA" | "SUCATA_INDEFINIDA";

// AJUSTE: referência de nome independente de idioma
type NomeRef =
  | { tipo: "chave"; chave: string }                       // peça de catálogo, ex.: "peca.09"
  | { tipo: "receita"; prefixo?: string; nucleo: string; modificador?: string; sufixo?: string }
  | { tipo: "livre"; texto: string };                      // nome digitado pelo jogador

// 1. ENTIDADE AUXILIAR: LinhagemComprimida (Memória de Origem em O(1))
interface LinhagemComprimida {
  profundidade_recursiva: number;            // 0 = sucata original; >=1 = subpeça compilada/fundida
  total_pecas_ancestrais: number;            // Sucatas originais somadas; 1 na peça de catálogo
  origens_dominantes: Array<{                // Teto rígido: máx. 4 entradas (peso >= 0.05)
    origem: TipoOrigem;
    proporcao: number;                       // AJUSTE: fração das sucatas originais; soma = 1.0
  }>;
  qtd_fusoes_anomalas: number;               // Quantas falhas produtivas compõem a linhagem
  tags_marcos: string[];                     // AJUSTE: máx. 3 anomalias, pela prioridade do sufixo; Mk-II sai da profundidade
  hash_linhagem: string;                     // 64 bits em hex, de cyrb128 sobre as peças; não usa o id
}

// 2. ENTIDADE: Peca (Unifica sucata bruta, subpeça recursiva e peça fundida)
interface Peca {
  id: string;                                // UUID da instância no inventário; nunca entra em conta nem em desempate
  blueprint_id: string;                      // "peca.01".."peca.24" ou "BAKED"/"FUSED"
  nome: NomeRef;                             // AJUSTE: chave de texto ou receita, nunca a frase pronta
  escola: EscolaId;                          // AJUSTE: numa criação ou fundida, a da peça mais cara
  eh_recursiva: boolean;                     // true se resultou de baking de uma Montagem
  eh_fundida: boolean;                       // true se resultou de falha produtiva (PecaFundida)
  valor_base: number;                        // Custo de referência em créditos
  atributos_base: VetorAtributos12D;         // Invariante: apenas 2 a 3 chaves != 0 (fortes)
  forma_celulas: Array<{ dx: number; dy: number }>; // Poliminó em grade 2D (máx. 3x3 se baked)
  sockets_locais: Array<{
    socket_id: string;
    dx: number; dy: number;                  // Posição relativa na grade
    direcao: "N" | "S" | "L" | "O";          // Gira com a rotação da peça
    polaridade: "ENTRADA" | "SAIDA" | "BIDIRECIONAL";
    canais_suportados: Array<"ENERGIA" | "TERMICO" | "MECANICO" | "FLUIDO">;
  }>;
  tags_material: string[];                   // Ex.: ["METAL", "BLINDADO", "ORGANICO"]
  defeitos: DefectId[];                      // AJUSTE: do desmonte e de montagens anteriores; pode repetir
  linhagem: LinhagemComprimida;
  visual_seed: number;                       // Semente determinística para shader/paleta pixel art
}

// 3. ENTIDADE: PecaFundida (Especialização de Peca gerada por falha produtiva)
interface PecaFundida extends Peca {
  eh_fundida: true;
  reacao_falha_origem: string;               // "R16".."R25"
  tag_anomalia: string;                      // Ex.: "ANOM_QUIMERA", "ANOM_VITRIF", "ANOM_SINGUL"
  volatilidade: number;                      // AJUSTE: 20..50; instabilidade inicial da montagem que usar a peça
  pecas_consumidas_resumo: Array<{           // Log compacto apenas da fusão imediata (máx. 6)
    nome: NomeRef;                           // AJUSTE
    origem_principal: TipoOrigem;
  }>;
  cicatriz_visual_tipo: "VITRIFICADO" | "CRISTALIZADO" | "MUTANTE" | "COLAPSADO" | "ESTILHACADO";
}

// 4. ENTIDADE: Conexao (Aresta do Grafo de Sockets na bancada)
interface Conexao {
  id: string;
  peca_a_id: string;
  socket_a_id: string;
  peca_b_id: string;
  socket_b_id: string;
  tipo_acabamento: TipoAcabamento;           // Marcado pela destreza/escolha manual do jogador
  eficiencia_conducao: number;               // 1.00 Limpa | 0.75 Torta | 0.80 Espanado | 0.65 Gambiarra
  fator_vazamento_ruido: number;             // Fração convertida em calor/vibração/instabilidade
  resistencia_mecanica: number;              // Limite contra vibração extrema
}

// 5. ENTIDADE: ReacaoAtiva (Instância detectada durante a simulação da bancada)
interface ReacaoAtiva {
  reacao_id: string;                         // "R01".."R26" (falhas: R16..R25) ou "CONF_..."
  categoria: "UTIL" | "CONFLITO" | "FALHA_FUSAO";
  pecas_envolvidas_ids: string[];            // 2 ou 3 nós participantes
  canal_disparo: "SOCKET" | "CAMPO_RADIAL" | "HIBRIDO";
  intensidade: number;                       // 0.0..1.0 (proporcional à força além do limiar)
  bonus_economico_base: number;              // Ex.: +0.20 (útil) ou -0.15 (conflito)
  contribuicao_instabilidade: number;        // Quanto soma por tick ao acumulador
  tick_ativacao: number;                     // Tick em que cruzou limiar (com histerese)
}

// 6. ENTIDADE: Montagem (Estado completo da bancada 2D)
interface Montagem {
  id: string;
  pecas_posicionadas: Array<{
    peca: Peca;
    grid_x: number;
    grid_y: number;
    rotacao_graus: 0 | 90 | 180 | 270;
    estado_simulado: VetorAtributos12D;      // Estado estabilizado após solver Jacobi
    ativa_na_funcao: boolean;                // false => conta como peça ociosa (anti-exploit)
  }>;
  conexoes: Conexao[];
  vetor_resultante: VetorAtributos12D;       // Vetor consolidado da criação inteira
  reacoes_ativas: ReacaoAtiva[];
  status_simulacao: "ESTAVEL" | "PULSANTE" | "FALHA_FUSAO";
  ticks_ate_resolucao: number;               // 1..20
  instabilidade_final: number;               // 0..100
  nome: NomeRef;                             // AJUSTE: receita da gramática; cada idioma monta a frase
}

// 7. ENTIDADE: Avaliacao (Saída auditável do Motor Econômico para UI e venda)
interface Avaliacao {
  montagem_id: string;
  comprador_id: string;
  funcao_primaria: FuncaoEmergente;
  score_funcao_primaria: number;             // 0.0..1.20
  funcoes_secundarias: FuncaoEmergente[];    // Até 2 funções >= 0.55
  valor_base_bruto: number;
  valor_base_efetivo: number;                // Após soft-cap acima de 500 cr
  multiplicadores: {
    m_funcao: number;                        // [0.65 .. 1.50]
    m_reacoes: number;                       // [0.55 .. 1.60]
    m_eficiencia: number;                    // [0.35 .. 1.15]
    m_linhagem: number;                      // [1.00 .. 1.65]
    m_acabamento: number;                    // [0.50 .. 1.25] (polarizado por comprador)
    m_novidade: number;                      // [0.35 .. 1.00] (saturação de mercado)
    m_cliente: number;                       // [0.35 .. 2.15] (afinidade vetorial)
  };
  alinhamento_atributos: number;             // Diagnóstico para feedback visual ao jogador
  similaridade_mercado_acumulada: number;    // Diagnóstico de saturação
  preco_final_creditos: number;              // max(0.10 * valor_base_bruto, produto)
  retorno_sobre_custo: number;               // preco_final / valor_base_bruto
  feedback_comprador_tags: string[];         // Ex.: ["ADOROU_RADIACAO", "ODIO_GAMBIARRA", "SATURADO"]
}
```

O estado da partida guarda cada peça uma vez só, em `stock` (`Owned`: peça, vaga, dia, trava). A bancada (`bench`) guarda `id`, posição e giro, e `joints` são as `Conexao`. O `id` é `p1`, `p2`..., contado por `nextId`. `pecas_consumidas_resumo` existe na criação e na fundida, e `Resultado` leva `historico_reacoes`, as reações acesas em cada tick.

**Na versão 6 do save** (7D): cada `Owned` ganha `place`, `bag` ou `shelf`, e a vaga é única dentro do lugar; a peça ganha `tecnologia`, de 0 a 100, fora de `atributos_base`, e às vezes `esgotada`; o laudo guardado na criação ganha `tech`. `GameState` ganha `scrap`, o que há no chão (`spot` de 0 a 7, `day`, e uma peça ou um objeto), e `fitted`, os itens já entregues da lista do reparo atual.

Na versão 3 do save entram o objeto na bancada e o tesouro da peça. A peça dentro do objeto ainda não existe em `stock`: nasce ao sair ([desmonte](../bancada/desmonte.md)).

```ts
// Em GameState
salvage: { object: ObjectId; loose: FixadorId[]; stripped: FixadorId[]; out: PartId[]; marks: { part: PartId; defect: DefectId }[]; found: boolean; polished: boolean } | null;
opened: number;      // quantos objetos já abriu: semente dos fios piratas e das válvulas
unlocked: ObjectId;  // 1 a 6
// Em Peca
tesouro?: { id: TesouroId; revelado: boolean };
```

Na versão 4 entram o dinheiro, as visitas e a fila, e a criação passa a guardar os dados do próprio preço ([clientes-compradores.md](../conteudo/clientes-compradores.md)).

```ts
// Em GameState
money: number; debt: number;       // créditos inteiros
client: Visit | null;              // quem está no Balcão
visits: Visit[];                   // quem ainda vem hoje; o sino chama o primeiro
queue: Salvage[];                  // objetos comprados, fechados
sales: VetorAtributos12D[];        // as 12 últimas vendas: a saturação do preço
met: ClientId[];                   // clientes já atendidos, para o laudo
today: { earned; spent; debtPaid; sold; bought };   // o resumo do dia
lineageLedger: LineageRecord[];    // cada criação e fusão: de que veio, em que dia, a quem foi vendida e por quanto
// Em Salvage
seed: number;                      // o número do objeto: sorteia os fios piratas e as válvulas dele
secret: boolean;                   // se tem tesouro. Sem segredo, não há pista
// Visit: { client, patience, round, mood, usedTools } e "buy", ou "sell" com { offer: Salvage; ask }
// Em Peca, só na criação
laudo?: Laudo;                     // o vetor inteiro, as reações, a contagem de peças: a entrada do preço
```

Na versão 5 entram as encomendas e a nave ([megaprojetos.md](../metas/megaprojetos.md)).

```ts
// Em GameState
offers: Order[];                   // 0 ou 2, para escolher
order: Order | null;               // a aberta, com ao menos um módulo por entregar
filled: number; repairs: number;   // encomendas completas até hoje; reparos da nave, de 0 a 3
// Order: { theme: ThemeId; modules: OrderModule[]; bonus: number }
// OrderModule: { rules: Rule[]; pay: number; done: boolean }, com 2 regras
// Rule: { attr: AtributoId; op: '>=' | '<='; value: number }
```

- `opened` continua contando objetos, comprados ou não, e dá o `seed` do próximo.
- O `laudo` existe porque a peça guardada só tem os 3 atributos mais fortes: sem ele, ela valeria perto de metade. Os defeitos ficam de fora, porque a peça pode ganhar outros depois. Nada disso muda o que ela vale como ingrediente.
- No `lineageLedger`, `parents` tem de 0 a 48 entradas: vazio é criação de antes do livro.

No código (`src/engine/types/schema.ts`) entram só os campos que algo já usa. Faltam, para quando a tela pedir: `visual_seed`, `intensidade`, `canal_disparo`, `contribuicao_instabilidade`, `fator_vazamento_ruido`, `resistencia_mecanica`, `alinhamento_atributos`, `similaridade_mercado_acumulada`, `retorno_sobre_custo`, `feedback_comprador_tags`, `polaridade` (todo socket é bidirecional), `eh_recursiva` (é o `blueprint_id` `BAKED`) e os números de `Conexao` que saem do acabamento. A alavanca devolve um `Resultado`: a criação ou a peça fundida, a avaliação e as peças que se soltaram.

## Relações com os outros módulos

- **Linhagem:** `LinhagemComprimida` é o que entra no cálculo. O save guarda também o histórico completo como DAG plano (`lineageLedger`, com `parents`), usado pelo Manual e pela exportação ([save.md](../tecnico/save.md)). O cartão leva só um resumo ([cartao.md](../tecnico/cartao.md)).
- **Origem × escola:** `TipoOrigem` diz de que nave ou frota a peça veio. A [escola de engenharia](../conteudo/escolas.md) diz quem a construiu (parafuso, fio, perigo). São campos diferentes.
- **Cicatrizes:** `defeitos` conta para o preço, junto com o acabamento das juntas. A posição de cada marca no sprite fica em outra lista ([pixel-art.md](../bancada/pixel-art.md)).
- **Peça de visitante:** precisa de `isVisitor` e licença mínima ([eventos-desafios.md](../social/eventos-desafios.md)).

---
Origem: [modelo de dados](../../pesquisa/1-motor/4.2-modelo-de-dados.md)
