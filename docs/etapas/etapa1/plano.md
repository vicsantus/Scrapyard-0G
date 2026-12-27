# Etapa 1: fechar o que falta (plano 3)

## Contexto

A etapa 1 de `docs/PLANO.md` não tem código do jogo: ela preenche os buracos da pesquisa que impedem o motor de calcular um preço. Este plano junta o `plano1.md` (Claude) e o `plano2.md` (Gemini), com cada ponto conferido na fonte e em simulação. **Aprovar aprova os valores.**

**Decisões suas:**
- Reação R26 nova.
- Bancada de 8×6 igual em tudo. Em pé, faixa da prateleira mais gaveta.
- Barra de 4 ferramentas: chave e polidor fixos; um botão troca os outros dois.
- Peça fundida já começa instável.

## Plano do Gemini: bate?

Em grande parte, sim. L1, preços, formas, sockets e origens são iguais.

**Ele acertou, e eu mudei:**

| Ponto | Conferência |
|---|---|
| Solda torta explodia o Canhão | Verdade: fundia no tick 4. Quebrava "solda ruim baixa o preço e aparece na peça" (etapa 4) |
| Bancada em pé não cabia em 360 px, e girar perdia peça | Verdade: 496 px em uma tela de 426 |
| Dreno médio ligado a gerador não é conflito | Verdade: a fonte diz que ele "exige gerador dedicado" |
| Ponta chamuscada melhorava dreno negativo | Verdade |
| Faltava escrever oclusão, empates, histerese e a conta da `tanh` | Verdade. Erro da `tanh` conferido: 4.12e-9 |

**Ele errou, e eu não segui:**

| Ponto | Por quê |
|---|---|
| "R18, R22 e R25 eram impossíveis" | As três disparam na regra antiga. Só a R21 não apareceu. A correção dele (peça encostada sente 100%) fica, por causa da R21 e por ser mais fácil de entender |
| Necrose cria Fedor onde não havia | Daria um 4º atributo à peça; a regra permite 2 a 3 |
| Lista `defeitos` mais os contadores antigos | Dado repetido. Fica só a lista |
| Limites 30 e 45 na R16 com solda torta | Feitos sob medida para um exemplo. Uso as faixas que já existem: 15 e 40 |
| Repetição da reação com a mesma peça | Aumenta o preço à toa. Só repete com peças totalmente diferentes |
| Volatilidade da peça fundida sem uso | Agora é a instabilidade inicial |
| Trocou suas ferramentas dizendo "preservadas" | Vale o que você explicou agora |

## O que a simulação mostrou com as regras juntas

| Teste | Resultado |
|---|---|
| 7 cossenos, 0.2625 do Ex 2, secundárias do Ex 9 | batem nas 4 casas |
| 10 preços | dentro de 1 crédito, com `w_linhagem_extra` do Pirata = 0.10 |
| Reator + Bobina / Núcleos com solda torta | estável no tick 8 / funde no tick 7 |
| 26 reações com peças do catálogo | todas disparam |
| Lanterna (11+14+18) | 69 arranjos, todos estáveis, iluminação, 2.4 a 2.9 × o valor-base |
| Canhão (9+2+1) | 18 estáveis e 67 fundem por curto (R17), gerador, 2.9 × |
| Ímã (21+22+13) | 379 arranjos, todos estáveis, música/alerta, 1.4 a 2.0 × |
| Junta do Canhão | limpa 827 · torta 720 · espanada 704 · gambiarra 674, todas estáveis |

Todos os arranjos cabem em 8×6.

## Valores

### L1. Vetor-alvo das funções

| Função | Alvo | Eixos-chave |
|---|---|---|
| REFRIGERACAO | temp -1, umidade .25, energia -.15, radiacao -.3, fumaca -.4, fedor -.4 | temp- |
| ILUMINACAO | brilho 1, energia .2, radiacao .25, fumaca -.35 | brilho |
| GERADOR_ENERGIA | energia 1, radiacao .3, magnetismo .25, temp .15, umidade -.3, fedor -.1 | energia+ |
| PROPULSOR | gravidade -1, temp .45, vibracao .2, energia -.05 | gravidade- |
| MUSICA_ALERTA | barulho 1, vibracao .6, fumaca .2, energia .1, radiacao -.2 | barulho, vibracao |
| ARMA_IMPROVISADA | radiacao .75, temp .6, energia .6, magnetismo .5, vibracao .35, barulho .1, gravidade -.5, umidade -.2 | max2: temp+, energia+, radiacao, magnetismo, barulho |
| BIOCULTIVO_SUPORTE | vivo 1, umidade .95, brilho .25, radiacao -.5, fumaca -.4 | vivo, umidade |
| ARTE_BIZARRA | brilho .65, vivo .6, fumaca .5, radiacao .35, barulho .35, gravidade -.5 | max2: brilho, vivo, gravidade-, fumaca |

