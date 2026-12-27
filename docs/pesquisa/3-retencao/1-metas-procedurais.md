<!-- Dossiê 3: Dossiê de Design Sistêmico: Retenção de Longo Prazo, Live-Ops Offline e Camada Social Sem Servidor para Simulador de Ferro-Velho Espacial -->
<!-- Texto integral e congelado. Não editar: o que vale está em docs/regras/. [n] é citação, ver referencias.md. -->

## 1. Geradores de Metas Procedurais Multi-Dia Sem Grind Genérico

### Anatomia da Retenção em Jogos Sistêmicos de Longa Duração

Jogos de alta longevidade evitam o desgaste do *grind* trocando listas de tarefas homogêneas ("entregue 50 peças de ferro") por **hierarquias de problemas acoplados**, nas quais resolver um gargalo desencadeia novas restrições em outra camada[9]. Em *Factorio* — com destaque para a reciclagem de sucata no planeta Fulgora (*Space Age*) — a entrada bruta gera uma mistura heterogênea de saídas que trava toda a operação se o jogador não dominar triagem, transbordamento e reaproveitamento antes de perseguir itens de alta qualidade[11]; conforme apontado em discussões da comunidade sobre o design da expansão, o apelo de centenas de horas vem de operar como uma máquina de resolução de problemas sob restrições evolutivas, e não como um *sandbox* sem atrito[14]. Em *Potion Craft*, encomendas diárias com exigências obrigatórias (!) coexistem com a árvore lendária da Máquina Alquímica (*Nigredo → Albedo → Citrinitas → Rubedo → Pedra Filosofal*), na qual cada estágio requer múltiplos compostos multiefeito, enquanto o livro de receitas automatiza fórmulas já descobertas para manter o esforço concentrado na experimentação e na eficiência[15].

