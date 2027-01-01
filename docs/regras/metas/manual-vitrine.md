# Manual de Oficina e Vitrine Funcional

O caderno que se preenche ao descobrir coisas e a prateleira que transforma criações em bônus.

## Manual de Oficina

Começa com ~85% das páginas rasgadas ou borradas. Preenche só por experimentação, nunca por XP. **Não se perde no prestígio.**

| Categoria | Conteúdo | Desbloqueia ao | Enquanto incompleto | Depois serve para |
|---|---|---|---|---|
| 1. Matriz de Reações (12×12) | 66 cruzamentos de pares de atributos + 18 reações raras D2+. | Provocar a reação na bancada (mesmo por acidente). | Célula borrada de óleo com dica sensorial vaga e asterisco amarelo indicando derivação D2 inédita. | Exibe limiares exatos (≥55) e pré-visualiza o vetor resultante antes de soldar. |
| 2. Caderno de Receitas Anômalas | Esquemas de peças mutantes por fusão recursiva de erro (D1 a D5). | Sintetizar anomalia inédita (ou desmontar Amostra de Visitante para engenharia reversa). | Silhueta pixelada com contorno tracejado e família anômala oculta. | Fixa o rascunho na bancada e destaca peças compatíveis no estoque, evitando repetição manual. |
| 3. Pedra de Roseta Alienígena | 16 glifos de fiação e conectores exóticos dos Setores S3–S8. | Testar empiricamente o pino em montagem (sucesso ou falha segura) ou concluir Megaprojetos. | Glifo desenhado à mão com campo editável para hipóteses do jogador. | Traduz em tempo real a função do conector (inversor, amplificador, drenador) ao passar o cursor. |
| 4. Perfil de Compradores | Os clientes, 8 hoje e 20 no fim (desejos, aversões, bônus de linhagem e risco de retorno). | Concluir 1 venda (revela desejo principal) e vivenciar 1 retorno pós-venda (revela gatilho oculto). | Retrato a carvão com notas de margem ("Torceu o nariz para o cheiro..."). | Mostra margem estimada e indicador de risco de gambiarra antes de fechar negócio. |
| 5. Arquivo de Relíquias & Linhagens | Biografias históricas das Relíquias Fragmentadas + árvore genealógica das criações do jogador. | Identificar a 1.ª assinatura sensorial de um fragmento na inspeção ou importar Peça Viajante. | Página rasgada exibindo contagem (2 / 5) e croqui da pista já vista. | Consolida rastros do Corvo Orbital (anti-softlock) e celebra a linhagem das peças levadas na Mala. |

O **Nível tecnológico**, da 7D, não reage: fica fora da matriz 12×12 e dos 12 efeitos da Vitrine.

## Vitrine Funcional

4 slots, expansíveis a 6 (o 5º vem do megaprojeto MP-1). Dá para tirar e trocar peças à vontade, sem destruir nada. Desativada nos eventos diários e semanais.

```
B = B_max * (|Atr| / 100) ^ 0.85      // só com |Atr| >= 30
```

- Valem até 2 atributos dominantes por peça; o 2º pesa 50%.
- Slots repetidos no mesmo atributo, do maior ao menor: 100%, 50%, 25%, 12.5%.
- O módulo `|Atr|` cobre os bipolares: a fonte escreve `Atr` e só trata de 0 a 100.