### L3. Solver

`X[t+1] = 0.62 * X[t] + 0.38 * F`, com `F = base + condução + calor radiante + junta + reações`. Unipolar não desce de 0 em `F`; o clamp vem depois de medir o excesso. ε = 0.25, 20 ticks. Peças e ligações sempre em ordem de id.

- **Condução:** `g * eficiência / max(grau A, grau B) * (vizinho - peça)`, só no canal que os dois sockets têm. `g`: Energia 0.40 (× 1.35 em participante de R03), Temperatura 0.30, Vibração 0.25, Umidade 0.25.
- **Distância:** entre as células mais próximas. `w = oclusão / (1 + λ * max(0, d - 1)²)` até 5 células; encostada = 1. Peça blindada ou isolante no caminho: oclusão 0.25.
- **Calor radiante** entre peças não ligadas: soma `0.10 * w * temp do vizinho`, se ele tiver |temp| ≥ 15.
- **O que o vizinho sente:** `valor * w`; nos conduzidos, o maior entre isso e `valor * eficiência` pela ligação. Energia e Vibração só por socket.
- **Gatilho:** ao menos uma condição da própria peça e uma de vizinho. Histerese de 3. O que a própria reação retirou não conta contra ela. A mesma reação só repete com peças totalmente diferentes: vale a que já estava ativa, depois a de menor id. A repetição vale metade.
- **Efeito:** o ganho vai para a participante com menor valor de base no sentido do ganho (empate divide); a redução vale em todas. R08 tira 25% da Fumaça; R09 tira 10% da Vibração; R15 não mexe em número.
- **Falhas com condição extra:**
  - R16 por solda torta: junta com energia entre duas peças que já são, de base, mornas (≥ 15) e geradoras (≥ 40).
  - R17: ligadas por socket, com `E` no lado energizado ou `F` no lado úmido.
  - R18: encostadas, nenhuma isolante.
  - R23: não vale se houver R13 ativa ou peça com Gravidade ≥ +15.
- **Instabilidade:** começa na maior volatilidade entre as peças fundidas. Por tick soma `1.4 * maior excesso + 14.5 por falha ativa + 1 por gambiarra`. Excesso = o que passa de `max(85, |base|)` em Temperatura, Energia, Gravidade, Radiação e Vibração.
- **Fim:** ≥ 100 funde. Variação < ε sem falha ativa é `ESTAVEL`. No tick 20, amplitude até 20 nos últimos 4 ticks e sem falha é `PULSANTE` (+15); senão, funde. R05, R13 e R14 aliviam 10, 20 e 15 só no fim, uma vez cada.
- **Qual falha vence:** R20 > R19 > R21 > R16 > R18 > R17 > R24 > R25 > R22 > R23. Sem falha ativa, pelo maior excesso: temp ou energia R16, gravidade R20, radiação R19, vibração R23; oscilação extrema, R23.
- **Junta:** torta vira 25% do fluxo de energia em calor nos dois lados; espanada soma 5 de Vibração e 5 de Barulho nos dois.

### Regras que faltavam na lista

- **Vetor final:** a mesma fórmula da criação que vira peça, sobre o estado final.
- **Peça ociosa:** fora de toda reação útil e sem eixo-chave da função em 40 ou mais, no sinal certo.
- **Quem funde:** as participantes das falhas ativas e as peças com excesso naquele tick. As outras se soltam inteiras.
- **Atributos da fundida:** 1 e 3 são o primeiro e o último da tabela da falha. O 2 é o maior valor de base entre as absorvidas, diferente dos dois, com +10% e teto suave. O sinal de R18 e R20 segue o maior das absorvidas.
- **Volatilidade:** R16 30 · R17 25 · R18 25 · R19 35 · R20 50 · R21 35 · R22 20 · R23 30 · R24 40 · R25 40.
- **Cicatriz visual:** R16, R22, R25 `VITRIFICADO` · R17, R24 `CRISTALIZADO` · R18, R23 `ESTILHACADO` · R19, R21 `MUTANTE` · R20 `COLAPSADO`.
- **Forma da criação ou da fundida:** metade da caixa, arredondada para cima, até 3×3, um socket por lado, com `E` se |Energia| ≥ 40 e `F` se Umidade ≥ 40. Valor-base = 85% da soma. Escola = a da peça absorvida mais cara.

### L4, L5, L6

**λ:** Umidade 0.65, Vivo 0.40.

