# Megaprojetos em Árvore

Encomendas de 3 a 6 dias de jogo (4 a 8 sessões curtas), com 3 a 5 subsistemas entregues aos poucos e presos a uma estrutura-mãe.

- Subsistemas por setor: 3 em S1–S2, 4 em S3–S5, 5 em S6–S8.
- Cada subsistema pede atributos que se contrariam na sucata bruta (ex.: Energia ≥ 75 com Temperatura ≤ 20). Nenhuma peça bruta resolve: é preciso fundir de propósito, em cadeia (D1 a D3).
- Cada árvore tem um tema (farol criogênico, sonda furtiva, arca de quarentena).

**Primeira versão na etapa 7B**, com o nome de encomenda: 3 módulos de duas exigências, com as 24 peças de hoje e sem exigir fusão. As de 4 e 5 módulos, com fusão em cadeia, ficam na 11 ([plano final](../../PLANO-FINAL.md)).

## Por que o contrato sempre tem solução (Witness-First)

Sortear limites às cegas dá 87.0% de contratos impossíveis. O gerador faz o contrário: escolhe uma anomalia que **já é alcançável** e tira as exigências dela.

1. Expande o pool do setor até D1 e uma amostra de D2; escolhe a testemunha e seu par mais antagônico.
2. **Folga:** piso exigido -10, teto +8. Dá em média 5.2 rotas por subsistema.
3. **Não trivial:** descarta se uma peça bruta sozinha resolve; exige pelo menos 2 soluções anômalas.
4. Falhou em 24 tentativas: `relaxSlackFallback`. Sobra 0.4% de casos restritos, resolvidos com reroll determinístico.

Resultado em 500 árvores de 4 subsistemas: 99.6% solucionáveis (98.2% com ≥ 2 soluções em ≥ 3 subsistemas; 81.4% exigem ≥ 2 fusões).

```text
// Pseudocódigo Determinístico (Int32) — Gerador Witness-First de Megaprojetos em Árvore
function generateMegaproject(sectorState, rngInt) {
  const maxDepth = sectorState.maxRecursionDepth; // D2 a D5
  const rawPool = getSectorScrapArchetypes(sectorState.id); // 10–14 arquétipos base

  // 1. Expandir catálogo alcançável de fusões anômalas (D1 e amostra D2)
  const anomalies = expandReachableAnomalies(rawPool, Math.min(maxDepth, 2));

  // 2. Selecionar arquétipo narrativo-funcional e quantidade de subsistemas (3 a 5)
  const blueprint = pickBlueprint(sectorState.id, rngInt);
  const subCount = sectorState.id <= 2 ? 3 : (sectorState.id <= 5 ? 4 : 5);
  const subsystems = [];
  const usedPairs = new Set();

  for (let s = 0; s < subCount; s++) {
    let chosen = null;

    for (let attempt = 0; attempt < 24; attempt++) {
      const witness = pickWeighted(anomalies, blueprint.preferredTags, rngInt);
      const pair = bestAntagonisticPair(witness.attrs, usedPairs);
      if (!pair) continue;

      // 3. Aplicar Folga Calibrada (Slack) para manter engenharia aberta
      const minHi = clamp(witness.attrs[pair.hi] - 10, 45, 90);
      const maxLo = clamp(witness.attrs[pair.lo] + 8, 5, 30);
      const rules = [
        { attr: pair.hi, op: ">=", value: minHi },
        { attr: pair.lo, op: "<=", value: maxLo }
      ];

      // Terceiro atributo auxiliar (garantidamente satisfeito pela testemunha)
      const aux = pickAuxiliaryAttr(witness.attrs, pair, rngInt);
      if (aux) {
        rules.push(aux.high
          ? { attr: aux.id, op: ">=", value: Math.max(35, witness.attrs[aux.id] - 10) }
          : { attr: aux.id, op: "<=", value: Math.min(45, witness.attrs[aux.id] + 8) }
        );
      }

      // 4. Validador de Solvabilidade e Não-Trivialidade
      const rawSolutions = rawPool.filter(p => satisfiesAll(p.attrs, rules));
      const anomSolutions = anomalies.filter(p => satisfiesAll(p.attrs, rules));

      if (anomSolutions.length >= 2 && rawSolutions.length === 0) {
        chosen = {
          id: `SUB-${s + 1}`,
          rules,
          witnessPath: witness.recipeHint,
          validRoutesCount: anomSolutions.length
        };
        usedPairs.add(`${pair.hi}:${pair.lo}`);
        break;
      }
    }

    subsystems.push(chosen || relaxSlackFallback(anomalies, rawPool, rngInt));
  }

  return {
    id: hashProjectId(blueprint, subsystems),
    title: blueprint.title,
    subsystems,
    rewardCredits: calcMegaprojectPayout(subsystems, sectorState.profitMult),
    rewardBlueprintUnlock: blueprint.unlockReward
  };
}
```

