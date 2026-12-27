# Relíquias Fragmentadas

Artefato lendário partido em 4 a 6 fragmentos escondidos em sucata comum, ao longo de semanas. Sem borda dourada nem aviso: só a inspeção revela.

- Cada relíquia tem biografia gerada e uma **tríade de assinaturas** (parafuso, som, solda) igual em todos os fragmentos.
- Chance de aparecer por lote: 14% + 8% por lote sem pista. A fonte garante 100% até o 12º lote.

## Nunca se perde um fragmento

1. **Vendeu agora:** desfaz pelo mesmo valor enquanto o comprador estiver na fila.
2. **Vendeu antes:** 2 a 4 turnos depois (3 no código), "O Corvo da Doca" avisa no boletim e revende por **1.35×** o preço da venda, ou troca por criação equivalente.
3. **Fundiu:** vira traço recessivo na linhagem, recuperável por desmontagem fina ou fusão reversa. **Jogou fora:** volta ao pool do setor.

```text
// Injeção Camuflada com Pity Timer e Protocolo de Recuperação de 3 Camadas
function maybeInjectRelicFragment(lotPieces, relicState, rngInt) {
  const missing = relicState.fragments.filter(f => f.status === "UNSEEN" || f.status === "REINJECT");
  if (missing.length === 0) return lotPieces;

  // Probabilidade em milésimos (0..1000): 14% base + 8% por lote sem pista -> 100% até o 12.º lote
  const chancePermille = Math.min(1000, 140 + (relicState.lotsSinceLastHint * 80));
  if ((rngInt() % 1000) < chancePermille) {
    const frag = missing[0];
    const hostIndex = rngInt() % lotPieces.length;
    lotPieces[hostIndex].hiddenRelicId = relicState.id;
    lotPieces[hostIndex].hiddenFragmentIdx = frag.idx;
    lotPieces[hostIndex].diegeticClues = relicState.signatureTriad; // parafuso, som, solda
    frag.status = "IN_LOT";
    relicState.lotsSinceLastHint = 0;
  } else {
    relicState.lotsSinceLastHint++;
  }
  return lotPieces;
}

function onFragmentLost(frag, cause, currentDay) {
  if (cause === "SOLD") {
    frag.status = "AT_ORBITAL_CROW";
    frag.recoveryUnlockDay = currentDay + 3;
    frag.recoveryPrice = Math.round(frag.lastSoldPrice * 1.35);
  } else if (cause === "FUSED") {
    frag.status = "EMBEDDED_IN_ANOMALY"; // preservado como traço recessivo desmontável
  } else {
    frag.status = "REINJECT"; // retorna ao pool com pity acelerado
  }
}
```

## 3 exemplos

| Relíquia | Fragmentos | Assinaturas | Recompensa |
|---|---|---|---|
| Astrolábio Gravitacional de Korr (Setores 1–3) | 4 fragmentos embutidos em giroscópios enferrujados, carcaças de holofote e ímãs de atracagem. | (1) Parafuso central heptagonal invertido ao aproximar a chave; (2) zumbido puro em 432 Hz no osciloscópio; (3) micro-solda prateada em ziguezague sob a lupa. | Peça lendária (Grav 92, Vb 4, Ba 4 ou 12000 Cr) que revela o eixo da próxima Crise de Setor com 4 dias de antecedência. |
| Coração Fotossintético da Arca-Zero (Setores 3–5) | 5 fragmentos ocultos dentro de filtros entupidos, bio-tanques secos e válvulas de vapor. | (1) Pulso visual tátil de 0.8 Hz (batida a cada 1.25 s); (2) brilho verde-ciano na lupa mesmo com Energia = 0; (3) partículas de Fedor em cor âmbar doce-metálica. | Módulo eterno (Vivo 96, Brilho 82, Fedor 6, Rad 0) que dobra a velocidade de maturação offline e dá 1 resgate gratuito de fusão/semana. |
| Condensador Crono-Magnético do Velho Estaleiro (Setores 6–8) | 6 fragmentos camuflados em blindagens de bismuto, reatores trincados e bobinas queimadas. | (1) Inverte a agulha magnética da bancada ao passar o cursor; (2) punção industrial de 3 pontos triangulares sob a tampa interna; (3) clique acústico oco ao testar com a chave. | Obra-prima primordial (E 95, Mag 94, Temp 5, Grav 85) que desbloqueia o Selo de Mestre e permite congelar 1 atributo durante fusões D4–D5. |

---
Origem: [relíquias](../../pesquisa/3-retencao/1-metas-procedurais.md) · [gerador](../../pesquisa/3-retencao/4.1-geradores.md)
