# Reações, fusão de erro e recursão

As 25 reações do motor, o que acontece quando a montagem falha e como uma criação vira peça.

## 15 reações úteis (R01–R15)

Valem entre peças ao alcance do canal (socket ou campo). A tag soma +0.14 no detector de função; o bônus entra em `m_reac` com retorno 0.5^c por repetição ([avaliação](avaliacao.md)).

| ID | Nome | Gatilho | Efeito | Tag (+0.14) | Bônus |
|---|---|---|---|---|---|
| R01 | Efeito Termoelétrico | Temp ≥ +45 + Temp_viz ≤ -15 (ou Energia ≥ +20) | Converte gradiente térmico em +25 Energia e reduz excesso de calor em 15%. | GERADOR_ENERGIA | +0.20 |
| R02 | Propulsão a Vapor | Temp ≥ +45 + Umidade ≥ 40 | Gera -35 Gravidade (empuxo), +20 Fumaça e +15 Barulho controlado. | PROPULSOR | +0.18 |
| R03 | Supercondutor Criogênico | Temp ≤ -45 + Magnetismo ≥ 40 | Eleva condução elétrica em 1.35× e adiciona +20 Energia ao vetor resultante. | REFRIGERACAO | +0.22 |
| R04 | Dínamo de Indução | Magnetismo ≥ 40 + Vibração ≥ 40 | Converte oscilação mecânica em +30 Energia e amortece 20% da vibração. | GERADOR_ENERGIA | +0.20 |
| R05 | Bateria Isotópica RTG | Radiação 40..74 + Temp ≥ +25 (ou Energia ≥ +20) | Gera +35 Energia contínua com baixa volatilidade (-10 Instabilidade). | GERADOR_ENERGIA | +0.24 |
| R06 | Bioluminescência Simbiótica | Vivo ≥ 40 + Umidade ≥ 35 (ou Brilho ≥ 25) | Gera +35 Brilho frio sem consumo elétrico e reduz Fedor em 15 pontos. | ILUMINACAO, BIOCULTIVO_SUPORTE, ARTE_BIZARRA | +0.16 |
| R07 | Bio-Bateria Metânica | Vivo ≥ 45 + Fedor ≥ 40 | Converte biogás em +25 Energia e +15 Temp, alimentando colônias anaeróbias. | GERADOR_ENERGIA | +0.18 |
| R08 | Arco Solar Fotônico | Brilho ≥ 50 + Energia ≥ +35 | Amplifica Brilho em +25 (feixe focalizado) e reduz Fumaça local por incandescência. | ILUMINACAO | +0.20 |
| R09 | Ressonância Acústica Harmônica | Barulho ≥ 45 + Vibração ≥ 40 (com Barulho < 85) | Organiza ruído em harmônicos musicais; converte vibração em apelo sonoro e estético. | MUSICA_ALERTA, ARTE_BIZARRA | +0.22 |
| R10 | Condensador Criogênico de Névoa | Temp ≤ -40 + Umidade ≥ 35 (ou Fumaça ≥ 25) | Condensa vapor/fumaça em líquido refrigerado ou névoa fria (+20 Umidade, -15 Fumaça). | REFRIGERACAO, BIOCULTIVO_SUPORTE | +0.20 |
| R11 | Acelerador Rail Mag-Grav | Magnetismo ≥ 45 + Gravidade ≤ -40 + Energia ≥ +40 | Cria trilho cinético de alta potência (-20 Gravidade extra, +15 Barulho). | ARMA_IMPROVISADA, PROPULSOR | +0.24 |
| R12 | Purificador Eletrostático | Magnetismo ≥ 40 + (Fumaça ≥ 35 ou Fedor ≥ 35) | Ioniza e precipita partículas; reduz Fumaça e Fedor em 40%, limpando o vetor. | BIOCULTIVO_SUPORTE | +0.18 |
| R13 | Estabilizador Giroscópico | Gravidade ≥ +35 + Vibração ≥ 30 | Absorve oscilação estrutural (-30 Vibração, -20 Instabilidade), protegendo soldas fracas. | Transversal (Estabilidade) | +0.16 |
| R14 | Incubadora Estéril de Esporos | Vivo ≥ 45 + Umidade ≥ 45 + Temp +15..+45 | Acelera cultivo simbiótico (+20 Vivo, -15 Instabilidade); ideal para domos agrícolas. | BIOCULTIVO_SUPORTE | +0.20 |
| R15 | Refração Nebular Suspensa | Brilho ≥ 50 + Fumaça ≥ 35 + Gravidade ≤ -35 | Suspende nuvem luminosa em baixa gravidade; efeito visual de galeria espacial. | ARTE_BIZARRA | +0.25 |

## 10 falhas que fundem (R16–R25)

Quando o gatilho leva a instabilidade a **≥ 100**, ou duas peças passam de um par crítico de ruptura direta.

