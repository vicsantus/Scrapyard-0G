# Atributos e propagação

Os 12 atributos, suas faixas e como os valores passam de uma peça para outra na bancada.

## Atributos

| id | Atributo | Escala | Canal | λ |
|---|---|---|---|---|
| `temp` | Temperatura | -100..+100 (congela ↔ derrete) | conduzido + radial | 0.40 |
| `energia` | Energia | -100..+100 (suga ↔ gera) | conduzido | — |
| `gravidade` | Gravidade | -100..+100 (repele ↔ puxa) | radial | 0.20 |
| `radiacao` | Radiação | 0..100 | radial | 0.20 |
| `umidade` | Umidade | 0..100 | conduzido (duto vedado) + radial | n/d |
| `fumaca` | Fumaça | 0..100 | radial | 0.65 |
| `barulho` | Barulho | 0..100 | radial | 0.20 |
| `brilho` | Brilho | 0..100 | radial | 0.20 |
| `magnetismo` | Magnetismo | 0..100 | radial | 0.40 |
| `vibracao` | Vibração | 0..100 | conduzido | — |
| `fedor` | Fedor | 0..100 | radial | 0.65 |
| `vivo` | Vivo | 0..100 | radial + contato | n/d |

`n/d`: o dossiê não dá o λ. Toda peça tem **2 a 3 atributos fortes**; o resto fica na banda morta.

## Faixas

- Banda morta: 0 a 14 (ou -14 a +14). Não dispara reação nem aparece.
- Baixa 15–39: efeito passivo ou estético. Média 40–74: regime útil. Alta 75–100: extremo ou perigoso.
- Bipolares têm faixas independentes em cada polo.
- **Histerese ±3** nas transições de 40 e 75: sobe em ≥ 75 e só desce em ≤ 72; sobe em ≥ 40 e só desce em ≤ 37.

