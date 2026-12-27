<!-- Dossiê 1: Dossiê Técnico de Arquitetura Sistêmica e Economia Procedural para Simulador de Ferro-Velho Espacial -->
<!-- Texto integral e congelado. Não editar: o que vale está em docs/regras/. [n] é citação, ver referencias.md. -->

## 1. Motores de Propagação Espacial e Reações Emergentes

### 1.1 Lições Arquiteturais de Jogos Sistêmicos de Referência

Sistemas emergentes legíveis raramente replicam equações acadêmicas rigorosas; conforme expôs Takuhiro Dohta (diretor técnico de *Breath of the Wild*) na GDC 2017, eles constroem uma **"física de jogo" (*clever lies*)** cujas regras são reduzidas, consistentes e previsíveis o suficiente para que o jogador formule hipóteses e experimente combinações inéditas[3]. A comparação de oito referências sistêmicas define quais alicerces adotar na bancada e quais armadilhas computacionais ou econômicas evitar desde o protótipo.

| **Jogo de Referência** | **Arquitetura Central de Interação** | **Mecanismo-Chave Aproveitável** | **Armadilha / Limite Documentado** |
|---|---|---|---|
| **Zelda: BotW / TotK** | Separação entre *Physics Engine* (movimento, Havok) e *Chemistry Engine* (mudança de estado via 5 elementos e 3 regras), evoluída em *TotK* para mundo totalmente guiado por física com *constraints*[1]. | Regra de mediação limpa (elementos alteram materiais e outros elementos; materiais não alteram materiais diretamente) e abolição de objetos cinemáticos de "massa infinita" para estabilizar acoplamentos livres[2]. | Nos protótipos iniciais do *Ultrahand*, misturar peças cinemáticas com física livre gerava colisões explosivas e ejeções; já o escopo restrito de 3 regras em *BotW* foi necessário para preservar previsibilidade[1]. |
| **Noita** | Autômato celular pixel a pixel (*Falling Everything Engine*), atualização *single-buffered* de baixo para cima e reações declarativas em XML (data/reactions.xml)[15]. | Reações orientadas a dados (Condição + Ação sobre Tags/Componentes) e otimização espacial via *chunks* e retângulos sujos (*dirty rectangles*)[16]. | Simulação contínua por pixel exige engenharia pesada de paralelismo; relatos da comunidade técnica indicam que feitiços recursivos (*Divide By*) requerem teto interno rígido (300 iterações) contra travamentos[17]. |
| **Oxygen Not Included** | Grade celular termodinâmica documentada na wiki/comunidade separando condutividade térmica (TC) e capacidade calorífica específica (SHC), usando média geométrica ou mínimo de TC em trocas[20]. | **Buffer de histerese de ±3 °C** nas transições de fase (com pequeno recuo térmico pós-transição, segundo a comunidade técnica) para impedir alternância incessante entre estados[23]. | Sem calor latente real e com apenas 20% da massa considerada na troca térmica de construções (segundo guias da comunidade), mudanças de fase repetidas abrem brechas para deleção de calor[24]. |
| **Factorio** | Evolução oficial (FFF-274 a FFF-430) de fluidos por equação de onda em dois passos (com *clamping* de 1/4 por tick) para segmentos unificados com extensões limitadas; *heat pipes* com queda de 1 + P/15 °C por ladrilho[4]. | Limite de vazão por tick (*clamping*) contra valores negativos, paralelização por componentes conexos independentes e atenuação térmica explícita por distância e carga[4]. | Simulação hiper-granular em dutos extensos gerava vazões contraintuitivas e alto custo de atualização (UPS), levando os desenvolvedores a abstrair redes inteiras em segmentos com bombas divisoras[27]. |
| **Caves of Qud** | Arquitetura orientada a dados em estilo ECS (propriedades compostas em vez de herança OOP rígida), termodinâmica por entidade e mistura proporcional de líquidos[7]. | Composição livre de componentes declarativos que interagem por eventos e armazenamento compacto de misturas via volume total + proporções relativas[7]. | Relatos de jogadores apontam quedas de desempenho e travamentos quando múltiplos raios térmicos simultâneos disparam cascatas termodinâmicas descontroladas no mapa[31]. |
| **RimWorld** | Equalização térmica agregada por sala (não por ladrilho) através de paredes, portas e dutos; pontuação de cômodos ponderada pelo pior fator, conforme a wiki e calculadoras comunitárias[33]. | Abstração por compartimento/nó reduz o custo computacional em ordens de grandeza mantendo intuição térmica clara para o jogador[34]. | Segundo análises da comunidade, portas tratadas como salas de 1 ladrilho criam anomalias de deleção de calor quando resfriadores descarregam diretamente sobre elas[36]. |
| **Opus Magnum** | Grade hexagonal de engenharia física com braços, pistões e trilhos; avaliação multi-objetivo (Custo, Ciclos e Área ou Instruções)[38]. | Otimização por **Fronteira de Pareto**: métricas concorrentes forçam soluções elegantes de engenharia em vez de um único eixo dominante[41]. | Espaço infinito sem pressões competitivas simultâneas tende a reduzir o desafio inicial se o jogador não perseguir eficiência composta[38]. |
| **Potion Craft** | Mapa espacial contínuo 2D onde posição e rota definem efeitos (Tiers I–III) e efeitos incompatíveis reduzem diretamente o nível efetivo uns dos outros, conforme a wiki do jogo[44]. | Posição e ordem de execução mudam qualitativamente o produto final; penalização direta por efeitos contraditórios impede acúmulo cego de bônus[44]. | Discussões de jogadores apontam que certas incompatibilidades entre proteções e efeitos elementais parecem opacas quando falta feedback visual de conflito[46]. |

