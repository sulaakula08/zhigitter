// Знак «Мүмкін»: буква М как маршрут — точка «ты здесь» и кольцо-цель. Чистый SVG, без шрифтов.
export const LOGO_PATH = 'M8.5 22V11.5l7.5 7 7.5-7V22';
export const logoMark = (cls = 'logo-svg') => `<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true">
  <path d="${LOGO_PATH}" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="8.5" cy="22.5" r="2.9" fill="currentColor"/>
  <circle cx="23.5" cy="22.5" r="2.6" fill="var(--mark-bg, #c8f03c)" stroke="currentColor" stroke-width="2.2"/>
</svg>`;
