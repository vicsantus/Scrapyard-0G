# Crises de Setor

Temporadas de 7 a 15 **dias de jogo** (1 dia = 1 turno, encerrado no botão "Fechar oficina"; nunca dias reais). Mudam a sucata que chega, os preços (-40% a +140% por perfil) e o risco na bancada. A mesma família de atributos nunca se repete em seguida.

Fases: `PRESSÁGIO` 2 dias → `ATIVA` 7 a 15 → `RESOLUÇÃO` → `RESSACA` 3 dias. Dois contadores aparecem no boletim de rádio: Índice de Estabilização e Índice de Especulação.

| Saída | Como | Efeito |
|---|---|---|
| **Estabilizar** | Entregar subsistemas de contenção a órgãos civis, com margem moderada | Encerra antes; reputação e licença permanentes no setor; lotes limpos com desconto; bancada mais barata no ciclo seguinte |
| **Lucrar** | Vender gambiarra e mercado negro | Ganho de 1.6× a 2.4×; a crise ganha 3 dias (até 15), a bancada fica mais perigosa e a ressaca traz fiscalização e destroços anômalos |
| **Ignorar** | Seguir com encomendas comuns | Sem multa nem derrota; passa sozinha e deixa escassez curta de uma família e sobra barata de outra |

```text
// Máquina de Estados (PRESSÁGIO 2d -> ATIVA 7..15d -> RESOLUÇÃO -> RESSACA 3d)
function evaluateCrisisTransition(crisis, playerSalesLog, sectorState) {
  for (const sale of playerSalesLog.sinceLastTick) {
    if (sale.buyerRole === "CONTENCAO" && satisfiesAll(sale.piece.attrs, crisis.stabilizeSpec)) {
      crisis.estabilizacaoPts += sale.complexityWeight;
    } else if (sale.buyerRole === "ESPECULADOR" && satisfiesAll(sale.piece.attrs, crisis.exploitSpec)) {
      crisis.especulacaoPts += sale.complexityWeight;
    }
  }

  if (crisis.estabilizacaoPts >= crisis.stabilizeTarget) {
    return resolveCrisis(crisis, "ESTABILIZADA", sectorState);
  }
  if (crisis.especulacaoPts >= crisis.exploitTarget && !crisis.extended) {
    crisis.durationDays = Math.min(15, crisis.durationDays + 3);
    crisis.extended = true;
  }
  if (crisis.elapsedDays >= crisis.durationDays) {
    const outcome = crisis.especulacaoPts >= crisis.exploitTarget ? "LUCRADA" : "IGNORADA";
    return resolveCrisis(crisis, outcome, sectorState);
  }
  return "ATIVA";
}
```

## As 10 crises

| # | Crise | Duração | Pool de sucata | Regra e perigo na bancada | Em alta | Estabilizar / Lucrar / Ignorar |
|---|---|---|---|---|---|---|
| 1 | Tempestade Solar Classe X | 9 d | +120% Bobinas, Reatores e Células Solares (Temp +15, Rad +20). | Desmontar Energia ≥50 gera +15% Calor residual; risco de curto se Temp ≥80. | Energia Alta + Baixa Radiação (+95%); Blindagens (+70%). | Est: -20% lotes energéticos · Luc: +180% caixa + ressaca radiativa · Ign: escassez leve de Energia (3 d). |
| 2 | Praga de Musgo-Fúngico | 12 d | 45% dos lotes trazem esporos (Vivo +25, Umid +20, Fedor +20). | Contágio: peças vizinhas sem selo ganham +5 Umidade/dia. | Purificadores (Vivo ≥50, Fedor ≤15) (+110%). | Est: lotes higienizados · Luc: +210% bio-contrabando + Quarentena · Ign: fungos baratos para Bio-Combustão. |
| 3 | Bloqueio Alfandegário | 10 d | -40% sucata civil; +150% caixas sem etiqueta e peças militares. | Inspeção aleatória rejeita criações com Fumaça ≥60 em clientes oficiais. | Peças furtivas (Brilho ≤15, Barulho ≤15) (+125%). | Est: licença alfandegária (-15% taxa) · Luc: +190% mercado negro + fiscalização · Ign: retorno gradual da rota. |
| 4 | Ressonância de Detritos | 8 d | +130% Giroscópios e Motores (Grav +20, Vibr +25, Bar +20). | Microtremores estreitam em -20% a tolerância de encaixe manual. | Amortecedores Eddy (Grav ≥65, Vibr ≤15) (+120%). | Est: estabiliza órbita (+precisão) · Luc: +170% armas sônicas + vibração extra · Ign: sucata gravitacional barata. |
| 5 | Apagão da Rede Orbital | 14 d | Baterias chegam drenadas (Energia -20); escassez de holofotes. | Custo elétrico da oficina +100% e bancada escura (salvo Vitrine Energia/Brilho). | Geradores frios e luminosos (Energia ≥70, Brilho ≥60) (+130%). | Est: tarifa -40% (10 d) · Luc: +165% gambiarras + clientes furiosos retornando · Ign: rede restaura no dia 14. |
| 6 | Vazamento Criogênico | 11 d | +140% Condensadores e Válvulas (Temp -25, Umid +30, Fum +15). | Fusões termo-criogênicas disparam com limiar reduzido (Temp ≥40 já funde). | Aquecedores secos (Temp ≥65, Umid ≤15) (+115%). | Est: bônus de estoque criogênico · Luc: +175% vendas emergenciais + gelo nos lotes · Ign: sobra de condensadores. |
| 7 | Pulso EMP Recorrente | 7 d | +110% Ímãs e Bobinas (Mag +30, Energia -15, Rad +10). | A cada 2 turnos, pulso drena 10 pts de Energia em peças não blindadas. | Isoladores magnéticos (Mag ≥70, Rad ≤15) (+105%). | Est: escudo EMP na oficina (7 d) · Luc: +160% sucata militar queimada · Ign: desmagnetização rápida pós-crise. |
| 8 | Quarentena Necrótica | 15 d | +150% Colmeias e restos orgânicos (Vivo +20, Rad +25, Fedor +30). | Peças Vivo + Rad na bancada mutam 2× mais rápido; clientes civis -50%. | Quitina Radiotrófica (Vivo ≥60, Rad ≤10) (+140%). | Est: patente médica (+Reputação alta) · Luc: +240% colecionadores sombrios · Ign: abundância de restos orgânicos. |
| 9 | Greve dos Estivadores Sônicos | 10 d | Lotes chegam com +2 peças extras porém barulhentas (Bar +30, Vibr +20). | Excesso de Barulho ≥75 reduz paciência de negociação no balcão. | Motores silenciosos (Energia ≥60, Barulho ≤15) (+110%). | Est: frete grátis de entregas (6 d) · Luc: +155% furadores de greve + multas leves · Ign: lotes menores por 3 dias. |
| 10 | Febre de Sucata Antiga | 13 d | +80% chance de pistas de Relíquia e peças com linhagem ≥2 donos. | Clientes recusam montagens simples D0; exigem ao menos 1 fusão anômala. | Composições recursivas D2+ com linhagem longa (+135%). | Est: curadoria de museu (revela 1 pista de Relíquia) · Luc: +200% bolha especulativa + queda de 20% após · Ign: mercado normaliza. |

