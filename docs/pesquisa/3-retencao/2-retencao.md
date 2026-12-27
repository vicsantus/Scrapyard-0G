<!-- Dossiê 3: Dossiê de Design Sistêmico: Retenção de Longo Prazo, Live-Ops Offline e Camada Social Sem Servidor para Simulador de Ferro-Velho Espacial -->
<!-- Texto integral e congelado. Não editar: o que vale está em docs/regras/. [n] é citação, ver referencias.md. -->

## 2. Sistemas de Retenção para Meses: Curiosidade, Infraestrutura, Tempo Real e Prestígio

### Manual de Oficina: A Curiosidade como Motor de Longo Prazo

Manter o jogador voltando por meses depende de converter **conhecimento empírico em progressão tangível**. O **Manual de Oficina** combina quatro soluções comprovadas: a materialidade enigmática do caderno desgastado de *Tunic* (onde o jogador descobre técnicas que sempre estiveram disponíveis na bancada, em vez de apenas comprar botões novos)[51], o grafo investigativo do Modo Rumor de *Outer Wilds* (que interliga pistas e marca claramente quando ainda "há mais para descobrir aqui")[53], a enciclopédia de aberrações de *Dredge*[30] e a ergonomia antitédio do Livro de Receitas de *Potion Craft*[15].

O caderno começa com cerca de 85% das páginas rasgadas, borradas por óleo ou anotadas em **códigos de fiação alienígenas**, e preenche-se estritamente por **experimentação na bancada**, nunca por acúmulo genérico de XP. Na **Matriz de Reações** (todos os 66 pares não ordenados entre os 12 atributos), provocar uma colisão inédita limpa a mancha de graxa, revela os limiares exatos do fenômeno (como o *Choque Termo-Criogênico* em Temperatura ≥ 55 e Umidade ≥ 55) e acende um asterisco amarelo sempre que houver derivações D2 ainda não testadas[55]. A partir do Setor 3, barramentos com glifos alienígenas sem legenda alimentam uma **Pedra de Roseta** decifrada por testes seguros ou falhas controladas — conhecimento real que o jogador carrega até num novo *save*, como o alfabeto de *Tunic*[51]. Em paralelo, o **Caderno de Anomalias** registra receitas replicáveis (permitindo fixar rascunhos na bancada para eliminar repetição tediosa no *late game*[15]), enquanto o **Dossiê de Compradores e Relíquias** consolida preferências ocultas de clientes, árvores de linhagem e notas sensoriais do Corvo Orbital.

### Vitrine Funcional da Oficina: O Dilema entre Liquidez e Infraestrutura

A **Vitrine Funcional** permite aposentar de **4 a 6 criações favoritas** (4 slots base, expansíveis até 6) numa prateleira permanente acima da bancada. Em vez de operar como cosmético descartável — categoria que rapidamente perde relevância econômica[58] — cada criação exposta gera **efeitos passivos reais na oficina** a partir de seus atributos dominantes, combinando a lógica de suprimentos de acampamento de *Loop Hero*[59] com o papel de vitrine atrativa de *Recettear* e *Moonlighter*[60]. Uma peça de alto Brilho + Energia fornece iluminação gratuita e realça micro-assinaturas na lupa; alto Magnetismo recupera sobras de desmontagens falhas; alto Fedor afasta clientes comuns mas multiplica ofertas de xenobiólogos.

Economicamente, a Vitrine cria um **sumidouro voluntário de ativos (*asset sink*) com custo de oportunidade real**[62]: vender hoje uma obra-prima anômala por 2.200 créditos orbitais (Cr) para financiar a mudança de setor, ou aposentá-la como infraestrutura permanente? Para evitar tanto a irrelevância quanto a quebra de escala observada no *late game* de *Loop Hero* — onde jogadores empilham dezenas de itens idênticos até mais de cem slots de suprimento[65] — o motor adota duas regras calibradas em modelagem paramétrica[1]:

1. **Escala Sublinear com Limiar Mínimo (Atr ≥ 30):** cada atributo elegível (até 2 dominantes por peça, sendo o 2.º a 50% de peso) projeta potência segundo

   $$
   B(Atr)=B_{max}\times\left(\frac{Atr}{100}\right)^{0{,}85}
   $$

    o que faz criações sólidas (Atr = 60 a 80) entregarem 65% a 83% do teto sem exigir perfeição obsessiva, reservando o topo (95–100) para obras-primas[1].

