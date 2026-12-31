// Lê os PNGs de art/ uma vez, antes de o jogo aparecer. Os retratos e a nave não: são imagens comuns, em hud/Portrait.tsx e hud/Office.tsx. Fica à parte porque `import.meta.glob` só existe no Vite, e os testes de navegador importam o resto.
import { ART } from './looks.ts';
import { toSprite } from './sprites.ts';

const FILES = import.meta.glob<string>(['./art/**/*.png', '!./art/clients/*.png', '!./art/ship/*.png'], { eager: true, query: '?url', import: 'default' });

export async function loadArt() {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  await Promise.all(Object.entries(FILES).map(async ([path, url]) => {
    const image = new Image();
    image.src = url;
    await image.decode();
    const { width: w, height: h } = image;
    Object.assign(ctx.canvas, { width: w, height: h }); // mudar o tamanho apaga o anterior
    ctx.drawImage(image, 0, 0);
    ART.set(path.slice('./art/'.length, -'.png'.length), toSprite(ctx.getImageData(0, 0, w, h).data, w, h));
  }));
}
