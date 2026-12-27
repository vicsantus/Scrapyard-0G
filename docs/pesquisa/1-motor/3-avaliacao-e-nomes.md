<!-- Dossiê 1: Dossiê Técnico de Arquitetura Sistêmica e Economia Procedural para Simulador de Ferro-Velho Espacial -->
<!-- Texto integral e congelado. Não editar: o que vale está em docs/regras/. [n] é citação, ver referencias.md. -->

## 3. Motor de Avaliação, Anti-Exploit e Nomeação Procedural

### 3.1 Engenharia Anti-Exploit Contra o Empilhamento de Peças Caras

O exploit clássico de qualquer simulador de construção livre com economia aberta é o **"Monstro de Sucata Cara"**: soldar 8 ou 10 peças de alto custo base em uma massa sem coerência esperando que o somatório de insumos gere lucro automático. Jogos de gestão e crafting consolidados neutralizam essa estratégia atacando simultaneamente volume, contradição, proporção e repetição. Em *RimWorld*, a fórmula comunitariamente documentada de *Room Impressiveness* pondera 65% da média dos quatro fatores e 35% do pior fator isolado — fazendo o elo mais fraco responder por 51,25% da nota final, de modo que empilhar estátuas caras em um quarto apertado ou sujo destrói o valor da sala[33]. Em *Potion Craft*, efeitos incompatíveis reduzem diretamente o nível efetivo uns dos outros (e invalidam bônus multiefeito), enquanto encomendas com restrição de variedade premiam a parcimônia com multiplicadores de até 3× para 1 tipo de ingrediente e 2× para 2 tipos[45]. Em *Potionomics*, a qualidade depende do desvio percentual absoluto frente à proporção ideal de *magimins* (acima de 50% inviabiliza o preparo; abaixo de 0,5% rende estrelas extras), enquanto traços positivos (+5%) e negativos (-5%) contrabalanceiam o valor, com sorteio quando opostos do mesmo tipo colidem segundo a wiki do jogo[56]. Somam-se a isso a lógica multi-objetivo de *Opus Magnum* (onde soluções compactas competem com soluções rápidas ou baratas na Fronteira de Pareto)[41] e a penalidade de saturação de *Moonlighter*, onde popularidade baixa reduz o valor base de um item para 75%, desestimulando a venda repetitiva da mesma mercadoria[58].

Traduzindo essas lições em engenharia matemática para a bancada espacial, o motor de avaliação ergue **cinco barreiras anti-exploit consecutivas** que também penalizam indiretamente o excesso de volume e peso estrutural:

1. **Teto Suave no Valor-Base Acumulado (V_efetivo):** Até 500 créditos somados em insumos, o valor-base escala linearmente; acima de 500, sofre compressão hiperbólica (500 + 250 · tanh((V_bruto - 500) / 350)), impedindo que jogar peças caras na bancada gere retorno proporcional[11].
2. **Diluição Vetorial na Detecção de Função:** Como a classificação funcional mede similaridade de cosseno em 12 dimensões, acoplar peças sem propósito injeta componentes ortogonais ou conflitantes que derrubam o cosseno, rebaixando a criação para SUCATA_INDEFINIDA (M_func = 0,65)[11].
3. **Eficiência Estrutural por Peça e Penalidade de Volume/Inchaço (M_efic):** Peças cujo vetor não contribui para a função detectada nem participa de uma reação ativa contam como **peças ociosas**; além disso, acima de 4 peças aplica-se uma penalidade hiperbólica de volume/massa (1 / (1 + 0,16 · max(0, N - 4))), ao passo que construções cirúrgicas de até 3 peças sem ociosidade ganham **+10% de bônus de parcimônia**[11].
4. **Retorno Decrescente em Reações Repetidas e Conflitos (M_reac):** Repetir a mesma reação na bancada sofre decaimento geométrico 0,5^c (100%, 50%, 25%...), enquanto conflitos não resolvidos subtraem diretamente o multiplicador[11].
5. **Decaimento Contínuo por Novidade (*Novelty Decay*, M_nov):** Para impedir que o jogador burle filtros de receita trocando apenas um parafuso, o mercado armazena os vetores normalizados das vendas recentes e calcula a similaridade de cosseno com a peça atual. Toda similaridade acima de 0,65 acumula saturação ponderada por recência (0,85^idade), derrubando o multiplicador até o piso de 0,35× quando o jogador tenta saturar a estação com clones funcionais[11].

### 3.2 Detecção Automática de Função Emergente

Sem receitas fechadas, o motor precisa inferir o que qualquer engenhoca faz exclusivamente a partir do seu vetor estabilizado de 12 atributos e das reações ativas. A arquitetura adota o paradigma de pontuação contínua do **Infinite Axis Utility System (IAUS)** de Dave Mark[8] combinado a curvas lineares por partes — padrão escolhido pela legibilidade de autoria em produções como *Mafia III*[62] — sobre **8 arquétipos funcionais**: REFRIGERACAO, ILUMINACAO, GERADOR_ENERGIA, PROPULSOR, MUSICA_ALERTA, ARMA_IMPROVISADA, BIOCULTIVO_SUPORTE e ARTE_BIZARRA (além do fallback SUCATA_INDEFINIDA)[11].