2. **Retornos Decrescentes Geométricos por Empilhamento:** slots repetidos no mesmo atributo são ordenados do maior ao menor e somados com peso $0{,}5^{k-1}$ (100%, 50%, 25%, 12,5%)[1]. Sob um teto equivalente a 18% de ganho econômico por slot (Atr = 85), empilhar 1 a 4 peças idênticas rende 15,7%, 23,5% (+7,8%), 27,4% (+3,9%) e 29,4% (+2,0%), induzindo o jogador a diversificar sinergias na prateleira.

Para eliminar o conflito entre estética e eficiência — ponto destacado pelos desenvolvedores de *Potionomics*[66] — o jogador pode **retirar e trocar livremente** qualquer peça da Vitrine sem destruí-la, reconfigurando a oficina para responder a cada nova Crise de Setor.

### Pós-Venda, Relógio Real Offline e Engenharia Anti-FOMO

O relógio real entre sessões dá peso vivo à oficina — à maneira de *Animal Crossing* e do progresso offline limitado de *Melvor Idle*[44] —, mas precisa obedecer à regra da **Assimetria Benevolente**: o tempo real apenas entrega, amadurece ou gera histórias; jamais apodrece peças, cancela contratos ou pune ausências prolongadas[34]. Igualmente importante é evitar travas de espera forçada que irritam jogadores em maratonas (crítica frequente ao limite diário de *Cozy Grove*[70]). Três mecânicas implementam esse equilíbrio:

1. **Entregas Orbitais com Aceleração Ativa:** lotes encomendados chegam em 2 a 8 horas reais e aguardam indefinidamente na doca sem expirar. Cada tarefa concluída ativamente na bancada abate 45 minutos do relógio de entrega, permitindo que jogadores ativos avancem no próprio ritmo[70].
2. **Maturação de Prateleira com Estase Segura (72 h):** peças com Vivo ≥ 40 posicionadas junto a Radiação ≥ 30 (ou Umidade ≥ 50) maturam seguindo a curva assintótica normalizada

   $$
   M(t)=\frac{1-e^{-t_{eff}/\tau}}{1-e^{-T_{max}/\tau}}\times 100\%,\quad t_{eff}=\min(t_{decorrido},72\,h),\quad \tau=24\,h
   $$

    atingindo 23,3% em 6 h, 66,5% em 24 h e 100% em 72 h[1]. A partir de 72 horas, a criação entra em **Estase Simbiótica Segura**: mesmo após 30 dias offline (720 h), há zero perda ou morte — apenas um selo acolhedor de "Pátina Cósmica" (+3% valor colecionável).

3. **Retornos Pós-Venda em Fila Congelada:** vendas marcantes (gambiarras instáveis ou peças com linhagem longa) agendam um retorno entre 12 e 48 horas reais, acumulados numa **fila máxima de 3 visitas pendentes**. Um cliente furioso cuja gambiarra superaqueceu em órbita não confisca créditos: devolve a criação **já fundida em um estado anômalo inédito**, gerando oportunidade de lucro e descoberta; um cliente satisfeito traz sucata rara ou uma pista cifrada de Relíquia Fragmentada.

![Payback da vitrine, teto de empilhamento e estase anti-FOMO](../figuras/doc3-vitrine-e-maturacao.png)

**Figura: Payback da vitrine, teto de empilhamento e estase anti-FOMO.** *(transcrição da imagem)*

**Painel A — Sessões para a vitrine se pagar** (receita base de 500 Cr por sessão de 15 min; bônus máximo de 18% por slot).

| Valor de venda da criação | Atr = 60 (+11,7%/sessão) | Atr = 80 (+14,9%/sessão) | Atr = 95 (+17,2%/sessão) |
|---|---|---|---|
| 1.000 Cr | 17,2 | 13,4 | 11,6 |
| 1.500 Cr | 25,7 | 20,1 | 17,4 |
| 2.200 Cr | 37,7 | 29,5 | 25,5 |
| 3.500 Cr | 60,0 | 47,0 | 40,6 |

**Painel B — Retorno decrescente ao empilhar o mesmo atributo** (Atr = 85; pesos 100% / 50% / 25% / 12,5%).

| Slots repetidos | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Ganho marginal | +15,7% | +7,8% | +3,9% | +2,0% |
| Total | 15,7% | 23,5% | 27,4% | 29,4% |

**Painel C — Maturação offline** (τ = 24 h; teto seguro em 72 h).

| Tempo offline | 2 h | 6 h | 12 h | 24 h | 48 h | 72 h | 168 h (7 d) | 720 h (30 d) |
|---|---|---|---|---|---|---|---|---|
| Maturidade | 8,4% | 23,3% | 41,4% | 66,5% | 91,0% | 100% | 100% | 100% |

De 72 h a 720 h: estase segura, 0% de degradação.

*(fim da figura)*

