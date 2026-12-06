// Notificações: carregado pelo service worker do app (vite.config.ts → importScripts).

self.addEventListener('push', (evento) => {
  let aviso = { titulo: 'Rotina', corpo: '', url: '/' };
  try {
    aviso = { ...aviso, ...evento.data.json() };
  } catch {
    // aviso sem conteúdo: mostra o padrão
  }
  evento.waitUntil(
    self.registration.showNotification(aviso.titulo, {
      body: aviso.corpo,
      icon: '/pwa-192.png',
      badge: '/pwa-192.png',
      tag: aviso.tag,
      data: { url: aviso.url },
    }),
  );
});

// Tocar na notificação abre o app na tela certa.
self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  const url = new URL(evento.notification.data?.url ?? '/', self.location.origin).href;
  evento.waitUntil(
    (async () => {
      const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const aberta = janelas.find((j) => j.url.startsWith(self.location.origin));
      if (aberta) {
        await aberta.focus();
        if ('navigate' in aberta) await aberta.navigate(url);
        return;
      }
      await self.clients.openWindow(url);
    })(),
  );
});
