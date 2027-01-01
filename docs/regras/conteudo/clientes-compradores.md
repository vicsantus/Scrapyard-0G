# Clientes do balcão e compradores do motor

São duas listas diferentes nas fontes. Os **8 clientes** têm personalidade e trazem sucata; os **5 perfis** têm os números da fórmula de preço. Nenhuma fonte liga uma à outra: a ligação abaixo foi aprovada por Victor em 30/12/2026. Hoje são 8 clientes. Victor decidiu em 01/01/2027 chegar a **20**, com 3 novos em cada lote de objetos; os propostos estão no [fim](#os-12-clientes-que-faltam-proposta).

## Os 8 clientes do balcão

| # | Cliente | Traz | Valoriza | Defeito que tolera ou paga mais | No balcão |
|---|---|---|---|---|---|
| 1 | Caminhoneiro Orbital Atrasado | Industrial Humano gasto (geladeiras, geradores, rádios de carga). | Energia (+), Temperatura estável, baixo peso (Gravidade ≤ 0). | Tolera solda torta, risco de corte e fita isolante (gambiarra) desde que funcione; rejeita Barulho/Vibração extremos na cabine. | Pressa alta (paciência cai rápido se você demorar na lupa); paga bônus de urgência (+15%); se a gambiarra falhar na rota, volta furioso exigindo conserto grátis. |
| 2 | Colecionadora Purista de Relíquias | Relíquia Ancestral selada e peças de Alta Tech intactas. | Brilho, Gravidade extrema, integridade histórica (sem cicatrizes). | Paga mais caro por pátina original preservada (polimento parcial controlado); recusa qualquer parafuso espanado, fita ou risco de lixa. | Rígida na barganha (teto alto ~140%, mas cede 0% na negociação — estilo aventureiros de Recettear); retorna com encomendas de conjuntos completos se impressionada. |
| 3 | Contrabandista Pirata Nervoso | Sucata Pirata com fundos falsos, peças roubadas camufladas e armadilhas. | Energia alta (+), Barulho baixo (<25 para furtividade), Gravidade negativa. | Paga mais caro por marcas de número de série raspado e emendas discretas com fita que escondam origem corporativa. | Blefa muito sobre procedência e apressa a venda olhando para a porta; aceitar carga "quente" eleva suspeita fiscal, mas fidelizá-lo abre acesso ao mercado negro de módulos alienígenas. |
| 4 | Bio-Cultivadora de Estação Agrícola | Drones agrícolas e módulos de Biotecnologia Orgânica adoecidos. | Vivo alto (≥60), Umidade alta, Brilho UV (≥60). | Paga mais caro por Fedor alto e colônias de fungo/bolor intactas (vê como biomassa fértil); detesta queimaduras térmicas em peças vivas. | Paciente e ética: quase não blefa; se você avisá-la honestamente sobre um organismo dormente valioso na sucata dela, volta dias depois trazendo glândulas raras com desconto. |
| 5 | Inspetor da Fiscalização Portuária | Lotes apreendidos de origem mista (ocasionalmente inclui "iscas" rastreadas). | Radiação 0, conformidade industrial (sem peças roubadas ou armadilhas). | Tolerância zero a séries raspadas, vazamentos radioativos e contrabando; tolera desgaste normal de uso industrial. | Testa sua integridade: monitora riqueza repentina e peças expostas no balcão (ecoando auditorias de Papers, Please); denunciar itens roubados baixa o "calor" e garante licenças. |
| 6 | Sucateiro Novato Ingênuo | Pilhas aleatórias de lixo orbital — frequentemente contendo tesouros ocultos que ele desconhece. | Qualquer engenhoca funcional barata (Energia + moderada, baixo risco). | Tolera quase tudo (não distingue solda torta de solda limpa), mas se assusta e recusa Radiação ou Vivo acima de 50. | Dilema moral puro: aceita ofertas baixas sem perceber o tesouro oculto. Avisá-lo reduz lucro hoje, mas o transforma num garimpeiro aliado fiel; enganá-lo faz ele aprender e voltar hostil ou espalhar má fama. |
| 7 | Cientista Excêntrico de Borda | Alta Tecnologia Alienígena instável e Relíquias perigosas. | Radiação alta (≥60), Gravidade extrema (±70), Vibração e anomalias raras. | Paga prêmio extra (+30%) por anomalias instáveis, IAs presas ativas e marcas de arco elétrico/mutação que assustam outros clientes (ecoando Dredge). | Imprevisível (variância alta ±8% no preço, como o Old Man de Recettear); paga fortunas por combinações bizarras e retorna propondo encomendas experimentais. |
| 8 | Revendedor Rival / Falsificador | Réplicas maquiadas, sucata adulterada e peças com defeitos escondidos sob tinta fresca. | Magnetismo alto, Temperatura estável e peças limpas fáceis de revender. | Tolera remendos internos invisíveis, mas exige exterior impecável (sem risco visível) para passar adiante. | Barganha agressiva e cínica: começa pedindo preços absurdos e testa se você pula a lupa/balança; se você expor uma falsificação com provas, ele respeita sua técnica e passa a oferecer lotes genuínos de alto giro. |

## No balcão

Fechado na etapa 7. No código: `src/engine/content/clients.ts` (números), `sim/counter.ts` e `sim/day.ts` (regras).

- **Dia:** três visitas, na ordem compra, vende, compra, sem repetir cliente. Com a [nave consertada](../metas/megaprojetos.md), vem mais um comprador no fim. O sino chama cada uma. No Dia 1 vem só o Contrabandista, comprando.
- **Uma coisa por visita:** fechou, vai embora.
- **No pátio:** o sino fica no mundo, em cima do balcão, e o cliente vem andando da Doca ([ferro-velho.md](../mundo/ferro-velho.md)).
- **O que trazem:** só objeto já liberado. Metade vem com segredo. O pedido é 1.1 × a soma dos valores-base, ±10%, e ninguém paga mais do que ele.
- **Barganha:** o jogador propõe o valor, e o cliente responde com uma de 4 expressões, uma fala e a voz dele. Cada um tem 10 falas, porque reage diferente ao comprar e ao vender. Até 3 ofertas. A cada recusa ele cede um pouco. Referência: [figura do Recettear](../../pesquisa/2-bancada/1.1-benchmarks.md).
- **Paciência:** cada ferramenta (uma vez por objeto) e cada oferta gastam um ponto; oferta absurda, dois. O último ponto é das ofertas: a ferramenta é recusada. O relógio não conta. Há opção de desligar, e aí só valem as 3 ofertas.
- **Dívida:** a luz custa 40 créditos por dia. O que falta vira dívida, e metade de cada venda a paga. Sem objeto, sem criação, com menos de 4 peças (ou só peças que juntas valem menos de 150 créditos) e sem dinheiro para a Pistola mais barata, chega um lote grátis e sem segredo do programa de reciclagem.

| Expressão | Vendendo a ele | Comprando dele |
|---|---|---|
| Olhos brilhando | abaixo de 90% do limite: fechou, e dava para pedir mais | mais de 10% acima do mínimo |
| Sorriso | até o limite: fechou | do mínimo para cima: fechou |
| Suspiro | até 15% acima | até 15% abaixo |
| Raiva | mais que isso | menos que isso |

**Limite** de quem compra: preço do motor com o perfil dele × "paga até" × (1 + o que já cedeu). O Cientista varia ±8%, sorteado com a visita, e paga 30% a mais por peça fundida ou por criação que leva uma. **Mínimo** de quem vende: pedido × (0.95 - o que já cedeu). **Objeto fechado** vale 0.6 × a soma dos valores-base × "paga até", e não satura o mercado.

| Cliente | Paga até | Cede (2ª, 3ª oferta) | Paciência | Traz | Recusa |
|---|---|---|---|---|---|
| Caminhoneiro | 1.00 | 4%, 2% | 3 | 2, 3 | Barulho ou Vibração ≥ 85 |
| Colecionadora | 1.20 | 0%, 0% | 4 | 6 | qualquer defeito; objeto fechado com marca |
| Contrabandista | 1.00 | 5%, 5% | 3 | 1, 4 | |
| Bio-Cultivadora | 0.95 | 5%, 3% | 7 | 4, 5 | Bomba |
| Inspetor | 1.00 | 3%, 0% | 5 | todos | Radiação ≥ 15; Bomba |
| Novato | 0.90 | 10%, 10% | 6 | todos | Radiação ou Vivo > 50; Bomba |
| Cientista | 1.05 | 5%, 0% | 5 | 5, 6 | |
| Revendedor | 0.95 | 0%, 10% | 5 | 1, 2, 3 | |

A recusa lê os 12 atributos do laudo, e não os 3 que ficam na peça guardada: senão mudaria em 30% das criações. Peça sem laudo conta como uma montagem de uma peça só, com a regra normal de peça ociosa: das 24, 8 não fazem nada sozinhas e valem metade.

## De cliente para perfil de preço

Os pesos e gostos à parte dão um nicho a cada um. Sem eles, em criações limpas, a Colecionadora era a melhor em 44% e o Cientista em nenhuma, e o Caminhoneiro empatava com o Inspetor. `npm run economia` cobra que cada um seja o melhor em 5% a 35%, nas limpas e no misto.

| Cliente | Perfil | Diferenças |
|---|---|---|
| Caminhoneiro | Engenheiro | `s_defeito` 0, `s_limpo` 0 · Refrigeração 1.05, Iluminação 1.50, Sucata 1.35 |
| Colecionadora Purista | Colecionador | `s_defeito` 1.30, `s_limpo` 1, `w_instab` 0 · Brilho 0.80, Vivo 0.30, Radiação 0.20 · Iluminação 0.75, Música 1.00, Arte 1.25 |
| Contrabandista | Pirata | Barulho -0.40 |
| Bio-Cultivadora | Bio-Contrabandista | `w_instab` 0 |
| Inspetor | Engenheiro | `s_limpo` 2.50 · Refrigeração 0.95, Iluminação 1.20, Gerador 1.50, Propulsor 1.35, Música 1.55, Sucata 1.10 |
| Novato | Fazendeiro | `s_defeito` 0 |
| Cientista | Colecionador | `w_instab` 0.90, `s_limpo` 0 · Radiação 0.90, Gravidade 0.80, Vibração 0.60 · Refrigeração 0.55, Iluminação 0.65, Gerador 0.55, Propulsor 0.60, Bomba 1.20 |
| Revendedor | Engenheiro | `s_limpo` 2 · Magnetismo 0.90 · Refrigeração 1.00, Iluminação 1.25, Bomba 0.90 |

## Os 5 perfis de preço

Preferência por atributo (`pref_atributos`, -1 a +1), usada em `m_cli` ([avaliação](../motor/avaliacao.md)):

| Atributo | Fazendeiro de Domo | Engenheiro Orbital | Pirata Espacial | Colecionador de Anomalias | Bio-Contrabandista |
|---|---|---|---|---|---|
| Temperatura | -0.40 | -0.30 | +0.45 | 0.00 | +0.15 |
| Energia | +0.35 | +0.60 | +0.45 | +0.10 | +0.20 |
| Gravidade | 0.00 | -0.35 | -0.45 | +0.50 | +0.10 |
| Radiação | -0.95 | -0.30 | +0.65 | +0.55 | +0.75 |
| Umidade | +0.65 | -0.35 | -0.35 | +0.10 | +0.50 |
| Fumaça | -0.65 | -0.70 | +0.25 | +0.30 | +0.25 |
| Barulho | -0.45 | -0.55 | +0.40 | +0.25 | -0.10 |
| Brilho | +0.30 | +0.25 | +0.10 | +0.55 | +0.35 |
| Magnetismo | 0.00 | +0.55 | +0.45 | +0.35 | 0.00 |
| Vibração | -0.35 | -0.60 | +0.35 | +0.25 | +0.10 |
| Fedor | -0.70 | -0.80 | +0.15 | +0.25 | +0.65 |
| Vivo | +0.50 | -0.55 | -0.10 | +0.75 | +0.85 |

Gravidade negativa favorece empuxo; positiva, atração. Com Radiação ≥ 75, soma ainda `0.30 * pref[radiacao]` ao alinhamento.

| Parâmetro | Fazendeiro | Engenheiro | Pirata | Colecionador | Bio-Contrab. |
|---|---|---|---|---|---|
| `w_instab` | -0.70 | -0.80 | +0.50 | +0.35 | +0.30 |
| `s_defeito` (> 0 pune, < 0 premia) | +1.10 | +1.30 | -0.45 | -0.60 | -0.30 |
| `s_limpo` | 1.00 † | 1.50 | 0.00 | 0.25 | 0.25 |
| `w_linhagem_extra` | 0.05 † | 0.10 † | 0.10 † | 0.55 | 0.35 † |

`peso_funcao`. Os 8 com † ou vindos da fonte são de antes; os outros 32 e a coluna Sucata saíram da simulação da etapa 7; a coluna Bomba, da 7D. Iguais em `conferir.mjs`.

| Perfil | Refrig. | Ilum. | Gerador | Propulsor | Música | Arma | Biocultivo | Arte | Sucata | Bomba |
|---|---|---|---|---|---|---|---|---|---|---|
| Fazendeiro | 1.30 † | 1.15 † | 1.10 | 0.90 | 0.85 | 0.55 | 1.30 | 0.75 | 1.15 | 0.50 |
| Engenheiro | 1.15 | 1.30 | 1.35 † | 1.50 | 1.05 | 0.95 | 0.80 | 0.75 | 1.20 | 0.70 |
| Pirata | 0.85 | 0.95 | 0.75 | 0.75 | 1.45 | 1.40 | 0.75 | 0.85 | 0.75 | 1.60 |
| Colecionador | 0.75 | 0.80 | 0.65 | 0.75 | 1.20 † | 0.75 | 0.80 | 1.45 † | 0.60 | 0.80 |
| Bio-Contrabandista | 0.95 | 1.05 | 0.80 | 0.75 | 0.70 | 0.90 | 1.35 † | 0.95 | 0.70 | 0.50 |

† Deduzido dos 10 exemplos numéricos do dossiê 1, supondo valores em passos de 0.05. Não está escrito na fonte, mas reproduz os preços publicados.

Efeito de um defeito: uma solda torta (`q_acab` 0.94) dá ao Pirata `m_acab` 1.027 e ao Engenheiro 0.922.

## Os 12 clientes que faltam (PROPOSTA)

Entram 3 por lote, nas etapas 9, 11, 13 e 16. Nomes, gostos e perfis são sugestão; os números saem de simulação na etapa de cada um.

| Lote | Cliente | Perfil de preço mais perto | Procura | No balcão |
|---|---|---|---|---|
| A | Mineradora de Gelo | Engenheiro | calor forte, qualquer tecnologia | tolera todo defeito, e nunca entende a piada |
| A | Cozinheiro de Cargueiro | Fazendeiro | frio ou calor estáveis, sem Radiação | julga pelo cheiro, e às vezes gosta do que fede |
| A | Colona Recém-Chegada | Fazendeiro | refrigeração e luz baratas | tem pouco dinheiro, e volta para contar se funcionou |
| B | Mecânica de Corrida | Pirata | Energia, Vibração e empuxo | quer para ontem, e paga por risco |
| B | Médica de Estação | Bio-Contrabandista | Vivo limpo, tecnologia alta | recusa gambiarra e Radiação |
| B | Mascate de Brinquedos | Colecionador | Brilho e Barulho leves | compra barato e em quantidade; recusa Bomba |
| C | Piloto de Resgate | Engenheiro | luz e alarme que não falham | só solda limpa, e paga acima por isso |
| C | Androide Aposentado | Engenheiro | tecnologia alta, pouco Magnetismo | diz o preço exato que aceita, uma vez só |
| C | Monja da Ordem Muda | Colecionador | Gravidade, sem Barulho nem Brilho | não fala: só a cara responde |
| D | Artista de Solda | Colecionador | peça fundida, cicatriz e solda torta | paga pelo erro bonito |
| D | Arqueólogo de Naves | Colecionador | relíquia, fragmento e linhagem longa | conta a história do que leva |
| D | Leiloeira de Contêiner | Engenheiro | lote fechado, sem abrir | traz os leilões, e blefa |

**Equilíbrio:** com 8 clientes vale a regra de hoje, cada um o melhor comprador em 5% a 35% das criações. Com 20 ela não cabe, porque a média já é 5%: a proposta é de 1% a 20%.

**Bomba:** os pesos e as recusas dos 8 de hoje estão nas tabelas acima. Dos 12 propostos, cada um ganha o seu quando entrar.

---
Origem: [8 clientes](../../pesquisa/2-bancada/4.3-clientes.md) · [matriz de compradores](../../pesquisa/1-motor/3-avaliacao-e-nomes.md)