| # | Atributo | Buff | Teto por slot (Atr = 100) | Efeito | Sinergia ou contrapartida |
|---|---|---|---|---|---|
| 1 | Temperatura | Estufa de Solda Rápida | -22% custo de solda / aquecimento | Reduz custo operacional de uniões térmicas e amplia a janela de controle em fusões quentes. | Em Tempestade Solar, pede par com Umidade para não elevar o calor base da bancada. |
| 2 | Energia | Barramento Auxiliar | -25% taxa elétrica por turno | Alimenta ferramentas elétricas gratuitamente; neutraliza metade do impacto do Apagão Orbital. | Sinergia com Brilho (≥50 cada): iluminação 100% grátis + revela micro-trincas sem lupa. |
| 3 | Gravidade | Mesa de Contrapeso | +24% tolerância de encaixe manual | Estabiliza peças pesadas e soquetes desalinhados, reduzindo erros acidentais de encaixe. | Contrabalança diretamente os tremores de Ressonância de Detritos e Maré Magnética. |
| 4 | Radiação | Câmara de Mutação | +30% velocidade/qualidade de mutação | Acelera maturação offline de peças Vivo adjacentes e eleva chance de traço raro em anomalias. | Contrapartida: peças comuns sem blindagem vizinhas ganham +2 Radiação/sessão. |
| 5 | Umidade | Resfriamento Evaporativo | +25% margem térmica de segurança | Dissipa calor excessivo durante desmontagens arriscadas, atrasando superaquecimento. | Acelera em +15% a regeneração de peças Vivo posicionadas ao lado. |
| 6 | Fumaça | Velo de Contrabando | +20% clientes do Mercado Cinza | Mascara defeitos cosméticos de gambiarras e atrai atravessadores clandestinos de alta margem. | Reduz em -10% a frequência de clientes corporativos conservadores. |
| 7 | Barulho | Eco de Pátio Industrial | +2 lotes extras de sucata/turno | Atrai rebocadores pesados e sucateiros de carga bruta, ampliando a variedade de triagem. | Em S6 (Poço de Silêncio), requer amortecimento com Magnetismo para evitar penalidade de eco. |
| 8 | Brilho | Holofote Espectral | +30% destaque de pistas sensoriais | Ilumina a bancada e realça parafusos exóticos e micro-soldas de Relíquias Fragmentadas. | Sinergia com Energia: zera taxa de iluminação e anula a escuridão do Porto Sombra. |
| 9 | Magnetismo | Coletor de Micro-Peças | 35% recuperação de sobras perdidas | Recolhe automaticamente parafusos, molas e subpeças que se perderiam em desmontagens falhas. | Escolha de alto valor para levar na Mala Limitada ao inaugurar um novo setor. |
| 10 | Vibração | Peneira Ultrassônica | -25% desgaste na desmontagem | Solta rebites travados e carcaças oxidadas preservando núcleos internos frágeis. | Aumenta em +15% o abate de tempo nas entregas orbitais por trabalho ativo. |
| 11 | Fedor | Feromônio Xenobiológico | +28% oferta de Bio-Colecionadores | Atrai xenobiólogos e colecionadores de anomalias orgânicas com lances bem superiores. | Repele -20% de clientes civis genéricos, especializando o fluxo do balcão. |
| 12 | Vivo | Simbionte Autorreparador | +18% bônus de linhagem orgânica | Restaura gradualmente a integridade estrutural de peças orgânicas/híbridas no estoque entre sessões. | Pareado com Radiação na prateleira, destrava mutações de Estase Segura com Pátina Cósmica. |

### Equilíbrio (vender ou expor?)

Sessões de 15 min para a peça se pagar, com receita de 500 Cr por sessão e teto de 18% por slot:

| Preço de venda | Atr 60 (+11.7%) | Atr 80 (+14.9%) | Atr 95 (+17.2%) |
|---|---|---|---|
| 1000 | 17.2 | 13.4 | 11.6 |
| 1500 | 25.7 | 20.1 | 17.4 |
| 2200 | 37.7 | 29.5 | 25.5 |
| 3500 | 60.0 | 47.0 | 40.6 |

Empilhar o mesmo atributo (Atr 85): 15.7%, 23.5%, 27.4%, 29.4% com 1 a 4 slots.

---
Origem: [retenção](../../pesquisa/3-retencao/2-retencao.md) · [manual e vitrine](../../pesquisa/3-retencao/4.3-manual-e-vitrine.md)
