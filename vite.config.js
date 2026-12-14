import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { makePlan } from './api/plan.js';
import { mentorReply } from './api/mentor.js';

// В режиме разработки отвечаем на POST /api/plan той же функцией, что и на хостинге.
// Ключ читается из .env.local (GEMINI_API_KEY) и в браузер не попадает.
const devApi = (env) => ({
  name: 'dev-api-plan',
  configureServer(server) {
    const route = (path, fn) => server.middlewares.use(path, (req, res) => {
      if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
      let raw = '';
      req.on('data', (c) => (raw += c));
      req.on('end', async () => {
        let body = {};
        try { body = JSON.parse(raw || '{}'); } catch { /* пустое тело */ }
        const [status, json] = await fn(body, env);
        res.statusCode = status;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(json));
      });
    });
    route('/api/plan', makePlan);
    route('/api/mentor', mentorReply);
    // В разработке офлайн-кэш не нужен. Если браузер когда-то поставил service worker
    // от собранной версии, он показывал бы старый сайт. Этот sw.js удаляет его и кэш.
    server.middlewares.use('/sw.js', (req, res) => {
      res.setHeader('Content-Type', 'application/javascript');
      res.setHeader('Cache-Control', 'no-store');
      res.end(`self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
})()));`);
    });
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ''); // '' — читаем и переменные без префикса VITE_
  return {
    base: './',
    // Две страницы: сайт (index.html) и игра Local Mode (play.html)
    build: { rollupOptions: { input: { main: 'index.html', app: 'app.html', play: 'play.html' } } },
    plugins: [
      devApi(env),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg'],
        workbox: {
          // Шрифты не предзагружаем целиком: браузер качает только нужные подмножества
          // (кириллица/латиница), а сервис-воркер кэширует их при первом использовании.
          // HTML не кладём в предзагрузку: при интернете страница всегда берётся с сервера
          // (Ctrl+R сразу показывает новый деплой), сохранённая копия — только без сети.
          globPatterns: ['**/*.{js,css,svg}'],
          navigateFallback: null,
          cleanupOutdatedCaches: true,
          runtimeCaching: [{
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: { cacheName: 'pages', networkTimeoutSeconds: 4, expiration: { maxEntries: 10 } },
          }, {
            urlPattern: ({ request }) => request.destination === 'font',
            handler: 'CacheFirst',
            options: { cacheName: 'fonts', expiration: { maxEntries: 20 } },
          }],
        },
        manifest: {
          name: 'Мүмкін — возможности Караганды',
          short_name: 'Мүмкін',
          description: 'Пробы, задачи, вакансии и наставники в Караганде для студентов',
          lang: 'ru',
          theme_color: '#121019',
          background_color: '#f3f1ea',
          display: 'standalone',
          icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
        },
      }),
    ],
  };
});
