// O navegador só deixa tocar depois de um toque, e o iPhone corta o som quando entra uma ligação ou a tela apaga. Regra: docs/regras/tecnico/mobile.md

/** Cria o contexto no primeiro toque ou tecla e chama `ready` uma vez. Daí em diante cala com a página escondida e retoma sozinho. Devolve como desligar. */
export function openAudio(ready: (ctx: AudioContext) => void): () => void {
  const stop = new AbortController(), { signal } = stop;
  let ctx: AudioContext | null = null;
  // `interrupted` é só do iOS, e o TypeScript não o conhece.
  const wake = () => { if (ctx && (ctx.state as string) !== 'running' && (ctx.state as string) !== 'closed') void ctx.resume().catch(() => {}); };
  const touch = () => {
    if (ctx) return wake();
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // respeita a chave de silêncio e não para a música da pessoa
      ctx = new AudioContext();
    } catch {
      return stop.abort(); // aparelho sem som: o jogo segue mudo
    }
    // Uma amostra muda, dentro do toque: é o que destrava versões antigas do WebKit.
    const mute = ctx.createBufferSource();
    mute.buffer = ctx.createBuffer(1, 1, 22050);
    mute.connect(ctx.destination);
    mute.start();
    wake();
    ready(ctx);
  };
  // Ao soltar, e não ao encostar: no iOS só assim é confiável. Na fase de captura, porque a bancada segura o ponteiro.
  for (const type of ['pointerup', 'keydown'] as const) window.addEventListener(type, touch, { signal, capture: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') void ctx?.suspend().catch(() => {}); else wake(); }, { signal });
  return () => { stop.abort(); void ctx?.close().catch(() => {}); };
}
