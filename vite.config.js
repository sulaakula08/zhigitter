import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      workbox: {
        // Шрифты не предзагружаем целиком: браузер качает только нужные подмножества
        // (кириллица/латиница), а сервис-воркер кэширует их при первом использовании.
        globPatterns: ['**/*.{js,css,html,svg}'],
        runtimeCaching: [{
          urlPattern: ({ request }) => request.destination === 'font',
          handler: 'CacheFirst',
          options: { cacheName: 'fonts', expiration: { maxEntries: 20 } },
        }],
      },
      manifest: {
        name: 'Мүмкін — возможности Караганды',
        short_name: 'Мүмкін',
        description: 'Пробы, задачи и наставники в компаниях Караганды для студентов',
        lang: 'ru',
        theme_color: '#121019',
        background_color: '#f3f1ea',
        display: 'standalone',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
    }),
  ],
});