| ID | Falha | Gatilho | Peça fundida | Atributos (2–3 fortes) | Tag e papel |
|---|---|---|---|---|---|
| R16 | Fusão Termo-Arco | Temp ≥ +80 + Energia ≥ +75 (ou solda torta em loop positivo) | Núcleo Termo-Arco Vitrificado | Temp +78, Energia +72, Brilho 48 (vitrificação luminosa) | ANOM_VITRIF — Fonte compacta de plasma para armas e reatores. |
| R17 | Curto-Circuito Hidrolítico | Energia ≥ +70 + Umidade ≥ 65 em socket conduzido | Relé em Curto Cristalizado | Energia +68, Barulho 58, Fumaça 45 (estalos constantes) | ANOM_CURTO — Gera arcos barulhentos valorizados em armas piratas e sirenes. |
| R18 | Choque Criogênico (Fratura) | Temp ≥ +70 adjacente direto a Temp ≤ -70 sem isolante | Prisma Estilhaçado Bitérmico | Temp -65 (ou +65 dominante), Brilho 66, Vibração 45 | ANOM_FRATURA — Cristal óptico tensionado para refrigeração ou arte. |
| R19 | Mutação Isotópica | Radiação ≥ 75 + Vivo ≥ 65 | Quimera Isotópica Pulsante | Vivo 82, Radiação 68, Brilho 55 (bioluminescência mutante) | ANOM_QUIMERA — Estrela de esculturas anômalas e bio-contrabando. |
| R20 | Colapso de Singularidade | Gravidade ≥ +75 + (Gravidade ≤ -75 ou Energia ≥ +80) | Nódulo de Colapso Gravitacional | Gravidade +85 (ou -85), Brilho 45, Vibração 50 | ANOM_SINGUL — Rara peça de dobra espacial para colecionadores e propulsores. |
| R21 | Assimilação Parasita | Vivo ≥ 65 + Energia ≤ -60 + Fedor ≥ 60 | Esporo Parasita Fétido | Vivo 78, Fedor 75, Energia -55 (dreno orgânico) | ANOM_PARASITA — Base letal para digestores metânicos e bio-armas. |
| R22 | Combustão Fuliginosa | Temp ≥ +75 + Fumaça ≥ 75 + Fedor ≥ 40 | Bloco de Escória Fumegante | Fumaça 84, Temp +62, Fedor 55 | ANOM_ESCORIA — Gerador denso de névoa para arte nebular ou bombas de fumaça. |
| R23 | Ressonância Destrutiva | Barulho ≥ 80 + Vibração ≥ 80 sem amortecedor | Diapasão Fraturado Uivante | Barulho 85, Vibração 74, Gravidade -35 (onda de choque) | ANOM_SONICO — Núcleo de armas sônicas piratas e órgãos de alerta. |
| R24 | Tempestade EMP Crítica | Radiação ≥ 70 + Magnetismo ≥ 75 + Energia ≥ +60 | Bobina Ionizada de Pulso | Magnetismo 84, Radiação 65, Energia -50 (dreno eletromagnético) | ANOM_EMP — Componente de elite para canhões rail e sabotagem espacial. |
| R25 | Cegueira Fotônica (Fusão de Lente) | Brilho ≥ 80 + Temp ≥ +75 + Radiação ≥ 50 | Lente Solar Vitrificada | Brilho 90, Temp +68, Radiação 45 | ANOM_LENTE — Emissor fotônico extremo para holofotes orbitais e lasers. |

## Como a fusão monta a peça nova

Nada é destruído nem sorteado: mesma entrada, mesma peça fundida.

1. Acha o **subgrafo crítico**: nós com overflow positivo ou ligados à aresta rompida. Só eles fundem. As demais peças soltam-se inteiras, no máximo com chamuscado ou parafuso solto. Se o colapso alcança tudo, a bancada vira um bloco só.
2. **Atributo 1:** assinatura fixa da falha (coluna de atributos acima).
3. **Atributo 2:** o maior valor absoluto entre as peças absorvidas, diferente do atributo 1, passado pelo teto suave com +10% de cristalização.
4. **Atributo 3:** transmutado pelo conflito (ex.: Brilho em R18; Fumaça vira Brilho em R16).
5. Recebe a **tag anômala permanente**, que muda paleta/shader, prioridade de nome e avaliação de colecionador.
6. **Pegada compacta:** ex. duas peças 2×2 viram um bloco 2×2 ou 2×3, com 2 a 4 sockets preservados.

A peça volta para a prateleira com a linhagem preservada.

## Recursão: criação vira peça (baking)

1. **Congela** o estado estabilizado. Guarda só os 2 a 3 atributos de maior magnitude, forma de até 3×3 células e até 4 sockets do perímetro. Custo O(1) em qualquer profundidade.
2. **Teto suave** por atributo:

```
E = Σ |v(k)| * 0.55^k  -  0.70 * Σ |v opostos|      // mesmo sinal, ordem decrescente, k = 0, 1, 2...
V = E                                 se E <= 70
V = 70 + 30 * tanh((E - 70) / 45)     se E > 70
```

3. **Valor-base** da nova peça = `0.85 * Σ valor_base dos ingredientes`. Multiplicadores de função, reação ou cliente não passam adiante.
4. **Linhagem** comprimida em tamanho fixo: até 4 origens (corta < 5%), contadores, até 3 tags de marco e hash. Ver [dados.md](dados.md).

Teste: 3 peças iguais de 80 por camada dão 98.20 (prof. 1), 99.59 (2) e 99.63 (3 a 8). Razão valor compilado/bruto com 2 peças por camada: 0.850, 0.723, 0.614, 0.522, 0.444, 0.377 (prof. 1 a 6).

A profundidade máxima de fusão (D2 a D5) depende do setor: [prestigio-tempo.md](../metas/prestigio-tempo.md).

---
Origem: [reações](../../pesquisa/1-motor/4.1-atributos-e-reacoes.md) · [fusão e recursão](../../pesquisa/1-motor/2-fusao-e-recursao.md)
