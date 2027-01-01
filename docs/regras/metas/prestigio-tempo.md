# Tempo real e prestígio

O que acontece com o jogo fechado e como o jogador muda de setor.

## Dois tempos diferentes

- **Dia de jogo (turno):** termina quando o jogador aperta **"Fechar oficina"**. Conta para crises, megaprojetos, taxa elétrica e lotes de sucata.
- **Tempo real:** só para o que está abaixo. Regra da **assimetria benevolente**: o tempo entrega, amadurece ou conta histórias; nunca estraga, cancela ou pune ausência.

## Em tempo real

- **Entregas orbitais:** 2 a 8 horas reais. Esperam na doca para sempre. Cada tarefa feita na bancada abate 45 min.
- **Maturação:** peça com Vivo ≥ 40 ao lado de Radiação ≥ 30 (ou Umidade ≥ 50):

```
M(t) = (1 - e^(-t/24)) / (1 - e^(-72/24)) * 100%      // t em horas, limitado a 72
```

| Horas | 2 | 6 | 12 | 24 | 48 | 72 ou mais |
|---|---|---|---|---|---|---|
| Maturidade | 8.4% | 23.3% | 41.4% | 66.5% | 91.0% | 100% |

Depois de 72 h entra em estase segura: nada se perde, e ganha o selo "Pátina Cósmica" (+3% de valor colecionável).

- **Retorno de clientes:** vendas marcantes voltam em 12 a 48 horas reais, com no máximo **3 visitas na fila**. O furioso devolve a criação já fundida em anomalia inédita, sem tirar dinheiro. O satisfeito traz sucata rara ou pista de relíquia.

Relógio atrasado, adiantado e limites: [prng-relogio.md](../tecnico/prng-relogio.md).

## Prestígio: mudar de setor

Paga a taxa de migração e recomeça em lugar mais hostil e lucrativo.

- **Zera:** créditos excedentes, estoque de sucata bruta, galpão e ferramentas básicas.
- **Fica para sempre:** Manual, Pedra de Roseta, relíquias catalogadas, registros de linhagem.
- **PROPOSTA:** as [habilidades](habilidades.md) também ficam.
- **Vai na Mala Limitada:** N peças ou criações do setor de saída, com linhagem completa.

Cada setor tem um pátio próprio, com chão, fundo e destroços dele, e a mesma oficina. A mudança sai pela Doca, e a nave vai junto ([ferro-velho.md](../mundo/ferro-velho.md)).

| Setor | Nome | Mala | Custo da sucata | Lucro | Taxa (Cr) | Prof. máx. | Sucata | Regra e perigo | Incentivo |
|---|---|---|---|---|---|---|---|---|---|
| S1 | Órbita Lixo-0 (Cintura de Triagem) | 3 | 1.00× | 1.00× | 0 Cr (Início) | D2 | Equilibrado; predomínio de Energia, Calor, Barulho e Magnetismo básico. | Bancada estável; falhas de fusão nunca danificam ferramentas. | Curva orgânica de entrada; desbloqueio do 1.º Megaprojeto e do Manual. |
| S2 | Doca de Condensação (Anel Frio) | 3 | 1.38× | 1.52× | 4500 Cr | D3 | Abundância de Umidade, Fumaça e peças criogênicas; pouca Energia limpa. | Condensação: peças com Energia ≥60 sofrem arco se encaixadas com Umid ≥50. | +30% de pagamento por Núcleos Vitrificados Frios e fusões D2. |
| S3 | Maré Magnética (Estaleiro Ferroso) | 4 | 1.90× | 2.31× | 10600 Cr | D3 | Magnetismo, Gravidade e Vibração extremos; estreia de Fiação Alienígena. | Desvio magnético puxa parafusos durante desmontagem; exige precisão ou Vitrine Grav/Mag. | Compradores industriais pagam +35% por Amortecedores de Eddy. |
| S4 | Estufa Bio-4 (Casco Botânico) | 4 | 2.63× | 3.51× | 24900 Cr | D4 | Vivo, Fedor e Umidade dominantes; destroços de naves-estufa. | Peças Vivo ≥50 regeneram conectores mas drenam Umidade da bancada. | Xenobiólogos pagam prêmios altos por peças Vivas inodoras e maturação offline. |
| S5 | Cemitério de Reatores (Velha Frota) | 5 | 3.63× | 5.34× | 58400 Cr | D4 | Radiação, Temperatura e Energia altíssimos; carcaças militares antigas. | Exposição: bancada acumula Radiação ambiental; exige blindagem ou Quitina Radiotrófica. | Alta densidade de anomalias D3–D4; +45% em fusões anti-radiação. |
| S6 | Poço de Silêncio (Fenda Gravitacional) | 5 | 5.00× | 8.11× | 137200 Cr | D5 | Gravidade anômala, Brilho mínimo e ressonância acústica extrema. | Eco: peças com Barulho ≥65 reduzem a avaliação do lote em -15%. | Clientes furtivos pagam multiplicador máximo por alta Gravidade muda e escura. |
| S7 | Porto Sombra (Nebulosa de Fumaça) | 6 | 6.91× | 12.33× | 322500 Cr | D5 | Fumaça densa, contrabando e peças com linhagem prévia (2–4 donos). | Ocultação: 2 atributos chegam velados (??) até inspeção tátil com lupa/osciloscópio. | Mercado negro remunera memória de linhagem (+12% por geração de fusão) e D4–D5. |
| S8 | Horizonte de Anomalias (Anel Primordial) | 6 | 9.53× | 18.75× | 757900 Cr | D5 | Todos os 12 atributos voláteis; alta frequência alienígena e de Relíquias. | Reação em Cadeia: fusões D3+ podem disparar 2 reações emergentes simultâneas. | Mecenas galácticos encomendam Megaprojetos de 5 subsistemas acima de 60000 Cr. |

**No preço** (aprovado em 30/12/2026): `preço de venda * lucro[setor]` e `preço da sucata * custo[setor]`, aplicados depois da [fórmula](../motor/avaliacao.md). Um setor deve durar de 15 a 20 dias de jogo.

Núcleo Vitrificado Frio, Amortecedor de Eddy e Quitina Radiotrófica não existem no catálogo de reações: viram alvos do nosso motor na etapa 11 (L8).

---
Origem: [retenção](../../pesquisa/3-retencao/2-retencao.md) · [setores](../../pesquisa/3-retencao/4.2-crises-e-setores.md)