| Conflito (conta uma vez) | Condição | Desconto |
|---|---|---|
| `CONF_UMID_ENER` | Umidade ≥ 40 ligada a Energia ≥ +40 | 0.18 |
| `CONF_GRAV_OPOSTA` | Gravidade ≥ +40 e ≤ -40 na montagem | 0.12 |
| `CONF_SIFAO_ENER` | Energia ≤ -75 ligada a Energia ≥ +40 | 0.12 |
| `CONF_VIVO_TEMP` | Vivo ≥ 40 ligado a \|Temperatura\| ≥ 75 | 0.12 |
| `CONF_FUM_BRILHO` | Fumaça ≥ 40 e Brilho ≥ 40, sem R15 nem R26 | 0.08 |
| `CONF_VIB_ENER` | Vibração ≥ 40 ligada a Energia ≥ +40 | 0.05 |

**R26 Fumaça em Órbita:** Gravidade ≥ +40 e Fumaça ≥ 35. Soma 15 de Fumaça, tag `ARTE_BIZARRA`, bônus 0.18. Nome "Orbitante" / "Orbiting", `orbital_lex`.

### L7. As 24 peças

Célula de 32×32. Todo socket passa calor e vibração; `E` passa energia, `F` passa fluido. `O00E` = lado oeste da célula (0,0), com energia. Todos bidirecionais no protótipo. A escola já está no catálogo.

| # | Valor | Forma | Sockets | Origem |
|---|---|---|---|---|
| 1 Cano | 60 | 2×1 | O00E L10F S00 | ORBITAL |
| 2 Célula | 140 | 1×1 | O00E L00E | SONDA |
| 3 Empunhadura | 25 | 1×2 | N00 L01 | PIRATA |
| 4 Bobina | 55 | 1×1 | O00E L00E | ORBITAL |
| 5 Antena | 45 | 1×2 | N00 S01E | CARGUEIRO |
| 6 Válvula de Áudio | 90 | 1×1 | O00E L00 S00 | ORBITAL |
| 7 Caixa-Preta | 120 | 1×1 | O00E S00E | SONDA |
| 8 Carcaça (`ISOLANTE`) | 30 | 2×2 | O00F L11F N10 S01 | PIRATA |
| 9 Serpentina | 80 | 2×1 | O00F L10F S00 | CORP |
| 10 Compressor | 50 | 2×2 | O01E L11F N00 | CARGUEIRO |
| 11 Estabilizador | 150 | 1×1 | O00E L00E S00 | CORP |
| 12 Bandeja | 25 | 2×1 | O00F L10F | PIRATA |
| 13 Rotor | 75 | 2×2 | S01E O00 L10 | CARGUEIRO |
| 14 Lâmpada UV | 110 | 1×1 | S00E O00 | COLONIA |
| 15 Bulbo | 65 | 1×1 | S00F N00 | COLONIA |
| 16 Tanque | 35 | 1×2 | N00F S01F | PIRATA |
| 17 Ventrículo | 130 | 2×2 | O00F L10F S01E | COLONIA |
| 18 Glândula | 120 | 1×1 | O00E L00E N00F | COLONIA |
| 19 Brânquia | 45 | 2×1 | O00F L10F N10 | CARGUEIRO |
| 20 Válvula de Alívio | 30 | 1×1 | O00F L00F | PIRATA |
| 21 Placa (`BLINDADO`) | 130 | 2×2 | O00 L10 N00 S11 | SONDA |
| 22 Fechadura | 110 | 2×2 | O00 L10E S01 | SONDA |
| 23 Núcleo | 220 | 1×1 | N00E S00E L00E O00E | SONDA |
| 24 Selo (`BLINDADO`) | 140 | 2×1 | O00 L10 S00E | CORP |

### L9. Defeitos

O efeito só mexe em atributo que a peça já tem. Só `GAMBIARRA` conta para "Pseudo" e "Remendado" no nome.

| Código | `defectId` | Peso | Efeito |
|---|---|---|---|
| 1 | `SOLDA_TORTA` | 0.06 | na junta |
| 2 | `PONTA_CHAMUSCADA` | 0.06 | Energia positiva × 0.9; negativa × 1.1 |
| 3 | `RISCO_LIXA` | 0.06 | só visual |
| 4 | `PARAFUSO_ESPANADO` | 0.08 | na junta |
| 5 | `RISCO_CORTE` | 0.08 | Fumaça e Umidade +10 |
| 6 | `MANCHA_TEMPERA` | 0.08 | Temperatura +10 |
| 7 | `VALVULA_EMPENADA` | 0.08 | Barulho +10 |
| 8 | `GAMBIARRA` | 0.12 | na junta |
| 9 | `CICATRIZ_NECROSADA` | 0.12 | Vivo × 0.7, Fedor +20 |

