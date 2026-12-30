// Calcula os sons fora da tela: todos juntos levam perto de 1 segundo no computador e vários no celular, e a bancada engasgaria.
import { render, type Voice } from './voices.ts';

self.onmessage = ({ data: { n, voice } }: MessageEvent<{ n: number; voice: Voice }>) => {
  const out = render(voice);
  self.postMessage({ n, out }, { transfer: [out.buffer] });
};
