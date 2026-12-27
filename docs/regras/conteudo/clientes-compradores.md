# Clientes do balcão e compradores do motor

São duas listas diferentes nas fontes. Os **8 clientes** têm personalidade e trazem sucata; os **5 perfis** têm os números da fórmula de preço. Nenhuma fonte liga uma à outra: a ligação sugerida está em [divergencias.md](../divergencias.md) como proposta.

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

Barganha: cada cliente combina preço inicial, variância e quanto cede por rodada. Referência com números: [figura do Recettear](../../pesquisa/2-bancada/1.1-benchmarks.md).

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
| `s_limpo` | 1.00 † | 1.50 | 0.00 | 0.25 | falta |
| `w_linhagem_extra` | 0.05 † | 0.10 † | 0.10 † | 0.55 | 0.35 † |

`peso_funcao` conhecido (faltam os outros 32 dos 40):

| Perfil | Pesos |
|---|---|
| Fazendeiro | REFRIGERACAO 1.30 † · ILUMINACAO 1.15 † · ARMA_IMPROVISADA 0.55 |
| Engenheiro | GERADOR_ENERGIA 1.35 † |
| Pirata | ARMA_IMPROVISADA 1.40 |
| Colecionador | ARTE_BIZARRA 1.45 † · MUSICA_ALERTA 1.20 † |
| Bio-Contrabandista | BIOCULTIVO_SUPORTE 1.35 † |

† Deduzido dos 10 exemplos numéricos do dossiê 1, supondo valores em passos de 0.05. Não está escrito na fonte, mas reproduz os preços publicados.

Efeito de um defeito: uma solda torta (`q_acab` 0.94) dá ao Pirata `m_acab` 1.027 e ao Engenheiro 0.922.

---
Origem: [8 clientes](../../pesquisa/2-bancada/4.3-clientes.md) · [matriz de compradores](../../pesquisa/1-motor/3-avaliacao-e-nomes.md)