Para cada arquétipo k, o classificador combina quatro termos[11]. Primeiro, computa o **alinhamento direcional** (S_cos) pela similaridade de cosseno positiva entre o vetor normalizado v = V_final / 100 e o vetor-alvo T_k, no qual atributos prejudiciais à função recebem pesos negativos (por exemplo, Fumaça -0,40, Fedor -0,40 e Radiação -0,30 em REFRIGERACAO). Segundo, como o cosseno ignora magnitude, avalia a **intensidade nos eixos-chave** (S_mag) via curva linear por partes entre 10 e 70 (clamp((v[idx] · sinal - 0,10) / 0,60, 0, 1)); nos arquétipos polivalentes (ARMA_IMPROVISADA e ARTE_BIZARRA), toma-se a média dos 2 maiores eixos (max2), permitindo tanto armas térmicas quanto magnéticas ou radiativas. Terceiro, para unir direção e intensidade sem sofrer o decaimento multiplicativo excessivo (0,8 × 0,8 = 0,64), aplica-se o **Fator de Compensação de Dave Mark** para n = 2 critérios (modFactor = 1 - 1/2 = 0,5)[9]:

$$
p=S_{cos}\cdot S_{mag},\qquad S_{comp}=p+(1-p)\cdot 0{,}5\cdot p
$$

Isso preserva o poder de veto (se a direção ou a magnitude for nula, o escore continua zero) enquanto recompensa combinações coerentes[8]. Quarto, cada reação ativa compatível com o arquétipo soma +0,14 (e em ARTE_BIZARRA, cada peça fundida anômala soma +0,16, até 2 peças), com teto em 1,20. O arquétipo líder vence se atingir ≥ 0,45; até dois arquétipos adicionais com escore ≥ 0,55 são reconhecidos como **funções secundárias**, premiando híbridos coerentes como um *Órgão a Vapor* que simultaneamente produz som, empuxo e apelo artístico[11].

### 3.3 Compradores por Vetor de Afinidade e Inversão de Polaridade

Economias de crafting lineares criam uma única escada de "melhor vs. pior", reduzindo a variedade de montagens viáveis. Inspirado na lógica de *Starsector* — onde a perícia *Derelict Operations* transforma naves danificadas por defeitos estruturais (*D-mods*) em frotas mais baratas de implantar e manter (até 5 *D-mods*)[64] — o sistema de clientes modela cada comprador como um **vetor de afinidade polarizado** em quatro camadas integradas[11].

A primeira camada define **pesos por função emergente** (W_func), fazendo uma ARMA_IMPROVISADA valer 1,40× para o Pirata Espacial contra apenas 0,55× para o Fazendeiro de Domo. A segunda camada aplica um **vetor de preferência de 12 atributos** (P_attr ∈ [-1, +1]^12) que inverte o sinal econômico da mesma característica física entre clientes; além disso, quando **Radiação ≥ 75** (faixa de perigo biológico), o motor aplica um **chute de polaridade de limiar** (+0,30 × P_attr[rad]), ampliando o contraste entre compradores civis e nichos extremos[11]. A terceira camada polariza **instabilidade** (w_instab: -0,80 no Engenheiro Orbital e -0,70 no Fazendeiro contra +0,50 no Pirata e +0,35 no Colecionador) e **memória de linhagem** (w_linhagem_extra = +0,55 no Colecionador de Anomalias). Por fim, a quarta camada implementa **resposta assimétrica ao acabamento manual** (s_limpo e s_defeito): soldas perfeitas nunca são punidas por piratas ou colecionadores (s_limpo = 0,00 e +0,25), enquanto defeitos manuais (soldas tortas, parafusos espanados e gambiarras) derrubam o preço diante de Engenheiros (s_defeito = +1,30) e Fazendeiros (+1,10), mas invertem de sinal e viram **bônus de autenticidade rústica** para Piratas (-0,45), Bio-Contrabandistas (-0,30) e Colecionadores (-0,60)[11].

![Matriz 14×5 de preferências dos compradores](../figuras/doc1-matriz-compradores.png)

**Figura: Matriz 14×5 de preferências dos compradores.** *(transcrição da imagem)*

Título da figura: "O Que Afasta Fazendeiros e Engenheiros Vira Multiplicador Para Piratas, Colecionadores e Bio-Contrabandistas". Pesos normalizados; ⇄ marca eixo de inversão máxima.

