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
- **Contorno externo único de 1 px** em volta da engenhoca inteira, sem contornos internos duplicados.

## As 6 camadas de cada peça

1. **Sprite base indexado:** arte limpa.
2. **Estado dinâmico:** troca de paleta e color cycling para Temperatura, Energia e pulso de Vivo, a 12 passos/s, sem interpolação.
3. **Cicatrizes e máscara de polimento:** risco de corte, queimadura, solda torta, fita; máscara de 1 byte por pixel para ferrugem e tinta raspável.
4. **Parafusos e nós interativos:** parafusos, válvulas, tampas, terminais.
5. **Conexões procedurais e contorno único.**
6. **Partículas e tremores** presos à grade.

Imagem de referência: [doc2-seis-camadas-da-peca.png](../../pesquisa/figuras/doc2-seis-camadas-da-peca.png)

## Cicatrizes: o que se salva

- Até **12 marcas × 12 bytes** por peça: tipo, x, y, rotação, escala, semente, intensidade. 200 peças = 28.1 KB (contra 3.12 MB como texturas 64×64).
- A textura é montada sob demanda só para as ~30 peças visíveis (120 KB em 32×32, 270 KB em 48×48) e refeita só quando surge uma marca nova.
- Máscaras de polimento de 200 peças em 48×48: até 450 KB.

## Efeitos

- Brilho, calor e radiação em **bandas duras** (85%, 60%, 35% em direção à cor emissora) ou dithering ordenado. Nunca halo suave.
- Acima de Temperatura +65: heat haze deslocando o fundo em múltiplos de 1 px. Abaixo de -40: cristais azulados na borda.
- Color cycling: anéis de 4 a 6 cores.
- Partículas: gotas e poça (Umidade), vapor em espiral (Calor + Umidade), faísca angular de 2–3 px (Energia), poeira de 1 px orbitando ou caindo em arco (Gravidade), névoa verde com moscas de 1 px (Fedor), contração de 1 px (Vivo).

## Paleta

- **32 cores mestras** (teto 48, com espaço para color cycling), em uma tira 1×N comum a bancada, peças, clientes e UI.
- Rampas de 3 a 5 tons por matiz, com hue shifting de 15° a 20° (sombra para azul/roxo, luz para amarelo/laranja).
- 6 a 10 cores por peça; teto 15 + transparência.
- Bancada 60-30-10: 60% neutro, 30% peças e ferramentas, 10% acento saturado só para propriedade ativa, faísca e pista.
- Todo sprite é revisado em escala de cinza e em miniatura (~230 px de largura de tela).

## O que não usar

LSB, RotSprite ou cleanEdge em tempo real, pixelização de tela cheia, `ctx.rotate()` em ângulo livre. As instruções de Godot (CanvasGroup, SubViewport, HDR 2D, LRA) não valem aqui.

---
Origem: [pixel art](../../pesquisa/2-bancada/2-pixel-art-e-tela.md) · [checklist visual](../../pesquisa/2-bancada/4.4-checklist-visual.md)
