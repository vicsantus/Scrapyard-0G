# Pixel art: grade, rotação, camadas e paleta

Especificação visual das peças. O dossiê 2 escreve para Godot/Unity; aqui estão os mesmos princípios para Canvas 2D, que é o alvo do projeto. Escala de tela e nitidez do canvas: [mobile.md](../tecnico/mobile.md).

## Grade

- **Unidade modular 32×32 px.** Peças grandes 64×32 ou 64×64; parafusos e micropeças 16×16 ou 8×8.
- Sub-grade de encaixe **8×8 px** (4×4 para sockets finos). Pivô em coordenada inteira; a geometria toca a borda lógica do contato.
- Margem transparente mínima de 2 px em volta do sprite.
- Nenhum pixel em coordenada fracionária: câmera, peças, partículas e tremores usam inteiros.

## Rotação e encaixe (sem mixels)

- Peças giram em passos de **90°**. Nada de rotação livre em tempo real.
- Só peças alongadas (canos, antenas, hastes) têm versão de **45° pré-desenhada** no build (cleanEdge + retoque à mão).
- A liberdade vem das **conexões procedurais** entre sockets, mesmo desalinhados: cabos Verlet de 8 a 16 segmentos desenhados com Bresenham/DDA, braçadeiras, fita e cordão de solda, tudo na grade.
- **Contorno:** cada desenho traz o seu, de 1 px, com 2 px de margem. Entre peças encostadas a margem é vencida pelas tomadas, que vão do corpo até a borda do bloco, e pela solda, que cobre a junta. Peça escolhida, acesa ou solta ganha um contorno de 2 px na silhueta.

## Ângulo e formato (etapa 5)

- **Visto reto, de cima.** A [referência](../../pesquisa/figuras/doc2-cinco-escolas.png) é inclinada, e uma peça inclinada girada 90° fica de cabeça para baixo. Valem dela as cores, o sombreado e o desgaste.
- Um PNG por peça (32×32 por bloco) e um por chassi (até 256×192), em `src/ui/canvas/art/`. O objeto é o chassi com os sprites das peças por cima, então tirar uma peça mostra o interior.
- **Retratos dos clientes:** 32 imagens de 64×64, em `art/clients/`. Não passam pelo canvas ([mobile.md](../tecnico/mobile.md)).
- **Nave dos sonhos:** 4 imagens de 224×64, em `art/ship/`, uma para cada estado. É a única vista de lado: está ao fundo, e não na bancada. Também não passa pelo canvas.
- Na carga, o PNG vira uma matriz de índices da paleta. Dela saem a troca de cor, o contorno único e a miniatura da mochila.
- **Criação guardada:** chapa na cor da escola com as peças usadas em miniatura; criação dentro de criação vira um ícone padrão. **Peça fundida:** o mesmo, com a cicatriz por cima: uma rachadura, com uma cor para cada um dos 5 tipos.
- **Tomadas:** energia são dois pinos dourados; fluido, um cano azul largo; comum, um engate de aço. Aparecem na mochila, na prateleira e na Bancada; no chassi, não.
- **Mochila, prateleira e chão do pátio:** a peça de 1 bloco aparece no tamanho natural; as outras encolhem até 32 px. Criação vira sempre uma chapa de 32 px.
- **O jogo soma ao desenho**, sem gravar nada: geada nas bordas (Temperatura de -15 para baixo, mais forte em -40 e em -75), uma marca por defeito e a cor que pulsa a partir de 40 (brasa, ciano ou carne), 2 vezes por segundo.
- **Fogo** sai de onde o desenho está em brasa (`#ff6a3a`). Peça quente (40 ou mais) e seca sem brasa solta do meio do desenho: pela borda, a chama nasceria na casa de cima.
- Com "reduzir movimento" ligado no aparelho, o tremor vira ícone e a fumaça fica parada.

## O mundo

O pátio e a oficina são a única parte **inclinada**, tipo Stardew; bancada, peças e chassis continuam retos, de cima. Lugar e mapa: [ferro-velho.md](../mundo/ferro-velho.md). Referência de cor, luz e ângulo: [patio.png](../../../arte/referencias/patio.png).

- **Blocos de 32×32**, no mesmo tamanho de pixel da bancada. Até 28 cores por desenho. Paredes, móveis e destroços mostram a frente e o topo.
- **Personagem de 32×48**, com os pés no bloco de baixo. Três vistas: frente, costas e lado, esta espelhada para o outro. Quem está mais embaixo na tela é desenhado por cima.
- **Clientes:** um corpo-base animado, com cabeça, cor e um acessório por cliente. Têm de ser reconhecidos pela silhueta, e combinar com o retrato.
- **Luz:** fria, de cima e da esquerda; a fornalha põe brasa no chão em volta, em faixas duras. Em volta, montanhas de sucata escuras; só na beirada de cima aparece o céu, com uma nebulosa violeta.
- **Nada gira:** as vistas são desenhadas. Cada pessoa é uma tira de 9 quadros: 3 vistas, com parado, passo e outro passo. O giro de 90° é só da bancada.
- **Nave dos sonhos no pátio:** 288×96, em 4 estados. A de lado, de 224×64, fica no painel do Escritório.