| Atributo | Baixa (15–39) | Média (40–74) | Alta (75–100) |
|---|---|---|---|
| 1. Temperatura — Polo Negativo (Bipolar -100..0 / Conduzido + Radial) | -15 a -39 (Fresco): Resfriamento passivo leve; reduz superaquecimento de vizinhos sem condensar água. | -40 a -74 (Refrigeração / Criogênico): Preservação agrícola, condensação atmosférica e regime supercondutor. | -75 a -100 (Zero Absoluto / Fratura): Congela componentes móveis/vivos; risco de estilhaçamento por choque térmico. |
| 1. Temperatura — Polo Positivo (Bipolar 0..+100 / Conduzido + Radial) | +15 a +39 (Morno): Aquece incubadoras biológicas e reduz umidade residual sem gerar fumaça. | +40 a +74 (Industrial / Vapor): Alimenta geração termoelétrica, propulsão a vapor e digestores. | +75 a +100 (Fusão / Plasma): Derrete soldas comuns, gera dano ofensivo e dispara sobrecarga termo-arco. |
| 2. Energia — Polo Negativo (Bipolar -100..0 / Conduzido) | -15 a -39 (Consumo Leve): Dreno operacional normal de sensores, lâmpadas e bobinas auxiliares. | -40 a -74 (Dreno Pesado / Capacitor): Exige gerador dedicado; pode sugar carga de peças vivas ou magnéticas. | -75 a -100 (Sifão / Apagão): Colapsa circuitos vizinhos, drena bioenergia e cria vácuo elétrico anômalo. |
| 2. Energia — Polo Positivo (Bipolar 0..+100 / Conduzido) | +15 a +39 (Pilha Auxiliar): Alimenta iluminação e alertas compactos sem risco elétrico. | +40 a +74 (Gerador Estável): Alimenta propulsores, canhões leves e módulos industriais limpos. | +75 a +100 (Alta Tensão / Arco): Gera arcos elétricos visíveis; perigo de curto com umidade ou fusão térmica. |
| 3. Gravidade — Polo Negativo (Bipolar -100..0 / Radial) | -15 a -39 (Flutuação Leve): Alivia peso aparente; suspende poeira e fumaça em esculturas. | -40 a -74 (Repulsão / Empuxo): Propulsão orbital ativa, levitação de carga e aceleradores cinéticos. | -75 a -100 (Onda de Choque Antigrav): Disparo cinético extremo; risco de ejeção violenta ou colapso de campo. |
| 3. Gravidade — Polo Positivo (Bipolar 0..+100 / Radial) | +15 a +39 (Lastro / Estabilizador): Reduz vibração mecânica de peças vizinhas; ancora módulos leves. | +40 a +74 (Poço Gravitacional): Concentra fluidos/fumaça, estabiliza giroscópios e captura detritos. | +75 a +100 (Singularidade Crítica): Esmaga estruturas fracas; atrai colecionadores extremos, mas colapsa contra repulsão. |
| 4. Radiação (Unipolar 0..100 / Radial) | 15–39 (Brilho Decorativo): Luminescência isotópica segura; esteriliza fungos sem espantar compradores civis. | 40–74 (Bateria Isotópica RTG): Gera energia limpa de longa duração; tolerada por técnicos com blindagem. | 75–100 (Perigo Biológico Crítico): Rejeição severa de civis; muta componentes Vivo e multiplica valor para Piratas e Bio-Contrabandistas. |
| 5. Umidade (Unipolar 0..100 / Conduzido + Radial) | 15–39 (Orvalho): Hidratação leve; reduz eletricidade estática sem ameaçar circuitos. | 40–74 (Hidropônico / Vapor): Ideal para biocultivo, condensação fria e propulsão a vapor quando aquecida. | 75–100 (Encharcado / Condutivo): Risco imediato de curto-circuito hidrolítico ao tocar Energia alta. |
| 6. Fumaça (Unipolar 0..100 / Radial) | 15–39 (Névoa Estética): Efeito atmosférico sutil; refrata feixes de brilho em prismas. | 40–74 (Exaustão Industrial): Subproduto de vapor e combustão; penaliza ambientes domésticos e precisos. | 75–100 (Fuligem Tóxica / Explosiva): Oclui luz, sufoca biologia e detona combustão em contato com calor extremo. |
| 7. Barulho (Unipolar 0..100 / Radial) | 15–39 (Zumbido Rítmico): Feedback acústico suave; pode harmonizar em instrumentos. | 40–74 (Sirene / Alerta): Função clara de sinalização, alarme orbital ou órgão industrial. | 75–100 (Onda Sônica Destrutiva): Desconforto extremo para civis; arma sônica ou quebra estrutural com vibração alta. |
| 8. Brilho (Unipolar 0..100 / Radial) | 15–39 (Luz Piloto): Indicador funcional suave; baixo impacto econômico isolado. | 40–74 (Iluminação Plena): Lanternas, faróis, estufas fotossintéticas e esculturas luminescentes. | 75–100 (Arco Solar / Cegante): Holofotes de longo alcance, feixes térmicos ou fusão de lente com calor alto. |
| 9. Magnetismo (Unipolar 0..100 / Radial) | 15–39 (Alinhamento): Organiza limalhas e reduz atrito leve em peças metálicas. | 40–74 (Indução / Eletroímã): Gera energia com vibração, limpa fuligem e acelera projéteis em trilhos. | 75–100 (Campo Pulso / EMP): Superimã industrial ou arma; colapsa circuitos em tempestade EMP sob radiação alta. |
| 10. Vibração (Unipolar 0..100 / Conduzido) | 15–39 (Pulso Mecânico): Agitação leve útil para peneiras e ressonância musical suave. | 40–74 (Oscilação Cinética): Alimenta dínamos de indução, turbinas e sintetizadores acústicos. | 75–100 (Fadiga Sísmica): Afrouxa parafusos, penaliza engenheiros e dispara fratura sônica com barulho extremo. |
| 11. Fedor (Unipolar 0..100 / Radial) | 15–39 (Odor Químico): Leve cheiro de ozônio ou óleo; tolerado em oficinas. | 40–74 (Gás Metânico / Bio-Reativo): Combustível biológico para digestores; derruba preço para civis/engenheiros. | 75–100 (Miasma Corrosivo): Repelente extremo; combustível para bio-armas e nicho exclusivo de Bio-Contrabandistas. |
| 12. Vivo (Unipolar 0..100 / Radial + Contato) | 15–39 (Biofilme / Esporos): Microrganismos dormentes; exige umidade ou calor brando para ativar. | 40–74 (Simbiose Ativa): Bioluminescência, bio-baterias e estufas produtivas; valorizado em domos e arte. | 75–100 (Superorganismo / Autônomo): Cresce ativamente, altera estética da peça e pode parasitar ou sofrer mutação sob radiação. |