Duas diretrizes estruturais emergem dessa síntese. Primeiro, seguindo *Caves of Qud* e *Noita*, todas as peças e reações devem ser **orientadas a dados** (vetores numéricos e regras declarativas de condição-ação), abolindo hierarquias rígidas de subclasses[7]. Segundo, seguindo *Breath of the Wild*, *Factorio* e *Oxygen Not Included*, a bancada deve separar **fluxo conduzido** (o que viaja por soldas e encaixes físicos) de **irradiação espacial** (o que vaza pelo ar ao redor da peça), aplicando amortecimento numérico e histerese explícita para preservar determinismo e clareza em pixel art[3].

### 1.2 Arquitetura Espacial: Grade 2D vs. Grafo de Sockets vs. Modelo Híbrido

A estrutura topológica determina o quanto girar, reposicionar e soldar peças altera a engenhoca resultante e quanto o simulador custa por frame. Em uma bancada 2D em pixel art com peças irregulares (poliminós com pontos de solda orientados), nem a grade isolada nem o grafo isolado sustentam sozinhos toda a fantasia mecânica.

| **Critério de Engenharia** | **Grade 2D Pura (Vizinhança Ortogonal / Radial)** | **Grafo de Sockets Puro (Pontos de Conexão)** | **Arquitetura Híbrida Recomendada (Grade 2D + Grafo de Sockets)** |
|---|---|---|---|
| **Sensibilidade à Posição e Rotação** | Alta: girar uma peça altera quais células se tocam e a distância euclidiana entre fontes. | Baixa para campos ambientais: enxerga apenas saltos no grafo, ignorando proximidade física sem fio. | **Máxima:** rotação altera simultaneamente o alinhamento de sockets e a proximidade de campos irradiados. |
| **Papel do Acabamento Manual (Soldas/Parafusos)** | Fraco: difícil atribuir "solda torta" ou "gambiarra" a bordas genéricas de células. | **Excelente:** cada aresta (Conexao) armazena tipo de junção, impedância, vazamento e resistência. | **Excelente:** arestas governam condução direta e defeitos manuais; grade governa vazamento ambiental. |
| **Decaimento por Distância** | Natural via distância euclidiana ou de Manhattan: 1 / (1 + λ·d²). | Por saltos topológicos (*hops*), exigindo busca de caminho mínimo em grafos densos. | **Duplo canal físico:** atenuação por aresta (condução) + atenuação euclidiana na grade (campo/aura). |
| **Desempenho em Bancada (2 a 30 peças)** | Custo proporcional à área O(W × H) mesmo em áreas vazias da bancada. | Ultraleve: O(V + E) para V ≤ 30 nós (microssegundos por tick). | **Levíssimo:** O(V + E) para condução + matriz de distâncias V × V pré-computada ao soltar a peça. |
| **Legibilidade em Pixel Art** | Ideal para auras visuais (fumaça, brilho, calor radiante, radiação). | Ideal para faíscas, arcos elétricos e vibração transmitida por soldas. | **Sinergia visual completa:** cabos conduzem energia enquanto auras aquecem vizinhos sem toque direto. |

