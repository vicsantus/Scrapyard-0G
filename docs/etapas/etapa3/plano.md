# Etapa 3: motor, sem tela (plano 3)

## Contexto

As etapas 1 (números) e 2 (projeto vazio publicado) estão prontas. Falta o motor: o código que recebe uma montagem e devolve reações, fusão, nome e preço. Hoje isso só existe em `docs/etapas/etapa1/conferir.mjs`, que é prova e não código do jogo. No fim desta etapa, `npm run ligar` monta por texto no terminal e imprime o laudo. A tela não muda.

Este plano junta o `plano1.md` (Claude) e o `plano2.md` (Gemini), com cada ponto conferido na regra ou rodando.

**Decisões suas:**
- **Modificador do nome (L21):** criar as palavras que faltavam.
- **4 anomalias sem sufixo:** criar, na ordem de gravidade das falhas: EMP, Lente, Escória, Sônico.
- **`Neo-`:** só com 2 ou mais peças fundidas. Assim os 15 nomes publicados saem iguais.
- **`PROPULSOR`:** ajustar agora, com Tanque e Válvula de Alívio.
- **Fundiu sem falha ativa nem excesso** (peça instável mais gambiarras): funde a bancada inteira, como R23.

## Plano do Gemini: bate?

Quase tudo. As suas quatro primeiras decisões estão lá, e a única que ele mudou, a ordem dos sufixos, veio avisada.

**Ele acertou, e eu mudei:**

| Ponto | Conferência |
|---|---|
| A conta quebra quando gambiarra e peça instável chegam a 100 sozinhas | Verdade: 813 de 6000 montagens feitas para isso deram erro em `conferir.mjs` |
| O curto (R17) olha a Energia de nascença, não a do momento | Verdade: Bulbo + Ventrículo + Célula saía estável e devia fundir. É raro: 0 em 3600 sorteios, e nada muda nas 3 montagens |
| Ordem dos 4 sufixos novos | Verdade, erro meu. Você confirmou a troca |
| Faltava o gatilho de `Crono-` | Verdade: vale a anomalia de Singularidade, não Gravidade alta |
| Desempates: Colônia e Pirata com a mesma prioridade, reações com o mesmo bônus, atributos iguais | Verdade, estavam abertos |
| Junta ruim só passa para a peça fundida se as duas pontas fundiram | Vale: eu não dizia |
| Teste de 30 peças faltava | Verdade, `PLANO.md` pede |
| Contagem de nomes acima de 46 letras | A dele é a certa: 146 em português e 689 em inglês, de 136129 |
| Testes de `PULSANTE`, dos 6 conflitos e de montagem inválida | Vale. `PULSANTE` existe com as peças 24, 7, 1, 17 e 18 |

**Ele errou, ou eu não segui:**

| Ponto | Por quê |
|---|---|
| Testar a curva anti-exploit (0.54 a 0.10) | Não dá para reproduzir: a fonte não diz as entradas. No preço de referência, a fórmula dá perto de 0.40 com 3 peças e 0.23 com 10. Testo o sentido dela: sem reação nunca há lucro, e a razão cai a partir de 5 peças |
| Valor-base mínimo de 1 | Sobra: recompilei 60 vezes cada valor de 1 a 2080 e nenhum chega a 0 |
| Proteger a divisão 0/0 da novidade | Hoje não dá erro: rodei com vetor zerado. Uma função só de cosseno já devolve 0 |
| Girar o arranjo que não couber em 8×6 | Três peças ocupam no máximo 6×6, então sempre cabem. Acima disso, descarto o que não couber |
| Ordenar pela menor célula ocupada | Toda forma é retângulo: a posição na grade já é a menor célula |
| `getDict(lang)` | Sobra: o terminal importa os dois dicionários direto |
| Envolver os 16 testes de `conferir.mjs` em um `if` | O problema existe, mas basta uma linha dentro da função `teste` |
| Guardar `REC_MK2` nas marcas da linhagem | Dado repetido: a profundidade já diz isso |
| `pecas_consumidas_resumo` | Nada lê ainda. Entra com o laudo da etapa 4 |

**O que nenhum dos dois planos dizia:** a contagem de 69 arranjos da Lanterna depende dos campos guardados em cada ligação. Com a correção da R17 escrita do jeito mais direto, ela vira 85. Corrijo sem mexer nessa chave.

## Mudanças de regra que você aprova aqui

### Peças

