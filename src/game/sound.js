// Звуки вокзала: крошечный синтезатор zzfx (≈1 КБ), без аудиофайлов.
// Грузится только после первого касания (иначе браузер блокирует звук). Выключатель — в шапке игры.
const KEY = 'localmode:sound';
let on = localStorage.getItem(KEY) !== 'off';
let zz = null;
let loading = null;

const FX = {
  tap: [0.4, 0, 900, 0, 0.01, 0.02, 0, 1.6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.6],
  flap: [0.25, 0.1, 1400, 0, 0, 0.01, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0.2],
  chime: [0.6, 0, 660, 0.01, 0.25, 0.5, 0, 1.4, 0, 0, 330, 0.18],
  horn: [0.7, 0, 180, 0.05, 0.5, 0.35, 2, 1.2, 0, 0, 0, 0, 0, 0.3, 0, 0, 0, 0.8, 0.1],
  clack: [0.35, 0.2, 90, 0, 0.01, 0.06, 4, 2, 0, 0, 0, 0, 0, 0.8],
  stamp: [1, 0, 70, 0.01, 0.03, 0.2, 4, 2.6, 0, 0, 0, 0, 0, 1.4, 0, 0.3],
  ring: [0.5, 0, 880, 0.01, 0.12, 0.08, 0, 1, 0, 0, 220, 0.06, 0.06],
  evolve: [0.7, 0, 300, 0.05, 0.5, 0.4, 0, 1.6, 6, 0, 200, 0.1, 0.1],
  ok: [0.5, 0, 520, 0.01, 0.1, 0.25, 0, 1.4, 0, 0, 260, 0.08],
};

async function load() {
  if (zz) return zz;
  loading ||= import('zzfx').then((m) => { zz = m; m.ZZFX.audioContext.resume?.(); return m; }).catch(() => null);
  return loading;
}

/** Сыграть звук по имени (тихо игнорирует ошибки и выключенный звук). */
export function sfx(name) {
  if (!on || !FX[name]) return;
  if (zz) { try { zz.zzfx(...FX[name]); } catch { /* нет аудио */ } return; }
  load().then((m) => { try { m?.zzfx(...FX[name]); } catch { /* нет аудио */ } });
}

/** Лёгкая вибрация на телефонах. */
export const buzz = (p) => { try { if (on && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* нет вибрации */ } };

export const soundOn = () => on;
export function toggleSound() {
  on = !on;
  localStorage.setItem(KEY, on ? 'on' : 'off');
  if (on) { load(); sfx('tap'); }
  return on;
}

// Первое касание «разблокирует» аудио
addEventListener('pointerdown', () => { if (on) load(); }, { once: true });