Em `dados.md`, `Peca.defeitos: DefectId[]` substitui `marcas_acabamento_herdadas`.

### L10. Ferramentas

| Tecla | Desmontar | Montar |
|---|---|---|
| `6` | Chave (parafusos e válvulas) | Chave (une com parafuso) |
| `7` | Polidor | Polidor |
| `8` | Cortador | Maçarico |
| `9` | Pinça (fios e núcleo) | Remendo (fita ou arame) |

Botão ou `M` troca só os espaços 8 e 9. `1` a `5` seguem na inspeção. Sem ferramenta, a mão pega, gira, encaixa e acalma peça viva; `Esc` volta para a mão.

### L17. Tela

Bancada de 8×6 blocos (256×192) em todo lugar. Isso muda o "~60% da área" de `mobile.md`.

- **Computador (480×270):** topo 24, bancada, barra 54; prateleira fixa à direita.
- **Deitado:** topo 24, bancada no centro, ferramentas nos cantos de baixo, prateleira em gaveta à direita.
- **Em pé:** topo 30, bancada 192, leitura e laudo 48, faixa de 2 linhas 68, barra 48. São 386 px, e a menor tela tem 426. Em 360 px de largura aparecem 7 colunas e a bancada rola 1.

### Propostas

- **P3, mudar:** nada de tabela inteira. O motor usa só `+ - × ÷`, iguais em todo navegador:
  - `tanh`: `y = clamp(x, -10, 10) / 32`; `t = y * (15 + y²) / (15 + 6y²)`; repete 5 vezes `t = 2t / (1 + t²)`.
  - Raiz por Newton, até 32 passos. Potência por multiplicação repetida.
- **P6, P8 e P9, aprovar** como estão, mais "Orbiting" no inglês.

## Passos

1. Copiar este plano para `docs/etapas/etapa1/plano.md`.
2. Criar `docs/etapas/etapa1/conferir.mjs`: Node puro, com `assert`, lendo as 24 peças do próprio `catalogo-pecas.md`. É a prova dos números e o gabarito da etapa 3, não código do jogo.
3. Passar os valores para as regras:
   - `motor/`: `avaliacao`, `avaliacao-exemplos`, `atributos-propagacao`, `reacoes-fusao`, `dados`, `nomes`
   - `conteudo/`: `catalogo-pecas` (com o resultado do motor ao lado da soma bruta), `clientes-compradores`
   - `bancada/`: `oficio`
   - `tecnico/`: `mobile` (3 esboços), `idiomas`, `prng-relogio`, `arquitetura`, `cartao` (tabela de `defectId`)
4. Em `divergencias.md`, fechar L1, L3 a L7, L17, P3, P6, P8, P9 e partes de L2, L9 e L10. Continuam abertos: o resto de L2, raridade, `craftingTier`, facções e biomas (L9), validade da gambiarra e pátio (L10).
5. Atualizar `PLANO.md` (etapa feita, 26 reações, teclas), `AGENTS.md` e as decisões em `visao.md`.

`docs/pesquisa/` e `docs/ideias/` não mudam. Nenhum commit sem você pedir.

## Conferência

- `node docs/etapas/etapa1/conferir.mjs` cobre tudo da tabela de simulação e mais: cada reação dispara e não dispara com peça sozinha; oclusão bloqueia R19; `3×80` dá 98.20, 99.59 e 99.63; trocar a ordem das peças dá resultado idêntico; 30 peças sem passar de 100.
- Se um valor quebrar algum caso, paro e aviso antes de mudar o número.
- Busca em `docs/regras/` não acha "n/d", "falta na fonte" nem "R01–R25" nos itens fechados, e nenhum link quebrou.

## O que você precisa saber

- **Montar ao acaso rende bem:** 3 peças sorteadas valem 1.9 × a soma dos valores-base na mediana (o plano anterior dizia 1.57, sem geometria real), e 19% fundem. O máximo visto foi 3.25. O lucro de verdade depende do preço da sucata, que ainda não existe (L11).
- **A volatilidade quase não muda a chance de fundir:** no máximo 3 pontos. Quem pesa é o atributo forte da peça fundida: montagens com ela fundem de 15% a 49% das vezes. A volatilidade aparece no mostrador e, quando houver clientes, no preço.
- **O "Canhão de Plasma" sai como gerador de energia**, e `PROPULSOR` quase não aparece, porque só duas peças têm gravidade negativa.
- **No caso do Reator, o tick bate, mas a temperatura final não** (43.6 em vez de 55.8): a condução é mais forte para o frio resfriar de verdade.