## Detalhe das 3 crises de referência

| Crise | Presságio, pool e risco | Estabilizar | Lucrar | Ignorar |
|---|---|---|---|---|
| Tempestade Solar Classe X (9 dias · Temperatura, Radiação, Energia) | Estática no rádio; +120% bobinas/células fritas; desmontar Energia ≥50 adiciona +15% Calor residual; peças limpas (Rad ≤10, Energia ≥60) sobem +95%. | Entregar 3 dissipadores/escudos à Defesa Orbital: encerra no dia 6–7, -20% no custo de lotes energéticos por 5 dias e +15 Reputação. | Vender capacitores superaquecidos a piratas (+180% caixa); crise sobe a 12 dias e gera ressaca "Chuva de Satélites" (alto risco, muitas fusões radiotróficas). | Passa no dia 9; ressaca de 3 dias reduz 25% a oferta de Energia mas barateia blindagens de Bismuto em 30%. |
| Praga de Musgo-Fúngico (12 dias · Vivo, Umidade, Fedor) | Manchas verdes na borda da doca; 45% dos contêineres chegam com esporos (Vivo +25, Umid +20, Fedor +20); contágio de +5 Umidade/dia entre peças vizinhas; purificadores pagam +110%. | Entregar 4 unidades fotossintéticas à Autoridade Portuária: limpa as docas, libera lotes higienizados e zera contágio no ciclo seguinte. | Vender colônias malcheirosas a contrabandistas (+210% caixa); crise chega a 15 dias e dispara "Quarentena Cinza" (somem clientes corporativos, sobem xenocolecionadores). | Regride no dia 12; excesso de filtros entupidos e fungos secos barateia matérias-primas para Bio-Combustão. |
| Apagão da Rede Orbital (14 dias · Energia, Brilho, Temperatura) | Lâmpadas da oficina piscam; custo elétrico da bancada dobra (+100%) salvo compensação pela Vitrine; baterias chegam drenadas (Energia -20); geradores frios e holofotes pagam +130%. | Conectar 3 núcleos vitrificados frios à subestação: restaura a rede com tarifa -40% por 10 dias e abre Megaprojeto prioritário. | Vender gambiarras quentes e barulhentas aos moradores (+165% caixa); gera fila garantida de 2–3 clientes retornando furiosos com anomalias fundidas inéditas. | Rede volta no dia 14 sem multas; oficina apenas enfrenta tarifas maiores e baixa visibilidade caso não possua Brilho na Vitrine. |

Faltam na fonte: `stabilizeTarget`, `exploitTarget`, `complexityWeight` e as especificações de contenção e exploração das outras 7 crises.

---
Origem: [crises](../../pesquisa/3-retencao/1-metas-procedurais.md) · [tabelas](../../pesquisa/3-retencao/4.2-crises-e-setores.md)
