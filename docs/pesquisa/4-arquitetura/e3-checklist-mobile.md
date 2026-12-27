<!-- Dossiê 4: Guia Técnico de Arquitetura: Simulador 2D Pixel Art Offline-First em GitHub Pages -->
<!-- Texto integral e congelado. Não editar: o que vale está em docs/regras/. [n] é citação, ver referencias.md. -->

## Entregável 3: Checklist de Produção PWA Mobile (iOS + Android + GitHub Pages)

Os itens abaixo sintetizam armadilhas reais relatadas em produção em dispositivos físicos (frequentemente invisíveis no DevTools desktop) e devem ser validados em um iPhone real (aba do Safari e PWA instalado na Tela Inicial) e em um Android intermediário antes de cada release:

1. **Viewport, dvh no *cold start* do iOS e faixa branca inferior:** Evite user-scalable=no e maximum-scale=1 (prejudicam acessibilidade e são ignorados no iOS moderno[113]). Em abas móveis com barra de endereço retrátil, 100vh transborda e 100dvh é a unidade adequada[128]; contudo, relatos de produção em PWAs standalone no iOS 18–26 documentam que height: 100dvh pode falhar na inicialização fria até a primeira rotação ou deixar uma faixa branca de ~34 px sob a barra inferior por descontar safe-area-inset-bottom[129]. Use viewport-fit=cover com height: 100dvh no modo navegador e sobrescreva dentro de @media (display-mode: standalone) com height: 100vh; min-height: calc(100dvh + env(safe-area-inset-bottom, 0px));[129].
2. **Safe Areas, Dynamic Island, status bar no Safari 26 e zona morta superior:** Sem viewport-fit=cover, todas as variáveis env(safe-area-inset-\*) resolvem para 0px[130]. Enquanto o iOS 15–18 usava apple-mobile-web-app-status-bar-style="black-translucent" para estender o app sob a barra superior, testes em iOS 26 / Safari 26 indicam transição para colorização dinâmica por amostragem do DOM[130], além de uma faixa superior de ~20 px sujeita a rejeição de toque para gestos do sistema[130]. Pinte o fundo de html/body na cor escura espacial do jogo e aplique padding-top: max(20px, env(safe-area-inset-top, 0px)) mais os demais insets no container do HUD[130].
3. **Pull-to-refresh e efeito elástico (*rubber-band bounce*):** Arrastar peças para baixo próximo ao topo dispara o *pull-to-refresh* do Chrome Android ou faz o documento inteiro quicar no iOS, cancelando o ponteiro. Nunca bloqueie touchmove globalmente com { passive: false } porque isso trava listas roláveis[133]; em vez disso, trave o shell com position: fixed; inset: 0; overflow: hidden; e overscroll-behavior: none em html, body (suportado no iOS 16+ e Chromium), atribuindo overflow-y: auto; overscroll-behavior: contain; às listas internas do inventário[134].
4. **Zoom acidental no duplo toque, seleção de texto, callout e auto-zoom em \<input>:** Toques repetidos na bancada disparam zoom de duplo toque ou atraso de 300 ms; toques longos abrem callout/seleção de texto no iOS; e campos de texto com font-size \< 16px provocam zoom forçado do Safari ao receber foco[111]. Aplique touch-action: manipulation nos botões do HUD, touch-action: none apenas no \<canvas>, -webkit-touch-callout: none; user-select: none; -webkit-tap-highlight-color: transparent; nos controles táteis e font-size: 16px (com inputmode/enterkeyhint) em todo \<input>[113].
5. **Teclado virtual deslocando a tela (iOS vs. Android):** A diretiva interactive-widget=resizes-content redimensiona o layout viewport no Chrome Android (108+) e Firefox Android (133+), mas é ignorada pelo Safari iOS, onde o teclado pode deslocar window.scrollY e deixar espaço vazio preso após fechar[128]. Combine a diretiva na meta tag com um listener em window.visualViewport que reposiciona modais de texto e chama window.scrollTo(0, 0) quando a altura visível volta a crescer[128].
6. **Bloqueio de orientação no iOS:** O Safari no iOS ignora "orientation" no manifest.webmanifest e não suporta screen.orientation.lock()[12]. Projete o viewport do Canvas 2D para adaptar-se fluidamente a retrato e paisagem — ou, se a bancada exigir orientação única, apresente um overlay limpo via @media (orientation: landscape) pausando a simulação sem perda de estado, mantendo screen.orientation?.lock?.() apenas dentro de um try/catch silencioso para Android em tela cheia[142].
7. **Áudio no iOS, Screen Wake Lock e desconexão do IndexedDB em background:** Centralize em visibilitychange o salvamento de checkpoint atômico ao ocultar a aba, a suspensão/reativação do AudioContext (incluindo o estado 'interrupted' no iOS[124]), a configuração de navigator.audioSession.type = 'ambient'[121], a aquisição e renovação de navigator.wakeLock?.request('screen') (suportado em Home Screen Web Apps do iOS desde o iOS 18.4[13]) e a reconexão automática do IndexedDB em caso de AbortError/InvalidStateError após abrir a galeria de fotos[143].
8. **Checklist de deploy estático no GitHub Pages:** Confirme a presença de .nojekyll na raiz publicada[19], \<link rel="apple-touch-icon" sizes="180x180" href="./icons/apple-touch-icon-180.png"> para evitar ícone cinza no iOS[13], caminhos relativos ao subdiretório em todo o manifesto e precache, registro do SW com updateViaCache: 'none'[30], matching de navegação com ignoreSearch: true[18] e prefixo único do repositório nos nomes de Cache Storage e IndexedDB.

