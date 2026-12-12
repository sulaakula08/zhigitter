import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { makePlan } from './api/plan.js';

// В режиме разработки отвечаем на POST /api/plan той же функцией, что и на хостинге.
// Ключ читается из .env.local (GEMINI_API_KEY) и в браузер не попадает.
const devApi = (env) => ({
  name: 'dev-api-plan',
  configureServer(server) {
    server.middlewares.use('/api/plan', (req, res) => {
      if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
      let raw = '';
      req.on('data', (c) => (raw += c));
      req.on('end', async () => {
        let body = {};
        try { body = JSON.parse(raw || '{}'); } catch { /* пустое тело */ }
        const [status, json] = await makePlan(body, env);
        res.statusCode = status;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(json));
      });
    });
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ''); // '' — читаем и переменные без префикса VITE_
  return {
    base: './',
    plugins: [
      devApi(env),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg'],
        workbox: {
          // Шрифты не предзагружаем целиком: браузер качает только нужные подмножества
          // (кириллица/латиница), а сервис-воркер кэширует их при первом использовании.
          globPatterns: ['**/*.{js,css,html,svg}'],
          navigateFallbackDenylist: [/^\/api\//],
          runtimeCaching: [{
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
