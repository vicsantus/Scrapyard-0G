import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { lang, t } from './i18n/index.ts';
import { ownTab } from './persistence/idb/tabLock.ts';
import './ui/app.css';
import { loadArt } from './ui/canvas/loadArt.ts';
import { AppShell } from './ui/hud/AppShell.tsx';
import { undoKeyboardScroll } from './ui/pwa/mobileGuards.ts';
import { registerSw } from './ui/pwa/registerSw.ts';

document.documentElement.lang = lang;
undoKeyboardScroll();
// Página que volta pelo botão "voltar" perdeu a trava da aba e pode ter save velho na memória.
window.addEventListener('pageshow', (e) => e.persisted && location.reload());

const update = new Promise<() => void>((ready) => void registerSw(ready).catch(() => {})); // sem worker o jogo roda igual, só não abre offline
const art = loadArt().catch(() => {}); // sem algum desenho, a peça aparece como chapa lisa
const root = createRoot(document.getElementById('root')!);
await ownTab(() => root.render(
  <main className="screen">
    <div className="page" role="alert">
      <h1>{t.blocked.title}</h1>
      <p>{t.blocked.text}</p>
    </div>
  </main>,
));
await art;
root.render(
  <StrictMode>
    <AppShell update={update} />
  </StrictMode>,
);
