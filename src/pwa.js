// Офлайн-режим: новая версия сайта ставится сама. Когда сервис-воркер с новым деплоем
// берёт управление, страница один раз перезагружается — старый кэш больше не «залипает».
import { registerSW } from 'virtual:pwa-register';

registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    // Проверяем обновления при возврате на вкладку и раз в час
    if (!reg) return;
    const check = () => reg.update().catch(() => {});
    addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    setInterval(check, 60 * 60 * 1000);
  },
});