| Peça | Antes | Depois |
|---|---|---|
| 16 Tanque de Spray | Fumaça 85, Fedor 75 | Fumaça 85, Fedor 75, **Gravidade -70** |
| 20 Válvula de Alívio | Barulho 70, Fumaça 60, Temperatura +45 | Barulho 70, **Gravidade -60**, Temperatura +45 |

`PROPULSOR` em montagens sorteadas vai de 0.0% / 0.1% / 0.3% (2, 3 e 4 peças) para 4.9% / 1.9% / 1.6%. Fusão (19%) e mediana (perto de 2×) ficam. As 16 conferências passam e as 3 montagens do catálogo não mudam. A pista visual das duas ganha o jato que empurra a peça.

### Palavras novas do nome

Os ids não mudam mais depois de publicados.

| Chave | Português | Inglês | `lex` |
|---|---|---|---|
| `R13` | Giroscópico/a | Gyroscopic | rotacao_lex |
| `ATTR_ENER_POS` · `ATTR_ENER_NEG` | Elétrico/a · Faminto/a | Electric · Hungry | eletrico_lex · dreno_lex |
| `ATTR_GRAV_POS` · `ATTR_GRAV_NEG` | Pesado/a · Flutuante | Heavy · Floating | peso_lex · empuxo_lex |
| `ATTR_UMID` · `ATTR_FUM` | Encharcado/a · Fumegante | Soggy · Smoking | umidade_lex · fumaca_lex |
| `ATTR_BAR` · `ATTR_BRILHO` | Barulhento/a · Reluzente | Noisy · Gleaming | som_lex · luz_simples_lex |
| `ATTR_MAG` · `ATTR_VIB` · `ATTR_VIVO` | Magnético/a · Trepidante · Vivo/a | Magnetic · Rattling · Living | mag_lex · vibra_lex · bio_lex |
| `ANOM_EMP` (78) | Ionizado/a | Ionized | ion_lex |
| `ANOM_LENTE` (76) | Ofuscante | Blinding | ofusca_lex |
| `ANOM_ESCORIA` (74) | de Escória (var.: Escorificado/a) | Slagged | escoria_lex |
| `ANOM_SONICO` (72) | Uivante | Howling | som_lex |

### Como o nome é escolhido

- **Núcleo:** sorteado pelo hash das peças. As mesmas peças dão o mesmo nome em qualquer aparelho.
- **Prefixo**, o primeiro que valer e não repetir a `lex` do núcleo:
  - `CRONO`: marca `ANOM_SINGUL` em alguma peça.
  - `NEO`: 2 ou mais peças fundidas na montagem.
  - `PSEUDO`: 2 ou mais gambiarras, somando juntas e defeitos das peças.
  - `HIPER`: instabilidade ≥ 65.
  - `PROTO`: peça de profundidade ≥ 2.
  - `CRIO` / `TERMO` / `BIO`: Temperatura ≤ -75, ≥ +75 ou Vivo ≥ 75. Vale o maior; no empate, a temperatura.
  - `MINI`: até 2 peças.
- **Modificador:** reação de maior bônus (empate, menor id); depois o atributo mais forte com 15 ou mais. Se nada servir, fica sem.
- **Sufixo:** anomalia, Mk-II (profundidade ≥ 1), Remendado (1 gambiarra ou mais), origem dominante. A origem dominante é a que soma mais sucatas originais; no empate, a prioridade do sufixo, e Colônia antes de Pirata.
- **46 letras:** se passar, a frase sai sem o sufixo, que continua na receita. Sem sufixo, o maior nome tem 33.
- **Hífen:** vogais comparadas sem acento (Termo-órgão). Em inglês, também quando a vogal se repete (Cryo-organ).

### Outras regras

- **Ordem das peças.** A regra desempata reações pelo id da peça. Com ids aleatórios, como serão na bancada, a mesma montagem mudava em 17% dos casos com 3 peças e em 51% com 5. A ordem passa a ser: molde (`BAKED`, `FUSED`, `peca.01` a `peca.24`), hash da linhagem, linha e coluna na bancada. Ligações e grupos de reação seguem essa ordem, em número e não em texto.
- **Defeito de junta não se lava.** Ao virar peça, a criação leva os defeitos das peças e das juntas ruins. Na fusão, só os das juntas entre peças absorvidas. As que se soltam voltam intactas.
- **Linhagem.** Hash de 64 bits com `cyrb128`, sem usar o id da peça. Origens pesadas por número de sucatas, cortando abaixo de 5%, até 4. Até 3 marcas de anomalia, por prioridade.
- **Escola** da peça nova: a da ingrediente mais cara; no empate, a primeira na ordem acima.
- **Nome de montagem que funde:** o da peça fundida (`fundida.R16` a `fundida.R25`).

