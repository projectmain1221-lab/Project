// Dijital Kalkan veli sayfası – tarayıcı bildirimleri (Web Push)
// Sunucudan gelen uyarıyı, tarayıcı kapalıyken bile bildirim olarak gösterir.
self.addEventListener('push', (event) => {
  let data = { title: 'Dijital Kalkan', body: 'Yeni bir uyarı var.' };
  try { data = event.data.json(); } catch (e) { /* metin yoksa varsayılan */ }
  event.waitUntil(self.registration.showNotification(data.title, {
    body: data.body,
    tag: data.tag || 'dk-uyari',
    renotify: true,
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow('./');
  }));
});
