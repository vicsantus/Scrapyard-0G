# Atributos e propagação

Os 12 atributos, suas faixas e como os valores passam de uma peça para outra na bancada.

## Atributos

| id | Atributo | Escala | Canal | λ |
|---|---|---|---|---|
| `temp` | Temperatura | -100..+100 (congela ↔ derrete) | conduzido + radial | 0.40 |
| `energia` | Energia | -100..+100 (suga ↔ gera) | conduzido | — |
| `gravidade` | Gravidade | -100..+100 (repele ↔ puxa) | radial | 0.20 |
| `radiacao` | Radiação | 0..100 | radial | 0.20 |
| `umidade` | Umidade | 0..100 | conduzido (duto vedado) + radial | 0.65 |
| `fumaca` | Fumaça | 0..100 | radial | 0.65 |
| `barulho` | Barulho | 0..100 | radial | 0.20 |
| `brilho` | Brilho | 0..100 | radial | 0.20 |
| `magnetismo` | Magnetismo | 0..100 | radial | 0.40 |
| `vibracao` | Vibração | 0..100 | conduzido | — |
| `fedor` | Fedor | 0..100 | radial | 0.65 |
| `vivo` | Vivo | 0..100 | radial + contato | 0.40 |

λ é a queda com a distância; Umidade e Vivo foram definidos na etapa 1 e podem mudar ao jogar. Toda peça tem **2 a 3 atributos fortes**; o resto fica na banda morta.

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

## Dois canais: socket e campo

- **Conduzido** (ligação por socket): Energia, Temperatura, Vibração, Umidade. Todo socket passa calor e vibração; Energia exige `E` nos dois lados, Umidade exige `F` nos dois ([catálogo](../conteudo/catalogo-pecas.md)).
- **Campo** (distância na grade): todos, menos Energia e Vibração.

**Só os quatro conduzidos e o calor mudam o vizinho.** Os outros atributos são *sentidos* por ele e servem para disparar reação.

| Acabamento da junta | Eficiência | Efeito extra por tick |
|---|---|---|
| `SOLDA_LIMPA` | 1.00 | nenhum |
| `PARAFUSO_ESPANADO` | 0.80 | +5 Vibração e +5 Barulho nas duas peças |
| `SOLDA_TORTA` | 0.75 | calor nas duas peças: `0.25 * g / max(grau) * \|diferença de Energia\|` |
| `GAMBIARRA` | 0.65 | +1 de instabilidade |

```
w(d) = oclusão / (1 + λ * max(0, d - 1)²)   se d <= 5
     = 0                                    se d > 5
```

- `d` = distância entre as células mais próximas. Encostada é 1, e aí `w` = 1: a peça encostada sente o valor inteiro. A fonte usa `d` puro; assim a R21 nunca dispararia com as 24 peças.
- **Oclusão** 0.25 se a reta de Bresenham entre as duas células passa por peça `BLINDADO` ou `ISOLANTE`; senão 1. Empate de células: menor linha, depois menor coluna.
- **Valor sentido** de um vizinho: `valor * w`. Nos conduzidos, o maior entre isso e `valor * eficiência` da junta que passa aquele canal.
- Sockets têm sentido (`ENTRADA`, `SAIDA`, `BIDIRECIONAL`), mas no protótipo todos são `BIDIRECIONAL`.
- Uma peça no meio de dois polos opostos permite a reação útil em vez do curto.

## Solver (ao ligar a criação)

Relaxação de Jacobi amortecida, com duplo buffer. Peças e ligações sempre na **ordem das peças**, para a mesma montagem dar o mesmo resultado em qualquer ordem e em qualquer aparelho:

1. molde (`blueprint_id`): `BAKED`, `FUSED`, `peca.01` a `peca.24`;
2. hash da linhagem;
3. linha e depois coluna na bancada.

O `id` da peça é aleatório e **nunca** decide nada: com ele no desempate das reações, 17% das montagens de 3 peças mudavam de resultado, e 51% das de 5.

```
X[0]   = base
F      = base + condução + calor radiante + junta + reações     // unipolar: F nunca abaixo de 0
X[t+1] = 0.62 * X[t] + 0.38 * F                                 // α = 0.38
```

- **Condução**, por ligação e canal: `g * eficiência / max(grau A, grau B) * (X[vizinho] - X[peça])`. O grau conta as ligações da peça que passam aquele canal. `g`: Energia 0.40 (× 1.35 se uma das pontas participa de R03), Temperatura 0.30, Vibração 0.25, Umidade 0.25.
- **Calor radiante**, entre peças não ligadas: `0.10 * w * X[vizinho].temp`, só se o vizinho tiver |temp| ≥ 15.
- **Reações:** gatilhos e efeitos em [reacoes-fusao.md](reacoes-fusao.md).

**Instabilidade.** Começa na maior volatilidade entre as peças fundidas da montagem (0 se não houver). A cada tick soma:

```
1.4 * maior excesso  +  14.5 * falhas ativas  +  1 * gambiarras
excesso = |valor antes do clamp| - max(85, |base|)    // Temperatura, Energia, Gravidade, Radiação, Vibração
```

A peça aguenta o que ela já é: quem nasce com 95 só passa do limite acima de 95. O 1.4 sai da figura da fonte (165.05 - 95.86 = 1.4 × 49.42).

**Quando para** (no máximo 20 ticks, 4 por segundo na tela):

1. Instabilidade ≥ 100 → `FALHA_FUSAO`, na hora.
2. Maior variação < 0.25 **e** nenhuma falha ativa → `ESTAVEL`.
3. Tick 20 sem estabilizar: se nenhum atributo variou mais de 20 nos últimos 4 ticks e não há falha ativa → `PULSANTE`, com +15 de instabilidade e as reações do último tick. Senão → `FALHA_FUSAO`.

No fim, R05, R13 e R14 aliviam 10, 20 e 15, uma vez cada. O valor final fica entre 0 e 99.

**Vetor final da criação:** o teto suave de [reacoes-fusao.md](reacoes-fusao.md) aplicado ao estado final das peças, atributo por atributo.

Casos de referência: Reator + Bobina Criogênica (T 75, E 60 e T -60, E -30) com solda limpa estabiliza no tick 8, com T 43.61, E 45.29 e T -36.02, E 9.17. Dois núcleos (T 65, E 50 e T 30, E 65) com solda torta fundem no tick 7 (87.0 no tick 6 e 101.5 no 7). A fonte publica os mesmos ticks, com temperaturas finais mais altas (55.84 e -54.68): aqui a condução é mais forte, para o frio resfriar de verdade.

Prova: [conferir.mjs](../../etapas/etapa1/conferir.mjs).

---
Origem: [propagação](../../pesquisa/1-motor/1-propagacao-e-reacoes.md) · [matriz de atributos](../../pesquisa/1-motor/4.1-atributos-e-reacoes.md)