## As 6 camadas de cada peça

1. **Sprite base indexado:** arte limpa.
2. **Estado dinâmico:** troca de paleta e color cycling para Temperatura, Energia e pulso de Vivo, a 12 passos/s, sem interpolação.
3. **Cicatrizes e máscara de polimento:** risco de corte, queimadura, solda torta, fita; máscara de 1 byte por pixel para ferrugem e tinta raspável.
4. **Parafusos e nós interativos:** parafusos, válvulas, tampas, terminais.
5. **Conexões procedurais e contorno único.**
6. **Partículas e tremores** presos à grade.

Imagem de referência: [doc2-seis-camadas-da-peca.png](../../pesquisa/figuras/doc2-seis-camadas-da-peca.png)

## Cicatrizes: o que se salva

**No protótipo, nada:** a peça guarda só a lista de defeitos, e o lugar de cada marca é calculado, sempre o mesmo. O que segue é da pesquisa, para se um dia a marca precisar ficar onde a mão errou.

- Até **12 marcas × 12 bytes** por peça: tipo, x, y, rotação, escala, semente, intensidade. 200 peças = 28.1 KB (contra 3.12 MB como texturas 64×64).
- A textura é montada sob demanda só para as ~30 peças visíveis (120 KB em 32×32, 270 KB em 48×48) e refeita só quando surge uma marca nova.
- Máscaras de polimento de 200 peças em 48×48: até 450 KB.

## Efeitos

- Brilho, calor e radiação em **bandas duras** (85%, 60%, 35% em direção à cor emissora) ou dithering ordenado. Nunca halo suave.
- Acima de Temperatura +65: heat haze deslocando o fundo em múltiplos de 1 px. Abaixo de -40: cristais azulados na borda.
- Color cycling: anéis de 6 passos, 12 por segundo. Nunca mais de 2 clarões por segundo: o limite de segurança para epilepsia é 3.
- **Fogo, fumaça, vapor, névoa fria e nuvem de fedor são simulados** ("Stable Fluids", Jos Stam, 1999): grade de 64×48 casas sobre a bancada, 22 passos por segundo, as peças como obstáculo, cortada em faixas duras de cor. O valor do atributo decide quanto a peça solta. Só enfeite: não muda número nem save. No código: `src/ui/canvas/fluid.ts`.
- Partículas: gotas e poça (Umidade), vapor em espiral (Calor + Umidade), faísca angular de 2–3 px (Energia), poeira de 1 px orbitando ou caindo em arco (Gravidade), névoa verde com moscas de 1 px (Fedor), contração de 1 px (Vivo).

## Paleta

- **38 cores mestras** (teto 48, com espaço para color cycling), em uma tira 1×N comum a bancada, peças, clientes e UI.
- Rampas de 3 a 5 tons por matiz, com hue shifting de 15° a 20° (sombra para azul/roxo, luz para amarelo/laranja).
- 6 a 10 cores por peça; teto 15 + transparência.
- Bancada 60-30-10: 60% neutro, 30% peças e ferramentas, 10% acento saturado só para propriedade ativa, faísca e pista.
- Todo sprite é revisado em escala de cinza e em miniatura (~230 px de largura de tela).

As 38 cores (32 da etapa 5; a pesquisa não trazia nenhuma em número). No código: `src/ui/canvas/palette.ts`.

| Rampa | Do escuro ao claro |
|---|---|
| Tinta e aço | `#0d1117` `#1b2430` `#2e3c4e` `#4a5d73` `#7890a8` `#aebfce` `#eef5fa` |
| Ferrugem | `#3a1f1a` `#7a3b24` `#c0623a` `#eb9a5a` |
| Bronze e ouro | `#6e4a1a` `#b3802b` `#ffc93d` `#fff0b0` |
| Brasa | `#6e1a2a` `#c6322f` `#ff6a3a` |
| Musgo | `#1f3a2b` `#3f6b38` `#6fa84a` `#c3e46a` |
| Ciano | `#173a5c` `#2577b5` `#4cc3f0` `#bdf3ff` |
| Violeta | `#3a2a5e` `#7c52c8` `#cfa6ff` |
| Turquesa e carne | `#1c665f` `#4fc3a4` · `#c9577f` |
| Terra do pátio (7C) | `#271c31` `#442d3d` `#6e4b48` `#905e49` `#a77b62` `#c9a17c` |

## O que não usar

LSB, RotSprite ou cleanEdge em tempo real, pixelização de tela cheia, `ctx.rotate()` em ângulo livre. As instruções de Godot (CanvasGroup, SubViewport, HDR 2D, LRA) não valem aqui.

---
Origem: [pixel art](../../pesquisa/2-bancada/2-pixel-art-e-tela.md) · [checklist visual](../../pesquisa/2-bancada/4.4-checklist-visual.md)