![Arquitetura híbrida: condução por socket e campo na grade 2D](../figuras/doc1-arquitetura-hibrida.png)

**Figura: Arquitetura híbrida: condução por socket e campo na grade 2D.** *(transcrição da imagem)*

Diagrama sobre uma grade 2D com três peças e dois canais de interação.

- **Núcleo Térmico** (esquerda): emite **Campo Radial (Decaimento por Distância)**, desenhado como anéis concêntricos na grade.
- **Núcleo Térmico → Bobina Criogênica**: **Condução por Socket (Solda Limpa)**, seta azul contínua entre pontos de socket.
- **Núcleo Térmico → Válvula Orbital**: **Solda Torta (Impedância e Vazamento)**, linha tracejada vermelha com faíscas.
- Legenda: Aresta de Condução (linha azul), Campo na Grade 2D (anéis), Ponto de Socket (círculo).

*(fim da figura)*

Na **Arquitetura Híbrida**, os 12 atributos distribuem-se de forma coerente por dois canais simultâneos. O **Canal Conduzido (Grafo de Sockets)** transporta Energia, Temperatura por contato direto, Vibração e Umidade (quando há vedação de duto). A condutividade entre dois nós conectados depende da condutividade da aresta (análoga à lógica de troca de *Oxygen Not Included* e *Factorio*[5]), modulada pela **eficiência do acabamento manual**: uma solda limpa transfere 100% do fluxo (eficiencia = 1,00), enquanto uma solda torta reduz a transferência útil para 0,75 e converte a perda em calor ou ruído elétrico local; um parafuso espanado cai para 0,80 e amplifica Vibração e Barulho; já uma gambiarra temporária entrega 0,65 com vazamento contínuo de instabilidade.

Paralelamente, o **Canal Irradiado (Grade 2D)** transporta Radiação, Brilho, Magnetismo, Fumaça, Barulho, Fedor, Gravidade, Vivo (esporos/biofilme) e a parcela radiante de Temperatura. Sempre que o jogador move ou gira uma peça na bancada, o motor atualiza a matriz de distâncias euclidianas d_ij (em células da grade) e aplica uma lei de decaimento inverso quadrático suavizado até um raio de corte R_max de 4 a 6 células:

$$
w_{campo}(d_{ij})=\begin{cases}\dfrac{1}{1+\lambda_a\cdot d_{ij}^2} & \text{se } d_{ij}\le R_{max}\\ 0 & \text{se } d_{ij}>R_{max}\end{cases}
$$

O coeficiente de atenuação λ_a diferencia o alcance físico de cada atributo: Fedor e Fumaça dissipam-se depressa (λ ≈ 0,65, exigindo vizinhança imediata), Magnetismo e Temperatura radiante têm alcance intermediário (λ ≈ 0,40), enquanto Radiação, Gravidade, Brilho e Barulho atravessam quase toda a bancada (λ ≈ 0,20). Peças marcadas com tags de material como BLINDADO ou ISOLANTE interceptam um *raycast* simples de grade (Bresenham 2D) e aplicam fator de oclusão (ex.: ×0,25) às células atrás delas — transformando o **posicionamento geométrico** (interpor uma chapa blindada entre um núcleo isotópico e uma cápsula biológica) em decisão tática imediata.

A **ordem e a rotação do encaixe** mudam o resultado por três mecanismos concretos: sockets direcionais (*Entrada*, *Saída*, *Bidirecional*) orientam o sentido do fluxo — ecoando a polaridade frio/quente dos resfriadores de *RimWorld*[47]; topologias em série acumulam atenuação por salto enquanto ramificações em paralelo distribuem carga (como nas linhas de *heat pipes* em *Factorio*[5]); e posicionar uma peça mediadora entre dois polos opostos permite disparar uma reação útil controlada (como um condensador entre Calor e Umidade) em vez de um curto-circuito destrutivo.