No plano técnico do PWA offline, a mitigação de relógio e a durabilidade do *save* exigem realismo. Sem servidor autoritativo, não é possível bloquear totalmente avanços manuais de relógio do sistema operacional em modo offline[6]. O cliente persiste um *High-Water Mark* (lastSeenUTC) combinado ao contador monotônico intra-sessão performance.now() com tolerância de ±5 minutos para ajustes normais de NTP[72]: detectado retrocesso (nowUTC \< lastSeenUTC - 300_000), os cronômetros apenas pausam até alcançar lastSeenUTC, sem corromper o *save*. Para evitar perda de meses de progresso, todo o estado deve residir em **IndexedDB** (assíncrono, transacional ACID e com capacidade de dezenas de MB a GB, frente aos ~5 MB síncronos do localStorage) solicitando persistência via navigator.storage.persist()[74]. Como navegadores — especialmente o Safari no iOS sob pressão de disco ou limpeza manual de cache — preservam autonomia final para remover dados[74], a interface deve indicar claramente o status da persistência e oferecer exportação em um clique de arquivo de backup[78].

### Prestígio com Mala Limitada: Mudança de Setor Sem Apagar o Conhecimento

Mecânicas de prestígio desgastam o jogador quando entregam apenas números maiores (*Potency Prestige*) obrigando a repetir o mesmo início tedioso; a retenção por meses nasce do **Prestígio Mecânico**, que altera regras ambientais e obriga a reinterpretar o sistema[79]. Ao dominar o setor orbital atual e juntar a taxa de migração, o jogador transfere a oficina para um setor mais hostil e lucrativo ao longo de 8 estágios progressivos.

O formato aproveita a tensão estratégica do final *Archonexus* de *RimWorld* (recomeçar noutro território levando um número restrito de bens favoritos), mas **corrige o ponto mais criticado pelos jogadores de *RimWorld*: zerar o conhecimento acumulado**[33]. Aqui, **o Manual de Oficina, a Pedra de Roseta, as Relíquias catalogadas e os registros de linhagem jamais são apagados**. Apenas os créditos excedentes, o estoque volumoso de sucata bruta e o galpão básico resetam. Em troca, o jogador fecha uma **Mala Limitada** com apenas **N peças ou criações favoritas** (3 slots ao sair de S1–S2 até o teto de 6 slots em S7–S8[1]), preservando toda a árvore recursiva e a memória de linhagem de cada peça escolhida. Isso gera escolhas marcantes entre levar uma peça de Vitrine utilitária (como coleta magnética), um catalisador anômalo D3 raro ou fragmentos de relíquia.

Em linha com uma modelagem de meta-progressão *roguelite* publicada no devlog da Mekai Games (simulando 4.000 jogadores ao longo de 30 partidas), bônus permanentes devem representar uma fração controlada do degrau seguinte de dificuldade (~30% de um nível naquele modelo) em vez de ofuscar a habilidade do jogador (~87,5%, que trivializou a curva em 10–12 partidas)[34]. Nos 8 setores projetados, o multiplicador potencial de lucro (1,00× a 18,75×) descola gradualmente acima do custo base da sucata (1,00× a 9,53×) exclusivamente para remunerar a maior profundidade recursiva exigida (D2 até D5) e os riscos ambientais crescentes de cada setor[1].

![Curva de prestígio em 8 setores com mala limitada de 3 a 6 peças](../figuras/doc3-prestigio-8-setores.png)

**Figura: Curva de prestígio em 8 setores com mala limitada de 3 a 6 peças.** *(transcrição da imagem)*

| Setor | S1 Órbita Lixo-0 | S2 Condensação | S3 Maré Magnética | S4 Estufa Bio-4 | S5 Cem. Reatores | S6 Poço Silêncio | S7 Porto Sombra | S8 Horizonte Anôm. |
|---|---|---|---|---|---|---|---|---|
| Mult. lucro | 1,00× | 1,52× | 2,31× | 3,51× | 5,34× | 8,11× | 12,33× | 18,75× |
| Mult. custo da sucata | 1,00× | 1,38× | 1,90× | 2,63× | 3,63× | 5,00× | 6,91× | 9,53× |
| Taxa de migração (Cr) | Inicial (0) | 4.500 | 10.600 | 24.900 | 58.400 | 137.200 | 322.500 | 757.900 |
| Mala (peças) | 3 | 3 | 4 | 4 | 5 | 5 | 6 | 6 |
| Profundidade máxima | D2 | D3 | D3 | D4 | D4 | D5 | D5 | D5 |

Margem entre lucro e custo no S8: +9,22×.

*(fim da figura)*