### Nomes em inglês das peças

1 Cracked Collimator Barrel · 2 Leaking Plasma Cell · 3 Taped-Up Grip · 4 Magnetic Trigger Coil · 5 Oxidized Spiral Antenna · 6 Resonant Audio Tube · 7 Captive Memory Black Box · 8 Damp Sealed Casing · 9 Cryogenic Cooling Coil · 10 Loose-Piston Compressor · 11 Prismatic Stasis Stabilizer · 12 Moldy Drip Tray · 13 Miscalibrated Levitation Rotor · 14 UV Grow Lamp · 15 Symbiotic Spore Bulb · 16 Tampered Spray Tank · 17 Living Combustion Ventricle · 18 Bio-Voltaic Gland · 19 Clogged Exhaust Gill · 20 Makeshift Relief Valve · 21 Dense Obsidian Slab · 22 Bronze Harmonic Lock · 23 Precursor Isotope Core · 24 Cryostatic Containment Seal

Fundidas: R16 Vitrified Thermo-Arc Core · R17 Crystallized Shorted Relay · R18 Shattered Bithermal Prism · R19 Pulsing Isotopic Chimera · R20 Gravitational Collapse Nodule · R21 Fetid Parasite Spore · R22 Smoldering Slag Block · R23 Howling Fractured Tuning Fork · R24 Ionized Pulse Coil · R25 Vitrified Solar Lens

Reações, conflitos, funções, atributos, defeitos e laudo ganham tradução direta em `en.ts`.

## Como vai ser

O motor é a passagem de `conferir.mjs`, já corrigido, para módulos com tipos. Importar o script direto não serve: ele lê o catálogo do disco e não tem tipos. Ele continua como gabarito, e um teste compara os dois.

```bash
npm run ligar
```
Lista as 24 peças, com atributos, forma e sockets.

```bash
npm run ligar -- 11 14 18
```
Testa os arranjos (todos, até 3 peças; 2000 sorteados acima disso) e mostra o laudo do melhor, mais quantos fundem.

```bash
npm run ligar -- 1@2,0 2@1,0 9@4,0r90 --junta 1-2=torta
```
Posição fixa na bancada 8×6, com giro e acabamento da junta: `limpa`, `torta`, `espanada` ou `gambiarra`. Este exemplo vale 824 com solda limpa e 717 com a torta.

```bash
npm run ligar -- --sortear 3
```
Sorteia montagens de 3 peças e mostra fusão, mediana, máximo e a parcela de cada função. É o que mede os números "para vigiar".

`--en` troca o idioma. O laudo mostra a bancada desenhada em texto, nome, estado e ticks, reações, conflitos, cada multiplicador, ociosas, defeitos e preço de referência. Se fundir, mostra a peça fundida e as que se soltaram.

## Arquivos

| Arquivo | Conteúdo |
|---|---|
| `src/engine/types/schema.ts` | tipos de `dados.md` (`Peca`, `PecaFundida`, `Montagem`, `Conexao`, `Avaliacao`, `NomeRef`), listas de ids e códigos de montagem inválida |
| `src/engine/math.ts` | `tanhDet`, `sqrtDet`, `powInt`, de `prng-relogio.md`, e a comparação de textos |
| `src/engine/content/parts.ts`, `reactions.ts` | 24 peças; 26 reações com faixa, efeito e peça fundida |
| `src/engine/sim/grid.ts` | giro, sockets frente a frente, distância, oclusão, montagem inválida |
| `src/engine/sim/solver.ts` | ordem das peças, propagação, reações com histerese, instabilidade, parada |
| `src/engine/sim/appraisal.ts` | vetor final, função, conflitos, ociosas, preço em 2 casas |
| `src/engine/sim/naming.ts` | escolhe as chaves do nome |
| `src/engine/sim/workbench.ts` | `powerOn(montagem)`: valida, simula, avalia ou funde; criação virando peça; linhagem |
| `src/i18n/names.ts` | palavras e gramática de cada idioma: gênero, contração, hífen, 46 letras |
| `src/i18n/pt-BR.ts`, `en.ts` | peças, reações, funções, atributos, conflitos, defeitos, laudo |
| `tools/ligar.ts`, `tools/arrangements.ts` | o terminal; os arranjos e o sorteio, usados também nos testes |
| `test/purity.test.ts`, `test/i18n.test.ts`, `tsconfig.json`, `package.json` | `i18n/` pode importar `engine/types/`; `tools/` nos tipos; script `ligar` |