A segunda alavanca de longevidade é controlar **onde a incerteza incide** e converter mecânicas simples em histórias memoráveis. *Slay the Spire* consolidou a aleatoriedade de entrada (*input randomness*): o sorteio ocorre *antes* da decisão do jogador, impedindo estratégias engessadas e transformando cada tentativa frustrada em capital de conhecimento[20]. *Balatro* aprofunda essa lógica com sinergias combinatórias nas quais modificadores aparentemente punitivos (como o selo *Eternal* em apostas altas) passam a funcionar como catalisadores de motores econômicos e de pontuação[21]. Já *RimWorld* articula moldura narrativa, semicontrole e eventos em espiral conduzidos por narradores de IA para gerar consequências encadeadas, valendo-se de visuais minimalistas que amplificam a **apofenia** — a tendência humana de conectar eventos discretos em narrativas coerentes[24]. Complementarmente, *Caves of Qud* gera biografias míticas por **racionalização histórica** (*Schrödinger's Gun*, definindo um evento primeiro e justificando sua causa *ex post facto*) combinada a restrições procedurais online[27], enquanto *Dredge* e *Strange Horticulture* mantêm tensão investigativa prolongada por meio de enciclopédias de anomalias, dedução tátil e ausência de penalidades destrutivas que apaguem o progresso[29].

| **Referência Sistêmica** | **Mecanismo Central de Retenção** | **Princípio Adaptado ao Ferro-Velho Espacial** |
|---|---|---|
| **Factorio / Fulgora**[11] | Gargalos aninhados e reciclagem de sucata mista com risco de saturação. | Desmontar gera subprodutos incômodos (Calor, Fumaça, Fedor) que servem de matéria-prima para fusões de erro. |
| **Potion Craft**[15] | Árvores lendárias + exigências obrigatórias (!) + registro de fórmulas. | Megaprojetos em Árvore (3 a 5 subsistemas) + Manual de Oficina preservando esquemas de fusões já descobertas. |
| **RimWorld**[24] | Narrador de eventos em espiral, apofenia em arte simples e migração *Archonexus*. | Crises de Setor com consequências encadeadas, memória de linhagem e Prestígio com Mala Limitada. |
| **Caves of Qud**[27] | Racionalização histórica *ex post facto* e artefatos culturais diegéticos. | Relíquias Fragmentadas geradas com biografia coerente de estaleiro/setor e assinaturas físicas rastreáveis. |
| **Slay the Spire**[20] | *Input randomness*, meta-progressão sem inflação de poder e *Daily Climb* por seed. | Lotes diários/semanais determinísticos idênticos para todos; prestígio amplia profundidade mecânica sem trivializar o jogo. |
| **Balatro**[21] | Sinergias combinatórias onde "defeitos" atuam como engrenagens do motor. | Fusão recursiva de falhas: atributos nocivos (Radiação, Vibração, Fumaça) são requisitos para forjar anomalias valiosas. |
| **Dredge**[30] | Enciclopédia de aberrações com pistas de condição e erro sem destruição punitiva. | Catálogo de anomalias na bancada; falhas de montagem fundem peças mutantes aproveitáveis em vez de apenas destruir sucata. |
| **Strange Horticulture**[29] | Inspeção tátil (lupa, discos, rótulos), dedução sem marcadores e clientes recorrentes. | Identificação sensorial de fragmentos de relíquia (parafusos, som, solda) e retorno pós-venda de clientes. |

### Megaprojetos em Árvore e Garantia Matemática de Solvabilidade

Encomendas unitárias esgotam-se em minutos. Os **Megaprojetos em Árvore** estruturam metas de 3 a 6 dias de jogo (ou 4 a 8 sessões curtas), exigindo a entrega gradual de **3 a 5 subsistemas interdependentes** acoplados a uma estrutura-mãe. Cada subsistema impõe **restrições cruzadas antagônicas** que quebram as correlações naturais da sucata bruta — como exigir Energia ≥ 75 com Temperatura ≤ 20 (quando reatores e bobinas comuns produzem calor intenso junto com energia) ou Vivo ≥ 65 com Radiação ≤ 8 e Brilho ≥ 40. Como nenhuma peça bruta satisfaz extremos opostos simultaneamente, o jogador precisa orquestrar **fusões intencionais de erro** em cascata (profundidade recursiva D1 a D3): primeiro fundir um reator quente com um condensador criogênico para disparar um *Choque Termo-Criogênico* (que suprime Temperatura preservando Energia), para depois integrá-lo a blindagens ou filtros.

O principal risco matemático em contratos procedurais multivariados é o **colapso de solvabilidade**. Na literatura de geração procedural, satisfação de restrições (CSP) e construção reversa (*working backwards*) permitem assegurar existência de solução[39], ao passo que o sorteio direto de limites numéricos sem acoplamento ao grafo de reações falha em larga escala. Uma modelagem paramétrica executada sobre 14 arquétipos de sucata e 5 regras de fusão anômala comparou 500 subsistemas gerados aleatoriamente (3 restrições cruzadas por contrato) contra 500 árvores completas de 4 subsistemas produzidas por uma arquitetura orientada a testemunha (*Witness-First*)[1].

![Geração Witness-First elimina 99,5% das falhas de solvabilidade em megaprojetos](../figuras/doc3-witness-first-solvabilidade.png)

**Figura: Geração Witness-First elimina 99,5% das falhas de solvabilidade em megaprojetos.** *(transcrição da imagem)*

Simulação com n = 500 contratos/árvores por método, sobre 14 arquétipos de sucata e 5 fusões anômalas recursivas.

| Método | Insolúvel | Trivial (sucata bruta) | Solucionável com engenharia |
|---|---|---|---|
| Gerador aleatório ingênuo | 87,0% (435) | 2,4% (12) | 10,6% (53) |
| Witness-First + validador | 0,4% (2) | 0% (0) | 99,6% (498) |

| Qualidade do Witness-First (árvores de 4 subsistemas) | Resultado |
|---|---|
| Árvores 100% solucionáveis (4/4 subsistemas) | 99,6% (498/500) |
| Alta diversidade (≥ 3 subsistemas com ≥ 2 soluções) | 98,2% (491/500) |
| Exige ≥ 2 fusões recursivas de erro | 81,4% (407/500) |
| Soluções válidas por subsistema (média) | 5,2 |

*(fim da figura)*

Os resultados da simulação evidenciam por que o gerador *Witness-First* depende de **três salvaguardas acopladas**[1]. Primeiro, o motor expande em memória o *pool* de sucata do setor atual até profundidade recursiva D1 e D2, seleciona uma anomalia sintetizada como **testemunha** (*witness*) e identifica o par antagônico de maior contraste presente nesse vetor real. Segundo, aplica **folga calibrada (*slack*)** — reduzindo em 10 pontos o piso exigido e elevando em 8 pontos o teto restrito — para impedir quebra-cabeças de solução única; essa abertura garantiu média de 5,2 rotas distintas por subsistema, preservando a liberdade do encaixe manual. Terceiro, o **Validador de Não-Trivialidade** descarta qualquer restrição cumprida por uma única peça bruta, fazendo com que 81,4% das árvores exijam ao menos duas fusões recursivas intencionais (e os 0,4% residuais em que a semente sorteada restringe demais o catálogo disparam um *reroll* determinístico imediato, elevando a solvabilidade entregue ao jogador para 100%). Para superar o problema das "10.000 tigelas de aveia" da geração procedural[39], cada árvore é vinculada a um arquétipo narrativo-funcional (como farol criogênico, sonda furtiva ou arca de quarentena) que dá unidade temática aos subsistemas[1].

### Crises de Setor: Macroeconomia Ambiental e Ramificação Tripla

Para criar a sensação de um espaço vivo sem eventos injetados por servidor, as **Crises de Setor** operam como temporadas procedurais locais de **7 a 15 dias de jogo** (medidos em turnos de oficina, nunca em dias reais punitivos). Inspiradas no ritmo dos narradores de *RimWorld*[24] e nos eventos sazonais de *Against the Storm*[41], cada crise é escolhida por uma máquina de estados condicionada ao setor atual e ao histórico recente — vedando a repetição seguida do mesmo eixo de atributos.

Enquanto uma crise vigora, três vetores se alteram em conjunto: o *pool* de sucata (peças ligadas ao fenômeno dobram de peso e chegam com defeitos específicos), as faixas de preço (variações de -40% a +140% por perfil de atributo) e o risco na bancada (como acúmulo térmico acelerado em Tempestades Solares ou proliferação de esporos em Pragas). A profundidade emerge de uma **ramificação tripla de agência**, rastreada por dois acumuladores refletidos diegeticamente no boletim de rádio (*Índice de Estabilização* e *Índice de Especulação*):

1. **Estabilizar a Crise:** o jogador entrega subsistemas de contenção a órgãos civis ou científicos por margem moderada. Atingida a meta antes do prazo final, a crise encerra precocemente, concede Reputação/Licença permanente no setor, desbloqueia descontos em lotes limpos e reduz o custo operacional da bancada no ciclo subsequente.
2. **Lucrar com a Crise (*Profiteering*):** o jogador explora a escassez vendendo gambiarras superaquecidas, equipamentos de mercado negro ou amplificadores do caos para atravessadores oportunistas. O ganho imediato sobe de 1,6× a 2,4×, mas a crise estende-se até o limite de 15 dias, agrava os perigos de bancada e desencadeia uma ressaca (*Aftermath*) com fiscalização mais rigorosa, clientes voláteis e destroços altamente anômalos — um prato cheio para farmar fusões raras.
3. **Ignorar a Crise:** o jogador cumpre encomendas comuns sem intervir. Não há derrota nem multa destrutiva; a crise dissipa-se naturalmente ao fim da janela e deixa um pós-crise orgânico (escassez breve de uma família de peças compensada por excesso barato de destroços do evento), respeitando a soberania de ritmo característica de simuladores saudáveis[43].

### Relíquias Fragmentadas: Arqueologia Diegética e Recuperação Sem Softlock

As **Relíquias Fragmentadas** criam investigações de múltiplas semanas sem marcadores artificiais de missão. Cada artefato lendário — dotado de biografia gerada no espírito de racionalização histórica de *Caves of Qud*[27] — é partido em **4 a 6 fragmentos** camuflados dentro de sucata ordinária. Não existe borda dourada nem rótulo de missão no inventário; reconhecer um fragmento depende exclusivamente de **inspeção sensorial na bancada**, ecoando a leitura tátil de *Strange Horticulture*, *Papers, Please* e *Hardspace: Shipbreaker*[29]: um parafuso heptagonal invertido que exige ajuste fino da chave, uma frequência pura no osciloscópio, uma micro-solda prateada em ziguezague visível sob a lupa ou uma assinatura térmica que contradiz a carcaça externa.

Como o disfarce é autêntico, jogadores inevitavelmente venderão, descartarão ou fundirão fragmentos por engano. Perder para sempre um item único gera abandono imediato — motivo pelo qual *Stardew Valley* adicionou o *Lost Items Shop* na versão 1.6.9 (um corvo na Floresta Secreta que revende itens únicos perdidos no dia seguinte por valor fixo de 10.000g, em separado da caixa de Achados e Perdidos para itens de missão)[47]. Adaptando essa salvaguarda ao universo orbital sem quebrar a imersão, cada fragmento perdido aciona um **Protocolo de Recuperação em Três Camadas**:

1. **Recompra Imediata no Balcão:** enquanto o comprador permanecer na fila da sessão atual, a venda pode ser desfeita pelo mesmo valor (0% de multa)[50].
2. **Rastreador de Linhagem do Corvo Orbital:** se o fragmento foi vendido em sessão anterior, sua assinatura permanece viva no registro de linhagem. Entre 2 e 4 turnos depois (evitando anular o valor da atenção na inspeção), uma nota cifrada no boletim de sucata avisa que o atravessador "O Corvo da Doca" recuperou uma carcaça com "parafuso irregular", oferecendo recompra por 1,35× o preço original de venda ou permuta por uma criação equivalente.
3. **Resgate de Fusão Acidental e Re-Injeção com Pity:** se o fragmento foi fundido numa peça anômala, ele nunca é destruído; sobrevive como *traço recessivo de linhagem* recuperável por desmontagem fina ou fusão reversa. Se descartado no vácuo, retorna automaticamente ao *pool* futuro do mesmo setor com contador de garantia (*pity*) de 100% até o 12.º lote.

![Ciclo entre bancada, megaprojetos, crises e relíquias](../figuras/doc3-ciclo-das-metas.png)

**Figura: Ciclo entre bancada, megaprojetos, crises e relíquias.** *(transcrição da imagem)*

Fluxograma. No centro, **Bancada & Fusão Recursiva**, que alimenta três sistemas:

- **Megaprojetos em Árvore**: 3 a 5 subsistemas → restrições antagônicas → validador Witness-First.
- **Crises de Setor**: 7 a 15 dias → três saídas: Estabilizar, Lucrar ou Ignorar.
- **Relíquias Fragmentadas**: 4 a 6 fragmentos → pistas sensoriais.

Ligações de retorno:

- **Entrada de Sucata Bruta**: dos megaprojetos de volta à bancada.
- **Recuperação: Corvo Orbital** (tracejada): das relíquias de volta à bancada.
- **Linhagem, Reputação e Novo Pool de Sucata**: liga os três sistemas entre si, nos dois sentidos.

*(fim da figura)*