### 1.3 Resolução de Retroalimentação em Múltiplos Ticks sem Loops Infinitos

Em qualquer motor químico-físico com acoplamento bidirecional — por exemplo, Calor acima de +50 gera Energia termoelétrica, enquanto Energia acima de +50 aquece a peça por efeito Joule — uma avaliação recursiva ou *in-place* trava em loops infinitos ou oscila perpetuamente[11]. O solver recomendado combina quatro mecanismos sequenciais da simulação numérica iterativa:

1. **Relaxação de Jacobi Amortecida em Duplo Buffer:** Enquanto o método de Gauss-Seidel atualiza nós sequencialmente e herda dependência indesejada da ordem do array em memória, o método de **Jacobi** lê exclusivamente o estado do tick anterior X(t) para computar o vetor-alvo F(X(t)), combinando-os por sub-relaxação com fator α entre 0,35 e 0,55[11]:

   $$
   X^{(t+1)}=(1-\alpha)\cdot X^{(t)}+\alpha\cdot F\left(X^{(t)}\right)
   $$

   O amortecimento elimina oscilações numéricas artificiais, garante **determinismo absoluto** independente da ordem de inserção das peças e permite exibir visualmente na bancada (ex.: 4 ticks por segundo ao acionar a chave) a evolução orgânica da máquina.

2. **Critério de Convergência (ε) e Teto Rígido de Ticks (T_max):** O loop executa no máximo T_max = 20 ticks (3 a 5 segundos de teste visual na bancada, ou menos de 0,2 ms em pré-cálculo instantâneo). Quando a maior variação absoluta de qualquer atributo entre ticks consecutivos cai abaixo de ε = 0,25, o sistema declara **Equilíbrio Estável** e encerra a iteração[11].
3. **Acumulador de Instabilidade Pré-Clamping em Retroalimentação Positiva:** Para impedir que loops de retroalimentação positiva saturem silenciosamente em +100 e simulem estabilidade falsa, o motor mede o transbordamento (*overflow*) **antes** do *clamping* de exibição[11]. Sempre que um nó excede a zona crítica (módulo acima de 85 em Temperatura, Energia, Gravidade, Radiação ou Vibração), o excedente soma-se ao escalar instabilidade_acumulada (0 a 100+). Ao atingir ≥ 100,0, o solver interrompe o loop imediatamente e aciona a **Fusão de Erro** correspondente ao par dominante de sobrecarga[11].
4. **Detecção de Ciclo Limite (Regime Pulsante):** Se uma montagem não convergir abaixo de ε nem atingir instabilidade 100 até o tick 20, o solver verifica a variância dos últimos 4 ticks. Oscilações moderadas classificam a criação como **Estado Pulsante / Ressonante** (útil em armas de pulso, sirenes e arte cinética, adicionando +15 de instabilidade); oscilações extremas acima do limite estrutural disparam fusão por ressonância destrutiva.

A simulação numérica de validação desse solver (com α = 0,50) ilustra exatamente os dois regimes opostos: um Reator ligado a uma Bobina Criogênica (retroalimentação negativa) converge no **Tick 8** (Δ_max = 0,241 \< 0,25), enquanto um par de núcleos com acoplamento positivo Calor ↔ Energia e impedância de solda torta ultrapassa o limiar crítico no Tick 3 e dispara fusão produtiva no **Tick 7** (Instabilidade = 165,05 ≥ 100)[11].

![Relaxação de Jacobi amortecida estabiliza no tick 8 e dispara fusão no tick 7](../figuras/doc1-jacobi-convergencia-e-fusao.png)

**Figura: Relaxação de Jacobi amortecida estabiliza no tick 8 e dispara fusão no tick 7.** *(transcrição da imagem)*

Passo amortecido α = 0,50. T0/E0 = Temperatura/Energia do nó 0; T1/E1 = do nó 1. Valores com ≈ foram lidos a olho no gráfico; os demais estão impressos.

**Cenário A — Retroalimentação negativa (Reator + Bobina Criogênica, solda limpa).** Converge no tick 8 com Δ = 0,241 (< 0,25).

