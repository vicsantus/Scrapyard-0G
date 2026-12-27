<!-- Dossiê 2: Dossiê de Referência: Bancada Tátil 2D, Pixel Art Modular e Mundo Sci-Fi para Simulador de Ferro-Velho Espacial -->
<!-- Texto integral e congelado. Não editar: o que vale está em docs/regras/. [n] é citação, ver referencias.md. -->

## 2. Engenharia Técnica de Pixel Art para Encaixe Livre e Feedback Sem Planilha

### 2.1 O Problema de Girar e Encaixar Sprites em Pixel Art (Sem Mixels)

Na pixel art, a coerência visual depende de uma regra rígida: todos os pixels de arte devem manter o mesmo tamanho físico e o mesmo alinhamento ortogonal à grade da tela[56]. Quando um motor 2D rotaciona um sprite arbitrariamente, surgem duas distorções clássicas e igualmente indesejáveis. Se a cena renderiza na resolução nativa da arte (viewport de baixa resolução com amostragem *nearest-neighbor*), contornos de 1 px se partem e geram "buracos" móveis (*crawling gaps*) à medida que o ângulo varia[58]. Por outro lado, se a cena renderiza na resolução nativa do monitor (canvas livre), os pixels do sprite continuam inteiros mas inclinam-se diagonalmente fora da grade global, colidindo com sprites ortogonais e produzindo **mixels** que quebram a ilusão de pixel art[56].

Para um projeto indie voltado a desktop e mobile, existem quatro rotas técnicas relevantes (incluindo pós-processamento de pixelização em tela cheia), comparadas abaixo. Ressalva importante de evidência: não foram encontrados benchmarks independentes padronizados comparando taxas de quadros em celulares específicos entre cleanEdge e RotSprite em GPU; assim, a avaliação de custo móvel baseia-se diretamente na contagem de amostras de textura e ramificações extraída do código-fonte dos shaders e nos tempos de teste reportados em tutoriais técnicos de Godot[3].