## Arquitetura: grade 2D + grafo de sockets

- **Canal conduzido** (arestas do grafo, por socket): Energia, Temperatura por contato, Vibração, Umidade em duto vedado.
- **Canal irradiado** (grade, por distância): Radiação, Brilho, Magnetismo, Fumaça, Barulho, Fedor, Gravidade, Vivo e a parcela radiante de Temperatura.
- Custo: O(V + E) na condução, mais matriz de distâncias V × V recalculada só quando uma peça é movida ou girada.

| Acabamento da conexão | Eficiência | Efeito da perda |
|---|---|---|
| Solda limpa | 1.00 | nenhum |
| Parafuso espanado | 0.80 | amplifica Vibração e Barulho |
| Solda torta | 0.75 | vira calor ou ruído elétrico local |
| Gambiarra | 0.65 | vazamento contínuo de instabilidade |

```
w_campo(d) = 1 / (1 + λ * d²)   se d <= R_max
           = 0                  se d >  R_max        // d euclidiana em células; R_max de 4 a 6
```

- Peça com tag `BLINDADO` ou `ISOLANTE` no caminho (raycast Bresenham na grade): multiplica por fator de oclusão, ex. 0.25.
- Sockets têm sentido: `ENTRADA`, `SAIDA`, `BIDIRECIONAL`. Em série a atenuação acumula; em paralelo a carga se divide.
- Uma peça mediadora entre dois polos opostos permite a reação útil em vez do curto.

## Solver (ao ligar a criação)

Relaxação de Jacobi amortecida, com duplo buffer (lê só o tick anterior, então a ordem das peças não importa):

```
X[t+1] = (1 - α) * X[t] + α * F(X[t])      // α entre 0.35 e 0.55; validado com 0.50
```

1. **Convergiu:** maior variação entre ticks < ε = 0.25 → `ESTAVEL`.
2. **Teto:** T_max = 20 ticks (3 a 5 s na tela, ex. 4 ticks/s; < 0.2 ms em pré-cálculo).
3. **Instabilidade:** antes do clamp, o que passa de |85| em Temperatura, Energia, Gravidade, Radiação ou Vibração soma em `instabilidade_acumulada`. Ao chegar a **≥ 100**, para o loop e dispara a [fusão](reacoes-fusao.md).
4. **Ciclo limite:** sem convergir até o tick 20, olha a variância dos últimos 4 ticks. Oscilação moderada → `PULSANTE` (+15 de instabilidade; útil em arma de pulso, sirene, arte cinética). Oscilação extrema → fusão por ressonância destrutiva.

Casos de referência (α = 0.50): Reator + Bobina Criogênica com solda limpa converge no tick 8 (Δ = 0.241; final T0 55.84, E0 58.93, E1 -3.80, T1 -54.68). Dois núcleos em loop Calor ↔ Energia com solda torta passam de 85 no tick 3 e fundem no tick 7 (instabilidade 95.86 no tick 6 e 165.05 no 7; T0 134.42, E1 108.66, E0 93.66, T1 91.02).

Não definidos na fonte: a função F completa (acoplamentos calor ↔ energia etc.), os pesos da soma de instabilidade e o limite entre oscilação moderada e extrema. Ver [divergencias.md](../divergencias.md).

---
Origem: [propagação](../../pesquisa/1-motor/1-propagacao-e-reacoes.md) · [matriz de atributos](../../pesquisa/1-motor/4.1-atributos-e-reacoes.md)