```html
<!-- index.html — Cabeçalho PWA Mobile blindado (iOS 17–26 + Android + GitHub Pages) -->
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content" />
<meta name="theme-color" content="#0d1117" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<link rel="manifest" href="./manifest.webmanifest" />
<link rel="apple-touch-icon" sizes="180x180" href="./icons/apple-touch-icon-180.png" />
```

```css
/* ui/styles/pwa-shell.css — Soluções em código para viewport, safe-area, bounce e toque */
html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100dvh;
  background-color: #0d1117; /* Alimenta DOM sampling da status bar no Safari 26 */
  overflow: hidden;
  overscroll-behavior: none; /* Bloqueia pull-to-refresh e rubber-band */
  -webkit-text-size-adjust: 100%;
}

/* Compensa cold-start e bug de gap inferior de 100dvh no iOS PWA standalone */
@media (display-mode: standalone) {
  html, body {
    height: 100vh;
    min-height: calc(100dvh + env(safe-area-inset-bottom, 0px));
  }
}

#app-shell {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  padding: max(20px, env(safe-area-inset-top, 0px))
           env(safe-area-inset-right, 0px)
           env(safe-area-inset-bottom, 0px)
           env(safe-area-inset-left, 0px);
}

#game-canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;              /* Apenas no canvas: entrega gestos livres aos Pointer Events */
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
}

.hud-button {
  min-width: 48px;                 /* Cumpre 44px Apple HIG e 48px Android Material */
  min-height: 48px;
  touch-action: manipulation;      /* Remove double-tap zoom e delay de 300ms */
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
}

.inventory-scroll-list {
  overflow-y: auto;
  overscroll-behavior: contain;    /* Permite bounce interno sem propagar para o body */
}

.code-import-input {
  font-size: 16px;                 /* Mínimo absoluto para impedir auto-zoom no foco do iOS */
}
```

```ts
// ui/audio/iosLifecycle.ts — Áudio + VisualViewport + Wake Lock unificados
export function initMobilePlatformGuards(audioCtx: AudioContext, onHideSave: () => void): void {
  // 1. AudioSession (Safari 16.4+ / iOS 17+): mixa com música do usuário e respeita silencioso
  if ('audioSession' in navigator) {
    try { (navigator as any).audioSession.type = 'ambient'; } catch {}
  }

  // 2. Desbloqueio resiliente em gesto de toque (touchend/pointerup) + recovery de 'interrupted'
  const ensureAudioAwake = () => {
    const state = audioCtx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      audioCtx.resume().catch(() => {});
    }
  };
  window.addEventListener('pointerup', ensureAudioAwake, { passive: true });
  window.addEventListener('keydown', ensureAudioAwake, { passive: true });

  // 3. Wake Lock (Android + iOS 18.4+ Home Screen PWA) & Checkpoint ao ocultar
  let wakeLock: WakeLockSentinel | null = null;
  const acquireWakeLock = async () => {
    try { wakeLock = await navigator.wakeLock?.request('screen') ?? null; } catch {}
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      onHideSave();
      if (audioCtx.state === 'running') audioCtx.suspend().catch(() => {});
      wakeLock?.release().catch(() => {});
      wakeLock = null;
    } else {
      ensureAudioAwake();
      acquireWakeLock();
    }
  });

  // 4. Segurança de teclado virtual no iOS (reseta scroll residual ao fechar o teclado)
  if (window.visualViewport) {
    let prevHeight = window.visualViewport.height;
    window.visualViewport.addEventListener('resize', () => {
      const h = window.visualViewport!.height;
      if (h > prevHeight && window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }
      prevHeight = h;
    });
  }
}
```
