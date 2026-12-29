# Como a arte é feita

Desenhada por código, uma letra por pixel, com a skill [pixels-for-ai](https://github.com/vicsantus/pixels-for-ai) (pasta `skills/pixel-art`). Decisão de Victor em 29/12/2026, depois de comparar com o PixelLab. Ele aprovou os 6 chassis e as 24 peças no mesmo dia. As peças 01 a 04 vieram do teste grátis do PixelLab e não têm fonte em código: para retocar, abra com `sprite.py import`.

- `arte/fontes/tela.py`: cores, materiais e pedaços prontos (vão, furo, rebite, chapa, mangueira, cano, ferrugem).
- `arte/fontes/objetoN.py`: o chassi e as 4 peças do objeto N.
- `arte/fontes/bancada.py`: o fundo da bancada, um tampo de aço com 48 blocos. Victor ainda não aprovou.
- `src/ui/canvas/art/objects/N.png` (256×192), `parts/NN.png` (32 px por bloco) e `bench.png` (256×192): o que o jogo usa.

## Gerar de novo

`SKILL` é a pasta da skill. O exemplo é o chassi 2 (`o2`); a peça 5 é `p05`, com o tamanho dela (32x64).

1. `python3 arte/fontes/objeto2.py` grava `arte/bruto/o2.sprite.json` e `p05` a `p08` (fora do Git).
2. `python3 SKILL/scripts/sprite.py render arte/bruto/o2.sprite.json -o arte/bruto/o2` grava o PNG e a prévia com régua. Olhe a prévia.
3. `node tools/paleta.ts arte/bruto/o2.png src/ui/canvas/art/objects/2.png 256x192` tem de dizer `serve`.
4. `node tools/paleta.ts --conferir` confere todos.

## Regras do estilo

Quem for desenhar, Claude ou Gemini, segue estas e olha os PNGs prontos antes.

- Vista reta, de cima. Luz de cima e da esquerda. Contorno `#0d1117` de 1 px.
- Só as 32 cores de `src/ui/canvas/palette.ts`: até 15 por peça, 24 por chassi, 8 no fundo da bancada. Passou do teto, `tools/paleta.ts` troca as menos usadas sem avisar.
- 2 px de margem vazia. `recorta()` faz isso e o contorno nas peças.
- Vãos, furos e terminais ficam nas posições de `src/engine/content/objects.ts`. O jogo desenha parafuso, pino, fio, válvula e solda por cima: no chassi vai só o furo, o terminal ou a junta aberta. Solda desenhada no chassi continuaria lá depois do corte.
- O fundo do vão mostra o encaixe da peça que falta.
- Ferrugem, limo e gelo em manchas de 3 px ou mais, nunca em pixels soltos.
- `#ff6a3a` é brasa: numa peça quente, o fogo sai de onde houver mais dela. Numa peça de energia pulsa o `#4cc3f0`, e numa viva o `#c9577f`.
- Nada de texto, nome do jogo ou de pessoa. Runas e pictogramas são inventados.

| Objeto | Casco | O que o distingue |
|---|---|---|
| 1. Pistola | Aço azulado | Boca em brasa, remendos, fita azul |
| 2. Rádio | Azul naval, faixa laranja | Dial apagado, alto-falante, água e limo |
| 3. Geladeira | Esmalte branco sujo | Gelo em cima, limo embaixo, módulo alienígena de grafite |
| 4. Drone | Verde de estufa | Carenagem redonda, placa solar rachada, terra e sementes |
| 5. Motor orgânico | Carne vermelha com escamas de quitina | Vãos de osso, veias em brasa, conserto de aço |
| 6. Cofre | Obsidiana com aro de bronze | Canais de ouro, runas, zinabre, grampo de cerâmica |