`powerOn` recebe as ligações prontas, em vez de deduzi-las da posição. Assim cabos e sockets desalinhados entram na etapa 4 sem reescrever o motor. Reaproveito `cyrb128` e `Sfc32Stream` (`src/engine/rng/prng.ts`) e `BENCH` (`schema.ts`). Nenhuma biblioteca nova.

**Fica de fora**, porque nada usa ainda: os campos de `dados.md` só de desenho ou diagnóstico (`visual_seed`, `intensidade`, `canal_disparo`, `fator_vazamento_ruido`, `resistencia_mecanica`, `feedback_comprador_tags`, `pecas_consumidas_resumo`); os 5 compradores, que ficam só nos testes porque faltam 32 pesos; o limite de profundidade por setor; o efeito dos defeitos nos atributos (etapas 4 e 5). O save não muda.

## Passos

Em cada um, teste antes do código.

1. Branch `etapa-3`. Copiar este plano para `docs/etapas/etapa3/plano.md` e `docs/planos/fase3/plano3.md`.
2. Regras: `catalogo-pecas.md`, `nomes.md`, `idiomas.md`, `dados.md`, `reacoes-fusao.md`, `atributos-propagacao.md` e `divergencias.md`.
3. `conferir.mjs`: fusão sem falha, R17 do momento, defeitos das juntas, funções exportadas, silêncio ao importar. Rodar.
4. Tipos, contas, peças e grade.
5. Solver e reações.
6. Função, conflitos e preço.
7. Fusão, criação virando peça e linhagem.
8. Nomes: chaves no motor, frases nos dois idiomas.
9. `npm run ligar` e os números novos em `divergencias.md`.
10. `AGENTS.md`, `README.md`, `PLANO.md` e `arquitetura.md`.
11. **Commit e push pelo terminal**, com a sua conta e sem assinatura do Claude. Primeiro na `etapa-3`, até o CI ficar verde; depois na `main`, o que **publica o site**. Nunca push forçado.

## Conferência

**`npm test`, com cada item do "Pronto quando" de `PLANO.md`:**
- **Preço:** os 10 exemplos com tolerância de 1 crédito, mais função e secundárias. Sem reação não há lucro.
- **Solver:** ticks 8 e 7; três de 80 por camada dão 98.20, 99.59 e 99.63; `PULSANTE`; oscilação extrema; fusão só por gambiarra e peça instável.
- **As 26 reações:** cada uma dispara no limiar e não dispara logo abaixo. Também: peça sozinha, histerese, repetição, blindagem, amortecedor da R23, solda torta na R16, R17 com peça que nasce sem Energia.
- **Os 6 conflitos**, e dreno médio ligado a gerador, que não é conflito.
- **Mesma montagem com as listas embaralhadas e ids aleatórios:** resultado idêntico, inclusive com mais de 10 peças.
- **Motor contra `conferir.mjs`:** os 533 arranjos das 3 montagens, mais montagens sorteadas de 2 a 5 peças com as 4 juntas. Estado, tick, reações, preço e peça fundida.
- **Peças do código** iguais às tabelas do catálogo.
- **Fusão e recursão:** as 10 falhas dão peça usável; profundidade 10; 30 peças em 8×6 sem passar de 100; defeito de junta passa para a peça nova.
- **Montagem inválida** é recusada com um código: vazia, fora da bancada, sobreposta, id repetido, ligação que não existe.
- **Nomes:** os 15 nos dois idiomas; nenhuma das combinações passa de 46; hífen, contração e gênero; desempates.
- **Idiomas:** toda chave que o motor devolve tem frase em português e inglês.

**No terminal:** as 3 montagens dão a coluna "No motor"; uma que funde; o exemplo com solda torta; `--sortear` com 2, 3 e 4 peças perto dos números deste plano; `--en`.

**Antes do push:** `conferir.mjs`, `npm run build` e `npm run e2e`.

## O que você precisa saber

- **`PROPULSOR` continua o mais raro.** Sai de quase zero para cerca de 2% com 3 peças; as outras funções ficam entre 6% e 23%. O sorteio não mede intenção: com quatro peças de empuxo (11, 13, 16 e 20), dá para buscar um propulsor de propósito. A etapa 4 mostra se basta.
- **Fumaça perde uma peça** (de 4 para 3) e Gravidade negativa vai de 2 para 4.
- **O terminal não monta criação dentro de criação.** Isso fica provado nos testes; na tela, entra na etapa 4.