| Eixo | Fazendeiro de Domo (Clima & Cultivo) | Engenheiro Orbital (Precisão) | Pirata Espacial (Dano & Caos) | Colecionador de Anomalias (História & Bizarro) | Bio-Contrabandista (Mutagênese) |
|---|---|---|---|---|---|
| Temperatura | −0,40 | −0,30 | +0,45 | 0,00 | +0,15 |
| Energia | +0,35 | +0,60 | +0,45 | +0,10 | +0,20 |
| Gravidade* | 0,00 | −0,35 | −0,45 | +0,50 | +0,10 |
| Radiação ⇄ | −0,95 | −0,30 | +0,65 | +0,55 | +0,75 |
| Umidade | +0,65 | −0,35 | −0,35 | +0,10 | +0,50 |
| Fumaça | −0,65 | −0,70 | +0,25 | +0,30 | +0,25 |
| Barulho | −0,45 | −0,55 | +0,40 | +0,25 | −0,10 |
| Brilho | +0,30 | +0,25 | +0,10 | +0,55 | +0,35 |
| Magnetismo | 0,00 | +0,55 | +0,45 | +0,35 | 0,00 |
| Vibração | −0,35 | −0,60 | +0,35 | +0,25 | +0,10 |
| Fedor ⇄ | −0,70 | −0,80 | +0,15 | +0,25 | +0,65 |
| Vivo ⇄ | +0,50 | −0,55 | −0,10 | +0,75 | +0,85 |
| **Instabilidade** ⇄ | −0,70 | −0,80 | +0,50 | +0,35 | +0,30 |
| **Defeitos / Gambiarra** ⇄ | −1,10 | −1,30 | +0,45 | +0,60 | +0,30 |

Civis e técnicos: Fazendeiro e Engenheiro. Nichos anômalos: Pirata, Colecionador e Bio-Contrabandista.

\* Em **Gravidade**, valores negativos favorecem repulsão/empuxo (propulsores e armas cinéticas) e positivos favorecem atração/singularidade. Na linha **Defeitos / Gambiarra** a figura mostra o **sinal invertido de `s_defeito`** para leitura intuitiva: negativo penaliza solda torta/gambiarra, positivo bonifica imperfeição manual.

Fonte indicada na figura: Motor de Avaliação Sistêmica (tabela de perfis de compradores e pesos de afinidade do modelo econômico em Python).

*(fim da figura)*

### 3.4 Gramática Combinatória e Realização Morfológica em Português

Geradores ingênuos de nomes acumulam adjetivos redundantes ("Geladeira Fria Congelante de Gelo") ou títulos genéricos ("Dispositivo Elétrico Estranho"). Para produzir nomes memoráveis e cômicos com cara de ferro-velho espacial, a arquitetura combina quatro técnicas complementares.

Da tradição do *Tracery* (Kate Compton, Ben Kybartas e Michael Mateas) e da geração histórica de *Caves of Qud*, herda-se a **separação entre causalidade e realização linguística**: o simulador decide *o que dizer* (função dominante, reação vencedora, anomalia de fusão e origem mais representativa), enquanto uma gramática de substituição controlada por regras autorais decide *como dizer* com voz editorial consistente[6]. Do sistema de nomeação de armas de *Borderlands* — conforme mapeado pela comunidade técnica do jogo, onde a combinação corpo/fabricante+cano dita o núcleo e uma fila rígida de prioridade (Acessório > Elemento > Empunhadura) seleciona o prefixo[68] — adota-se uma **hierarquia explícita de prioridade por slot** que mantém o nome conciso (teto de 46 caracteres para leitura limpa em pixel art)[11]. Já a concretude evocativa típica de análises da nomenclatura de *Dwarf Fortress* inspira o contraste entre substantivos domésticos concretos e termos industriais ou espaciais (*"Geladeira de Fumaça Orbital"*, *"Chaleira de Reator da Sonda Velha"*)[11].

Por fim, a realização superficial em português incorpora princípios de Geração de Linguagem Natural (NLG) para línguas românicas: **propagação de gênero e número** a partir do Núcleo Funcional para todos os adjetivos flexionados[71], **contrações obrigatórias de preposição e artigo** (de + o → do, de + a → da, em + o → no), e **ortografia oficial de prefixos** do Acordo Ortográfico (duplicação de r/s após vogal em Protorreator e Pseudossirene; aglutinação direta em Crioturbina, Minilanterna e Termomorteiro; hífen apenas diante de h, vogal igual ou Hiper/Super + r)[11]. Dois filtros de polimento eliminam artefatos mecânicos: um **filtro anti-redundância lexical** bloqueia modificadores ou sufixos que compartilhem a mesma etiqueta lexical do núcleo ou prefixo (por exemplo, Geladeira bloqueia Criogênica, promovendo de Fumaça → *"Geladeira de Fumaça Orbital"*)[11], e um **filtro anti-cacofonia preposicional** substitui automaticamente sufixos iniciados por de por variantes adjetivas flexionadas quando o modificador já usa de (transformando *"Crioturbina de Indução de Corsário"* em *"Crioturbina de Indução Corsária"*)[11].