| Tick | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|
| T0 | ≈75 | ≈63 | ≈58 | ≈57 | ≈56 | ≈56 | ≈56 | ≈56 | 55,84 |
| E0 | ≈60 | ≈57 | ≈56 | ≈57 | ≈57 | ≈58 | ≈58 | ≈59 | 58,93 |
| E1 | ≈−30 | ≈−16 | ≈−11 | ≈−8 | ≈−6 | ≈−5 | ≈−4 | ≈−4 | −3,80 |
| T1 | ≈−60 | ≈−58 | ≈−56 | ≈−56 | ≈−55 | ≈−55 | ≈−55 | ≈−55 | −54,68 |

**Cenário B — Retroalimentação positiva (Calor ↔ Energia + solda torta).** Valor bruto antes do clamp; zona de overflow acima de 85; fusão no tick 7.

| Tick | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| T0 | ≈65 | ≈72 | ≈79 | ≈87 | ≈96 | ≈106 | ≈119 | 134,42 |
| E1 | ≈65 | ≈66 | ≈68 | ≈72 | ≈78 | ≈85 | ≈96 | 108,66 |
| E0 | ≈50 | ≈51 | ≈53 | ≈57 | ≈63 | ≈70 | ≈81 | 93,66 |
| T1 | ≈30 | ≈36 | ≈42 | ≈49 | ≈56 | ≈66 | ≈77 | 91,02 |
| Instabilidade acumulada | 0 | ≈2 | ≈2 | ≈3 | ≈18 | ≈48 | 95,86 | 165,05 |

Limiar de fusão = 100. A instabilidade é a soma ponderada do excesso acima de 85. No tick 7 o loop é interrompido e as peças se fundem em um *Núcleo Termo-Arco Vitrificado*.

Fonte indicada na figura: simulação numérica do motor de propagação (solver de Jacobi amortecido, α = 0,50).

*(fim da figura)*

### 1.4 Limiares Numéricos com Mudança Qualitativa de Categoria

Tratar atributos de 0 a 100 (ou -100 a +100) como escalares puramente lineares empobrece a emergência: nesse modelo ingênuo, Radiação 90 seria apenas "nove vezes mais" do que Radiação 10. Para gerar descobertas qualitativas na bancada e na economia, cada atributo opera por **quatro regimes discretos separados por limiares** (*thresholds*) que modificam simultaneamente a regra física, o feedback visual e a reação dos compradores.

Valores residuais entre 0 e 14 (ou -14 a +14 nos bipolares) pertencem à **Banda Morta (*Dead Zone*)**, filtrando ruído fraco para que traços irrelevantes não disparem reações nem poluam a leitura da peça. Entre 15 e 39 (±15 a ±39), entra-se na **Faixa Baixa**, caracterizada por efeitos passivos, auxiliares ou estéticos — por exemplo, Radiação 15–39 gera brilho decorativo fosforescente sem assustar clientes comuns, enquanto Barulho 15–39 produz um zumbido rítmico inofensivo. Entre 40 e 74 (±40 a ±74), vigora a **Faixa Média**, que define o regime operacional industrial ótimo: Radiação 40–74 funciona como bateria isotópica RTG de longa duração e Temperatura -40 a -74 sustenta refrigeração e supercondutividade. Por fim, entre 75 e 100 (±75 a ±100), o atributo cruza para a **Faixa Alta**, entrando em regime extremo, perigoso ou anômalo: Radiação 75–100 vira risco biológico severo que derruba o interesse de fazendeiros e engenheiros civis, mas ativa um forte prêmio de nicho junto a Piratas Espaciais e Bio-Contrabandistas[11].

Para impedir oscilações rápidas (*chattering*) quando uma propriedade varia entre 74,8 e 75,2 durante os ticks de simulação, adota-se o padrão de **histerese de ±3 pontos** documentado pela comunidade de *Oxygen Not Included* nas mudanças de fase[23]. Um atributo sobe da Faixa Média para a Faixa Alta ao atingir ≥ 75, mas só retorna à Faixa Média se cair para ≤ 72 (e analogamente entra na Faixa Média em ≥ 40 e só desce em ≤ 37). Essa banda de amortecimento mantém tanto as partículas em pixel art quanto o conjunto de reações ativas livres de cintilação artificial.