| **Abordagem Técnica** | **Fidelidade de Pixel Art (Zero Mixels)** | **Liberdade de Montagem** | **Custo Computacional (Desktop / Mobile)** | **Complexidade e Empilhamento de Shaders** |
|---|---|---|---|---|
| **1. Rotação restrita a 90° em sub-grid alinhado** (0° / 90° / 180° / 270°) | **Perfeita (100% fiel).** Pixels, contornos de 1 px, colisores e *sockets* permanecem exatos[58]. | Moderada: engenhocas ficam excessivamente quadradas se não forem combinadas a conectores flexíveis. | **Desprezível.** Nenhuma leitura extra de shader; roda com folga a 60+ FPS em celulares de entrada. | **Muito baixa.** Compatível nativamente com *palette swap*, máscaras de dano e contorno único sem *back-buffers*. |
| **2a. Rotação livre em tempo real — Shader RotSprite (Scale2x)** | **Boa em formas médias**, mas tende a perder microdetalhes de 1 px (ranhuras de parafuso, brasões) em ângulos arbitrários[60]. | Total (0°–360°), permitindo qualquer inclinação. | **Moderado:** faz **9 buscas de textura por fragmento** (vizinhança 3×3) na GPU[62]. Em CPU/GDScript sob demanda (≥1°), um teste em artigo técnico de Godot reporta \<1 ms (~4.900 buscas após 3× Scale2x) para um sprite 48×48[60]. | **Alta:** em Godot, não empilha diretamente com outros shaders 2D no mesmo material, exigindo fundir código ou recorrer a *back-buffers*[62]. |
| **2b. Rotação livre em tempo real — Shader cleanEdge (torcado, MIT) ou Pixelização em Tela Cheia** | **cleanEdge:** excelente em diagonais e inclinações 2:1[1]. <br> **Pixelização pós-processamento:** gera blocos uniformes, mas apaga traços mais finos que pixel_size[61]. | Total (0°–360°). | **Pesado em mobile:** cleanEdge executa **21 buscas de textura por pixel** (grade 5×5) e **3 chamadas de sliceDist com ramificações condicionais aninhadas** (o código-fonte recomenda desativar #define CLEANUP para velocidade)[3]. Já um shader de pixelização full-screen custa 921.600 leituras em 720p e 2.073.600 em 1080p + cópia inteira da tela[61]. | **Alta** em tempo real; **Muito baixa se cleanEdge for usado offline** para pré-assar *spritesheets* de 8 ou 16 ângulos durante o build[1]. |
| **3. Encaixe por *Sockets* + Conectores Procedurais no Grid** (cabos Verlet Bresenham, braçadeiras, soldas) | **Perfeita**, desde que os conectores sejam rasterizados diretamente no grid inteiro via Bresenham ou DDA[2]. | **Alta sensação de improvisação ("gambiarra"):** peças rígidas unem-se com folgas e deslocamentos variados por juntas adaptativas[66]. | **Baixo:** simulação Verlet 2D (8–16 segmentos por cabo) com desenho Bresenham tem impacto mínimo mesmo em smartphones[2]. | **Moderada:** exige disciplina rigorosa de pivô, matriz de *sockets* tipados (energia, fluido, estrutural) e checagem de sobreposição[67]. |

Para uma equipe independente que precisa manter alta densidade de feedback visual em desktop e mobile sem comprometer bateria nem clareza artística, a solução mais sólida é uma **arquitetura híbrida (1 + 3 + 45° pré-assado seletivo)** renderizada diretamente em um **viewport nativo de baixa resolução** (em vez de um shader de pixelização pós-processado, já que o viewport nativo processa muito menos pixels e garante que cada bloco seja um pixel genuíno de jogo[61]). Nesse modelo, todas as peças principais giram em **incrementos exatos de 90°** sobre um sub-grid de **4 px ou 8 px** acoplando-se via *sockets* orientados[67]; apenas peças tubulares ou hastes selecionadas (canos, antenas, braços) ganham variantes de **45° pré-assadas em tempo de build** com cleanEdge e retocadas rapidamente à mão para preservar contornos de 1 px a custo zero em tempo de execução[1]. Toda a sensação tátil de liberdade criativa e gambiarra vem da **Camada Procedural de Conexões**: ao aproximar *sockets* mesmo desalinhados, o motor liga os pontos com **cabos Verlet rasterizados via Bresenham/DDA**[2], braçadeiras, tiras de fita isolante e cordões de solda alinhados à grade, encerrando o conjunto completo em um CanvasGroup ou SubViewport com **shader único de contorno externo de 1 px**[69] que funde peças de cinco culturas diferentes em uma única engenhoca visualmente coesa.

### 2.2 Linguagem Visual para "Ver Antes de Medir" e "O Erro Fica na Peça"

Traduzir o estado contínuo de 12 atributos em sinais imediatamente legíveis — sem encher a bancada de barras ou números — apoia-se em quatro pilares gráficos sincronizados à mesma grade de pixel.

**1. Paletas Dinâmicas (*Palette Swap* e *Color Cycling*):** em lugar de produzir dezenas de variações de sprites para calor, frio ou sobrecarga elétrica, cada peça utiliza uma textura de índices associada a uma tira de paleta 1×N no shader[72]. Baseado no método consagrado por Mark Ferrari em *Deluxe Paint*, o *color cycling* gira pequenos anéis de 4 a 6 cores em degraus inteiros a **12 passos por segundo** — sem interpolação suave — dando vida a plasma corrente, filamentos elétricos, veias bioluminescentes e metal aquecido com baixíssimo uso de memória[72]. Conforme práticas documentadas para implementação desse shader em Godot 4, é indispensável importar texturas de índice sem perdas (*lossless*) com filtro Nearest, desligar process/fix_alpha_border (para não alterar pixels transparentes) e manter **HDR 2D desativado**, evitando que conversões sRGB corrompam a leitura dos índices[73].

**2. Shaders Leves de Brilho, Calor e Frio em Bandas Duras:** halos gaussianos suaves e transparências esfumaçadas destoam da pixel art e parecem colados sobre a cena. Emissões de Brilho, Temperatura elevada (>+40) e Radiação devem usar **bandas concêntricas duras** — por exemplo, deslocando a cor da bancada vizinha em três degraus discretos (85%, 60% e 35%) rumo ao tom emissor[73] — ou *dithering* ordenado[61]. Acima de fontes muito quentes (>+65), um quad leve de **distorção térmica (*heat haze*)** desloca o fundo apenas em múltiplos inteiros de 1 pixel lógico[75], enquanto fontes criogênicas (\<-40) aplicam cristalização azulada nas bordas.

**3. Partículas e Micro-Tremores Travados no Grid de Pixel:** mesmo quando o jogo usa escala inteira (480×270 ou 640×360), sistemas de partículas padrão emitem coordenadas fracionárias, gerando um borramento horizontal de 1 pixel em fumaça e faíscas[76]. Quantizar a posição das partículas no shader (floor(pos))[76] e aplicar a mesma disciplina aos **micro-tremores de Vibração** — saltos inteiros de ±1 px variando frequência e pausas, nunca deslocamentos subpixel que causam cintilação (*shimmering*)[77] — assegura clareza impecável. Isso viabiliza assinaturas econômicas e instantâneas para cada atributo: gotas formando poça (Umidade), espirais de vapor (Calor + Umidade), faíscas angulares de 2–3 px (Energia), micro-poeira de 1 px orbitando ou afundando em arco (Gravidade), névoa esverdeada com moscas de 1 px (Fedor) e contração orgânica de 1 px no contorno (Vivo).

**4. Persistência Leve de Cicatrizes ("O Erro Fica na Peça"):** gravar permanentemente riscos de corte, soldas tortas, queimaduras, parafusos espanados, fitas isolantes e áreas polidas precisa evitar gargalos conhecidos de GPU — em Godot 4, recriar ImageTexture.create_from_image() continuamente causa engasgos e até travamentos de driver por reempacotamento de atlas, e atualizações frequentes CPU→GPU de ImageTexture geram quedas perceptíveis de fluidez[80]. A arquitetura escalável separa **dados salvos** de **texturas em cache**. No arquivo de salvamento, cada peça registra apenas uma **Lista Compacta de Comandos de Cicatriz** (até 12 marcas × 12 bytes com tipo, x, y, rotação, escala, semente e intensidade): pelo cálculo direto para um estoque grande de **200 peças**, todo o histórico de desgaste consome somente **28,1 KB** (frente a 3,12 MB se armazenado como 200 texturas RGBA8 brutas de 64×64)[4]. Em tempo de execução, apenas as ~30 peças visíveis na bancada e na fileira ativa da prateleira são compostas sob demanda num pool de texturas (ou SubViewport com CLEAR_MODE_NEVER redesenhado apenas no instante do risco/solda[83]), consumindo de **120 KB (32×32) a 270 KB (48×48)** de VRAM[4]. Já a camada raspável de ferrugem e tinta para polimento utiliza uma máscara de 1 canal (R8, 1 byte/pixel), cujo total para todas as 200 peças em 48×48 não passa de **450 KB**[4].

![Pilha de 6 camadas de renderização de uma peça](../figuras/doc2-seis-camadas-da-peca.png)

**Figura: Pilha de 6 camadas de renderização de uma peça.** *(transcrição da imagem)*

Vista explodida em pixel art, de baixo para cima, com a peça final composta à direita.

1. **Sprite Base Indexado** — chapa cinza-azulada, sem marcas.
2. **Troca de Paleta (Calor/Energia)** — a mesma chapa em laranja/amarelo incandescente.
3. **Cicatrizes e Máscara de Polimento** — cordão de solda marrom, corte em X, fita azul e área polida com reflexo.
4. **Parafusos e Nós Interativos** — porcas azuis nos sockets, parafuso de fenda meio solto e furos vazios.
5. **Cabos Bresenham e Contorno Único** — cabos azul e cinza entre nós, com um só contorno externo de 1 px (camada destacada em azul).
6. **Partículas no Grid de Pixel** — faíscas laranja sobre a solda e o parafuso, gotas azuis nos nós.

**Peça Final Composta:** as seis camadas somadas em um sprite com contorno azul.

*(fim da figura)*

### 2.3 Ergonomia de Tela 2D (Desktop + Mobile)

Conciliar bancada detalhada, prateleira de sobras, barra de ferramentas e zona de teste em monitores 24" e smartphones de 6,1"–6,5" exige partir das restrições físicas do toque. A Apple HIG define área clicável mínima de **44×44 pt** (~7,3 mm em telas de 460 ppi, permitindo ícone visual de até 28×28 pt desde que a área de toque atinja 44×44 pt)[6], enquanto o Android Material Design recomenda **48×48 dp** (7,6 mm pela definição de 160 dpi, com a documentação de acessibilidade citando cerca de 9 mm, faixa geral de 7–10 mm e espaçamento mínimo de 8 dp entre controles)[6]. Ao calcular o tamanho físico em milímetros de blocos de 16 px, 32 px e 48 px sob escala estritamente inteira nas três resoluções 16:9 mais comuns da pixel art (320×180, 480×270 e 640×360), evidencia-se o dilema entre densidade de bancada e conforto tátil[4].

![Alvos de 32 px em 480×270 atingem o piso tátil mobile; 640×360 exige margem extra](../figuras/doc2-alvos-de-toque-e-escala.png)

**Figura: Alvos de 32 px em 480×270 atingem o piso tátil mobile; 640×360 exige margem extra.** *(transcrição da imagem)*

**1. Tamanho físico em smartphones** (mm, sob escala inteira máxima). Pisos: Apple HIG 7,3 mm; Android 7,6 mm. Valores com ≈ foram lidos a olho.

| Resolução base | Aparelho | Escala | 16 px | 32 px | 48 px |
|---|---|---|---|---|---|
| 320×180 | iPhone 6,1" | 6× | ≈5,3 | 10,6 | 15,9 |
| 320×180 | Android 6,5" | 6× | ≈6,0 | 12,0 | 18,1 |
| 480×270 | iPhone 6,1" | 4× | ≈3,5 | 7,0 | 10,6 |
| 480×270 | Android 6,5" | 4× | ≈4,0 | 8,0 | 12,0 |
| 640×360 | iPhone 6,1" | 3× | ≈2,6 | 5,3 | 7,9 |
| 640×360 | Android 6,5" | 3× | ≈3,0 | 6,0 | 9,0 |

A figura tem uma aba "Todos (+ Steam Deck 7,0")" cujos dados não aparecem na imagem.

