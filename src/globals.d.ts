/** Versão do package.json e commit, postos por vite.config.ts. */
declare const __APP_VERSION__: string;
/** Só o Safari tem: true quando o jogo foi aberto pela Tela de Início. */
interface Navigator { readonly standalone?: boolean; readonly audioSession?: { type: string } }
