# Como a arte é feita

Desenhada por código, uma letra por pixel, com a skill [pixels-for-ai](https://github.com/vicsantus/pixels-for-ai) (pasta `skills/pixel-art`). Decisão de Victor em 29/12/2026, depois de comparar com o PixelLab. Ele aprovou os 6 chassis e as 24 peças no mesmo dia. Em 01/01/2027 decidiu que toda a arte nova, inclusive o mundo da etapa 7C, também sai da skill; a imagem de referência está em `arte/referencias/patio.png`, e as regras do mundo, em [pixel-art.md](../docs/regras/bancada/pixel-art.md). As peças 01 a 04 vieram do teste grátis do PixelLab e não têm fonte em código: para retocar, abra com `sprite.py import`.

- `arte/fontes/tela.py`: cores, materiais e pedaços prontos (vão, furo, rebite, chapa, mangueira, cano, ferrugem).
- `arte/fontes/objetoN.py`: o chassi e as 4 peças do objeto N.
- `arte/fontes/retratos.py`: os 8 clientes, com 4 caras cada. Victor aprovou os 32 em 30/12/2026.
- `arte/fontes/nave.py`: a nave dos sonhos, de lado, em 4 estados: carcaça, casco fechado, motor no lugar, luzes acesas. Victor aprovou em 01/01/2027.
- `arte/fontes/mundo.py`: piso, parede, porta, fornalha e o que há solto na terra, inclinados. O fogo sai de `forno.mjs`. A terra não é imagem: quem pinta é `src/ui/world/ground.ts`.
- `arte/fontes/patio.py`: os móveis da oficina, os cascos, as placas, os painéis, os cabos, o rebocador, a doca, a nave inclinada e o amontoado das bordas.
- `arte/fontes/gente.py`: quem anda, sobre um corpo só. O personagem e os 8 clientes, em 3 vistas. Victor aprovou o estilo e o personagem em 01/01/2027.
- `arte/fontes/bancada.py`: o fundo da bancada, um tampo de aço com 48 blocos. Victor ainda não aprovou.
- `src/ui/canvas/art/objects/N.png` (256×192), `parts/NN.png` (32 px por bloco), `clients/<cliente>-<cara>.png` (64×64), `ship/N.png` (224×64) e `bench.png` (256×192): o que o jogo usa.

## Gerar de novo

`SKILL` é a pasta da skill. O exemplo é o chassi 2 (`o2`); a peça 5 é `p05`, com o tamanho dela (32x64).

1. `python3 arte/fontes/objeto2.py` grava `arte/bruto/o2.sprite.json` e `p05` a `p08` (fora do Git).
2. `python3 SKILL/scripts/sprite.py render arte/bruto/o2.sprite.json -o arte/bruto/o2` grava o PNG e a prévia com régua. Olhe a prévia.
3. `node tools/paleta.ts arte/bruto/o2.png src/ui/canvas/art/objects/2.png 256x192` tem de dizer `serve`.
4. `node tools/paleta.ts --conferir` confere todos.

Os retratos seguem os mesmos passos: `python3 arte/fontes/retratos.py inspetor` grava os 4 do Inspetor, `inspetor-bright` a `inspetor-angry`, de 64x64. A nave também: `python3 arte/fontes/nave.py` grava `nave0` a `nave3`, de 224x64, que vão para `ship/0.png` a `3.png`.

O mundo: primeiro o fogo, com `node SKILL/scripts/bake.mjs arte/fontes/forno.mjs -o arte/bruto/fogo.sprite.json --size 32x44 --frames 10`. Depois `mundo.py`, `patio.py` e `gente.py`, e o passo 2 para cada um. Por fim, `node tools/paleta.ts --mundo` grava todos de uma vez. Os nomes e os tamanhos estão em `WORLD`, em `tools/paleta.ts`; animação é uma tira, com os quadros lado a lado.

- Vista reta, de cima. Luz de cima e da esquerda. Contorno `#0d1117` de 1 px.
- Só as 38 cores de `src/ui/canvas/palette.ts`: até 15 por peça, 24 por chassi, por retrato e por nave, 8 no fundo da bancada. Passou do teto, `tools/paleta.ts` troca as menos usadas sem avisar.
- 2 px de margem vazia. `recorta()` faz isso e o contorno nas peças.
- Vãos, furos e terminais ficam nas posições de `src/engine/content/objects.ts`. O jogo desenha parafuso, pino, fio, válvula e solda por cima: no chassi vai só o furo, o terminal ou a junta aberta. Solda desenhada no chassi continuaria lá depois do corte.
- O fundo do vão mostra o encaixe da peça que falta.
- Ferrugem, limo e gelo em manchas de 3 px ou mais, nunca em pixels soltos.
- `#ff6a3a` é brasa: numa peça quente, o fogo sai de onde houver mais dela. Numa peça de energia pulsa o `#4cc3f0`, e numa viva o `#c9577f`.
- **Retrato:** busto de frente dentro de um visor com aro de aço, luz de cima e da esquerda. A cabeça é uma só, e as 4 caras trocam apenas sobrancelhas, olhos, boca e a gota do suspiro. As caras têm de se distinguir em 64 px e em preto e branco.
- Nada de texto, nome do jogo ou de pessoa. Runas e pictogramas são inventados.

| Objeto | Casco | O que o distingue |
|---|---|---|
| 1. Pistola | Aço azulado | Boca em brasa, remendos, fita azul |
| 2. Rádio | Azul naval, faixa laranja | Dial apagado, alto-falante, água e limo |
| 3. Geladeira | Esmalte branco sujo | Gelo em cima, limo embaixo, módulo alienígena de grafite |
| 4. Drone | Verde de estufa | Carenagem redonda, placa solar rachada, terra e sementes |
| 5. Motor orgânico | Carne vermelha com escamas de quitina | Vãos de osso, veias em brasa, conserto de aço |
| 6. Cofre | Obsidiana com aro de bronze | Canais de ouro, runas, zinabre, grampo de cerâmica |
