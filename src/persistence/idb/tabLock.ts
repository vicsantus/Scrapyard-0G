/** Termina quando esta aba é a única que pode gravar. `onBlocked`: outra está aberta, e esta fica na fila até ela fechar. */
export async function ownTab(onBlocked: () => void): Promise<void> {
  if (!navigator.locks) return; // só existe em HTTPS e localhost; por IP na rede local segue sem trava
  const take = (options: LockOptions) =>
    new Promise<boolean>((resolve) => {
      navigator.locks
        .request('scrapyard-0g:tab', options, (lock) => {
          resolve(lock !== null);
          return lock && new Promise<never>(() => {}); // presa até a aba fechar
        })
        .catch(() => resolve(true)); // navegador que recusa a trava não pode impedir de jogar
    });
  if (await take({ ifAvailable: true })) return;
  onBlocked();
  await take({});
}