**2. Compatibilidade de escala inteira em monitores 16:9** (grid 32×32 px).

| Resolução base | Blocos | HD 1280×720 | FHD 1920×1080 | QHD 2560×1440 | 4K 3840×2160 |
|---|---|---|---|---|---|
| 320×180 | 10×5 | 4× exato | 6× exato | 8× exato | 12× exato |
| 480×270 | 15×8 | 2× (expande para 640×360) | 4× exato | 5× (expande para 512×288) | 8× exato |
| 640×360 | 20×11 | 2× exato | 3× exato | 4× exato | 6× exato |

Leitura: em 640×360 um bloco de 32 px mede 5,3–6,0 mm, abaixo dos pisos, e exige alvos de 48 px. Em 480×270 fica em 7,0–8,0 mm, com 4× exato em 1080p e 8× em 4K.

Fontes indicadas na figura: cálculo geométrico de escala inteira e densidade de pixels (PPI); Appetite UI (Apple HIG 44 pt & Android 48 dp); Material Design 3 (Google).

*(fim da figura)*

Traduzir esses dados para o layout das telas combina a disciplina de sobreposição controlada do port mobile de *Papers, Please*[22] com a separação de planos adotada em *Strange Antiquities*[15]. Em ambas as plataformas, o centro da tela — zona natural de foco visual e de alcance dos dedos[88] — pertence integralmente à **Bancada de Trabalho** (~60% da área útil), operando tanto para desmontagem quanto para montagem livre e teste imediato. No desktop (480×270 em 4×/8× ou 640×360 com ampliação), as quatro áreas convivem sem conflito: a janela de **Balcão/Cliente** fica ancorada no quadrante superior esquerdo (ou acessível instantaneamente por um sino físico), a **Bancada** domina o centro, a **Prateleira de Sobras** ocupa a lateral direita com filtros visuais por escola e a **Barra de Ferramentas** repousa na borda inferior (5 ferramentas de inspeção à esquerda e 4 de desmontagem/solda à direita).