## 3 exemplos

| Projeto | Subsistemas | Rota testemunha | Recompensa |
|---|---|---|---|
| MP-1: Farol-Santuário Criogênico (Ordem dos Faroleiros · 4 subsistemas · S2–S3) | Sub-1 (Núcleo Frio): Energia ≥75, Temperatura ≤20, Fumaça ≤45. <br> Sub-2 (Casulo Bio-Blindado): Vivo ≥65, Radiação ≤8, Umidade ≥45. <br> Sub-3 (Emissor Fotônico): Brilho ≥80, Temperatura ≤25, Fumaça ≤15. <br> Sub-4 (Âncora Mag-Estável): Gravidade ≥60, Vibração ≤18, Barulho ≤18. | Sub-1: Choque Termo-Criogênico (Reator + Condensador → E:84, T:14, Fu:38). <br> Sub-2: Quitina Radiotrófica (Bio-Tanque + Bateria Iodo → Vi:76, R:4, U:54). <br> Sub-3: Lente de Singularidade + Filtro de Esporos (Br:88, T:19, Fu:10). <br> Sub-4: Amortecimento de Eddy (Giroscópio + Ímã Industrial → G:68, Vb:11, Ba:12). | 6800 Cr + 5.º slot da Vitrine Funcional + acesso a lotes do Consórcio de Faróis. |
| MP-2: Escuta Gravitacional Furtiva (Observatório Clandestino · 4 subsistemas · S4–S6) | Sub-1 (Pêndulo de Massa Muda): Gravidade ≥75, Barulho ≤12, Vibração ≤15. <br> Sub-2 (Captador Escuro): Magnetismo ≥80, Brilho ≤10, Temperatura ≤30. <br> Sub-3 (Membrana Viva Inodora): Vivo ≥55, Fedor ≤20, Barulho ≤15. <br> Sub-4 (Capacitor Furtivo): Energia ≥70, Brilho ≤15, Radiação ≤10. | Sub-1: Suspensor de Eddy D2 + Blindagem de Bismuto (G:82, Ba:8, Vb:10). <br> Sub-2: Bobina Queimada + Supressão Criogênica + Blindagem (M:86, Br:6, T:22). <br> Sub-3: Pulmão Fotossintético (Colmeia + Válvula Vapor → Vi:64, Fe:15, Ba:9). <br> Sub-4: Núcleo Vitrificado Frio blindado (E:78, Br:11, R:7). | 19400 Cr + Osciloscópio Espectral Nível 2 (realça frequências de Relíquias). |
| MP-3: Arca Simbiótica de Quarentena (Instituto Xenobiológico · 5 subsistemas · S6–S8) | Sub-1 (Pulmão Purificador): Vivo ≥70, Fumaça ≤12, Fedor ≤22. <br> Sub-2 (Escudo Orgânico): Vivo ≥60, Radiação ≤5, Brilho ≥40. <br> Sub-3 (Bomba Térmico-Úmida): Umidade ≥75, Temperatura ≥50, Fumaça ≤25. <br> Sub-4 (Estabilizador Zero-G): Gravidade ≥65, Vibração ≤15, Magnetismo ≥45. <br> Sub-5 (Célula Vital Perpétua): Energia ≥80, Temperatura ≤22, Vivo ≥45. | Sub-1: Pulmão Fotossintético Anômalo (Vi:79, Fu:8, Fe:16). <br> Sub-2: Quitina Radiotrófica D2 (Vi:72, R:3, Br:52). <br> Sub-3: Condensador + Válvula + Pulmão D1 (U:83, T:58, Fu:18). <br> Sub-4: Suspensor de Eddy (G:74, Vb:10, M:55). <br> Sub-5: Fusão D2 Núcleo Vitrificado Frio + Colônia Bio-Tanque (E:88, T:15, Vi:52). | 64500 Cr + Chave de Fiação Alienígena (revela 3 glifos raros) + Selo de Mecenas. |

Siglas: E Energia, T Temperatura, Fu Fumaça, Vi Vivo, R Radiação, U Umidade, Br Brilho, G Gravidade, Vb Vibração, Ba Barulho, M Magnetismo, Fe Fedor.

**Atenção:** as fusões citadas nas rotas (Choque Termo-Criogênico, Quitina Radiotrófica, Amortecimento de Eddy, Pulmão Fotossintético, Núcleo Vitrificado Frio, Lente de Singularidade) não existem no catálogo R01–R26 do motor. Os números servem de alvo; as receitas ainda precisam ser criadas ([divergencias.md](../divergencias.md)).

---
Origem: [metas](../../pesquisa/3-retencao/1-metas-procedurais.md) · [geradores](../../pesquisa/3-retencao/4.1-geradores.md)
