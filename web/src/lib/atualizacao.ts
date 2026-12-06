import { registerSW } from 'virtual:pwa-register';

/**
 * Registra o service worker e busca versão nova sempre que o app volta para a
 * tela. App instalado na tela inicial do iPhone fica dias aberto em segundo
 * plano; sem isso ele só atualizaria depois de fechado e aberto de novo.
 * Com registerType 'autoUpdate', quando há versão nova a página recarrega sozinha.
 */
export function iniciarAtualizacao() {
  if (!('serviceWorker' in navigator)) return;
  registerSW({
    immediate: true,
    onRegisteredSW(_url, registro) {
      if (!registro) return;
      const verificar = () => {
        if (document.visibilityState === 'visible' && navigator.onLine) void registro.update().catch(() => {});
      };
      document.addEventListener('visibilitychange', verificar);
      setInterval(verificar, 30 * 60_000);
    },
  });
}