No celular, a orientação **paisagem com duas mãos** adapta-se melhor a jogos de montagem contínua e manipulação precisa do que o modo retrato[89], adotando o princípio de **gavetas retráteis e foco exclusivo**. A **Barra de Ferramentas** distribui-se nos cantos inferiores esquerdo e direito — zonas confortáveis dos dois polegares[91] — com ícones de 32×32 px, área tocável invisível (hitSlop) expandida para 40–48 px (8,8–12,0 mm) e recuo nas bordas externas para evitar falhas causadas por capas de proteção e telas curvas[7]. A **Prateleira de Sobras** recolhe-se em uma gaveta deslizante (inspirada no *Rack* inferior de *Papers, Please*[22]) que fecha automaticamente assim que o jogador puxa uma peça para a bancada. Da mesma forma, ações críticas nunca devem exigir gestos frágeis de dois dedos como pinça para girar[44]: selecionar uma peça no celular acende um botão satelital de rotação de 90° ao alcance do polegar oposto (equivalente ao clique direito ou tecla R no PC). Por fim, a **Zona de Teste** não abre um menu separado: uma alavanca física na moldura superior da bancada energiza o protótipo montado no próprio lugar, disparando partículas, micro-tremores, brilho, áudio e reações cruzadas diante do jogador.
