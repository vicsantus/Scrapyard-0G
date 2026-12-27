<!-- Dossiê 1: Dossiê Técnico de Arquitetura Sistêmica e Economia Procedural para Simulador de Ferro-Velho Espacial -->
<!-- Texto integral e congelado. Não editar: o que vale está em docs/regras/. [n] é citação, ver referencias.md. -->

## 2. Fusão de Erros e Composição Recursiva Sem Explodir o Sistema

### 2.1 Fusão Destrutiva Produtiva: Gatilhos Determinísticos e Geração de Anomalias

Em jogos de montagem convencionais, o erro destrói materiais ou produz "sucata queimada" genérica, incentivando o jogador a repetir apenas receitas conservadoras. A regra de **fusão destrutiva produtiva ("falhas não destroem as peças: viram outra coisa")** inverte essa dinâmica ao transformar acidentes na bancada em uma **forja determinística de peças anômalas** que não podem ser obtidas apenas desmontando destroços comuns.

A fusão é disparada exclusivamente quando o acumulador de instabilidade atinge ≥ 100 durante o teste de ativação (ou quando duas peças excedem um par crítico de ruptura direta), agrupada em quatro famílias claras de falha: **sobrecarga termoelétrica ou curto-circuito** (Calor extremo com Energia alta, ou Energia alta conduzida sobre Umidade alta), **choque físico ou ressonância** (Calor extremo encostado em Frio extremo sem isolante, ou Barulho e Vibração máximos sem amortecimento), **mutação bioquímica ou contaminação** (Vivo exposto a Radiação crítica, drenado por Energia negativa com Fedor alto, ou combustão de Fumaça densa) e **colapso de campo espacial** (oposição extrema de Gravidade positiva/negativa, pulso EMP de Radiação + Magnetismo + Energia, ou fusão fotônica de lente).

Quando a falha dispara em uma montagem maior (ex.: 6 peças), o motor identifica o **subgrafo crítico** — apenas os nós com *overflow* positivo ou ligados diretamente à aresta rompida — e funde somente esse núcleo em uma única PecaFundida; as demais peças desconectam-se preservadas, recebendo apenas eventuais marcas de chamuscado ou parafuso solto. Se o colapso propagar-se por todo o conjunto, a bancada inteira funde-se em bloco único.

Para evitar lixo aleatório e permitir que jogadores dominem a "alquimia de acidentes", a síntese da PecaFundida é **100% determinística** e preserva a invariante do jogo de **2 a 3 propriedades fortes**. Primeiro, o arquétipo da falha impõe o **Atributo 1 (Assinatura da Anomalia)** — por exemplo, uma Mutação Isotópica (R19) sempre consolida Vivo elevado com Radiação elevada, enquanto um Colapso de Singularidade (R20) fixa Gravidade extrema. Segundo, o motor herda como **Atributo 2** a propriedade de maior magnitude absoluta dentre as peças absorvidas (distinta do Atributo 1), comprimida pelo teto suave com +10% de cristalização. Terceiro, o conflito gera um **Atributo 3 transmutado** (como o Brilho cristalino nascido de um choque térmico R18 ou a Fumaça vitrificada em Brilho na fusão termo-arco R16) acompanhado de uma **Tag Anômala permanente** (ANOM_QUIMERA, ANOM_VITRIF, ANOM_SINGUL, etc.) que altera paleta/shader em pixel art, prioridade de nomeação e avaliação de colecionadores. Por fim, a PecaFundida recebe uma pegada física compactada na grade (ex.: duas peças 2×2 comprimem-se em um bloco 2×2 ou 2×3 com 2 a 4 sockets preservados), funcionando como matéria-prima densa para projetos futuros.

### 2.2 Composição Recursiva Controlada: Baking, Teto Suave e Linhagem Comprimida

Permitir que qualquer criação montada torne-se peça de outra indefinidamente abre três vetores clássicos de colapso: explosão de CPU ao simular grafos aninhados, inflação exponencial de atributos e dinheiro infinito, e crescimento exponencial dos dados de histórico (*save bloat*). Para contextualizar o risco real em produção, *Noita* precisou limitar internamente recursões de feitiços (*Divide By*) a 300 iterações (segundo a comunidade técnica)[19], enquanto ecossistemas de inventário como pacotes de mods de *Minecraft* bloqueiam explicitamente o aninhamento de *Shulker Boxes* e mochilas[53].

Para oferecer **recursividade ilimitada na percepção do jogador** com custo constante em tempo e memória, consolidar uma invenção como subpeça executa uma **Compilação de Subpeça (*Recursive Baking*)** regida por quatro salvaguardas matemáticas:

1. **Achatamento Computacional em O(1):** Ao virar subpeça, a montagem deixa de simular seu grafo interno em tempo real. O estado estabilizado é congelado em uma Peca padrão mantendo apenas os **2 a 3 atributos de maior magnitude** (zerando ruídos na banda morta \< 15), uma forma compactada limitada ao máximo de 3×3 células na bancada e até 4 sockets externos herdados do perímetro. Uma subpeça de profundidade 10 tem exatamente o mesmo custo de CPU que uma sucata de profundidade 0.
2. **Compressão de Atributos por Teto Suave Hiperbólico (*Piecewise Soft-Cap*):** Somar atributos entre gerações quebraria a escala; usar média simples destruiria o incentivo de combinar peças. O algoritmo validado numericamente[11] ordena os componentes de mesmo sinal por magnitude decrescente aplicando pesos geométricos 0,55^k (100% do dominante, 55% do segundo, 30,25% do terceiro), desconta 70% de componentes opostos e passa o resultado efetivo E_bruto por uma faixa linear até 70 seguida de saturação assintótica via tangente hiperbólica até 100:

   $$
   E_{bruto}=\sum_{k=0}^{m-1}|v_{(k)}|\cdot(0{,}55)^k-0{,}70\sum_{j\in opostos}|v_j|
   $$

   $$
   V_{baked}(E_{bruto})=\begin{cases}E_{bruto} & \text{se } E_{bruto}\le 70\\ 70+30\cdot\tanh\left(\dfrac{E_{bruto}-70}{45}\right) & \text{se } E_{bruto}>70\end{cases}
   $$

    No teste de estresse combinando **3 peças idênticas de intensidade 80** a cada camada recursiva[11], o atributo sobe de 80,00 (Prof. 0) para 98,20 (Prof. 1) e 99,59 (Prof. 2), estabilizando-se assintoticamente em **99,63** da Profundidade 3 até a Profundidade 8 — recompensando até duas camadas de engenharia sem jamais romper o limite de 100.

3. **Compressão Econômica do Valor-Base (Bloqueio a Juros Compostos):** Para eliminar loops de dinheiro infinito por reempacotamento recursivo, o sistema separa estritamente **Preço de Venda** de **Valor-Base de Subpeça**. Ao compilar uma criação como subpeça, seu novo valor_base equivale a **85% da soma dos valores-base brutos dos ingredientes** (V_base_baked = 0,85 × Σ V_base_i), descartando todos os multiplicadores de função, reação ou cliente da etapa anterior[11]. Empilhar 2 subpeças por geração faz a razão entre valor-base compilado e custo dos insumos brutos cair monotonicamente de 0,850 (Prof. 1) para 0,377 (Prof. 6)[11]. Assim, a recursividade só produz lucro líquido quando habilita **novas sinergias ou compressão espacial** na criação final.
4. **Memória de Origem em Tamanho Fixo O(1) (LinhagemComprimida):** Em vez de armazenar uma árvore genealógica completa que cresceria em O(2^d), cada peça carrega um registro compacto com um mapa proporcional de **no máximo 4 origens dominantes** (somando 100%, descartando frações abaixo de 5% — análogo à representação proporcional de líquidos em *Caves of Qud*[31]), contadores inteiros leves (profundidade_recursiva, total_pecas_ancestrais e qtd_fusoes_anomalas, com bônus econômico travado em prof ≤ 3), até **3 tags permanentes de marco histórico** (ex.: ORIG_COLONIA, ANOM_QUIMERA, REC_MK2) e uma assinatura determinística hash_linhagem de 64 bits.

![Teto hiperbólico contém atributos em 99,63 e compressão de 0,85^d bloqueia inflação](../figuras/doc1-teto-suave-e-compressao.png)

**Figura: Teto hiperbólico contém atributos em 99,63 e compressão de 0,85^d bloqueia inflação.** *(transcrição da imagem)*

**Painel 1 — Saturação assintótica de atributo** (empilhamento de 3 peças por camada; peça-base = 80,00; teto rígido = 100).

| Profundidade recursiva (d) | 0 (base) | 1 | 2 | 3 a 8 |
|---|---|---|---|---|
| Atributo compilado | 80,00 | 98,20 | 99,59 | 99,63 (platô assintótico) |

**Painel 2 — Compressão econômica do valor-base** (fator 0,85^d por camada; 2 unidades por camada; 1,00 = sem perda).

| Profundidade | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Razão compilado / bruto | 0,850 | 0,723 | 0,614 | 0,522 | 0,444 | 0,377 |

Profundidades 4 a 6 são marcadas como "compressão severa". Leitura da figura: ao compilar uma criação em subpeça a 85% do valor-base dos insumos, a recursividade só gera lucro por sinergias funcionais inéditas.

Fonte indicada na figura: teste de estresse recursivo (Cenário C — motor de compilação de atributos e compressão econômica).

*(fim da figura)*
