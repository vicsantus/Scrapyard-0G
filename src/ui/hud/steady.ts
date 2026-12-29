// "Segurar em vez de arrastar". É do aparelho, e não da partida.
const KEY = 'scrapyard-0g:hold';
export function isSteady(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false; // sem armazenamento vale o arraste
  }
}
export function setSteady(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    // sem armazenamento a escolha não fica
  }
}
