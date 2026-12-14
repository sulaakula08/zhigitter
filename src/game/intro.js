// Интро: ночная Караганда (терриконы, шахтный копёр, панельки), к платформе приходит поезд Local Mode.
// Сцена — один SVG, вся хореография — таймлайн GSAP. Центр сцены (двери вагона) — x=800,
// поэтому на узком телефоне (обрезка по краям) главное всегда в кадре.
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { sfx, buzz } from './sound.js';

gsap.registerPlugin(SplitText);

// Детерминированный «рандом», чтобы окна и звёзды не прыгали между перерисовками
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function stars() {
  seed = 7;
  return Array.from({ length: 70 }, () => `<circle class="star" cx="${(rnd() * 1600) | 0}" cy="${(rnd() * 420) | 0}" r="${(0.6 + rnd() * 1.6).toFixed(1)}" opacity="${(0.3 + rnd() * 0.7).toFixed(2)}"/>`).join('');
}

/** Панельки с окнами: часть окон загорается при старте. */
function blocks() {
  seed = 11;
  const out = [];
  let x = 470;
  while (x < 1560) {
    const w = 90 + ((rnd() * 70) | 0);
    const h = 120 + ((rnd() * 170) | 0);
    const top = 700 - h;
    out.push(`<rect x="${x}" y="${top}" width="${w}" height="${h}" fill="#0e1130"/>`);
    for (let wy = top + 14; wy < 690; wy += 22) {
      for (let wx = x + 10; wx < x + w - 12; wx += 18) {
        if (rnd() < 0.55) out.push(`<rect class="win" x="${wx}" y="${wy}" width="9" height="12" rx="1"/>`);
      }
    }
    x += w + 8 + ((rnd() * 30) | 0);
  }
  return out.join('');
}

/** Окна вагона. */
function carWindows(x0, x1, skipFrom, skipTo) {
  const out = [];
  for (let x = x0; x < x1; x += 74) {
    if (x + 50 > skipFrom && x < skipTo) continue;
    out.push(`<rect x="${x}" y="612" width="52" height="40" rx="8" fill="url(#winLit)"/>`);
  }
  return out.join('');
}

export function introScene() {
  return `<svg class="intro-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05060f"/><stop offset=".6" stop-color="#121640"/><stop offset="1" stop-color="#2a1d4a"/></linearGradient>
    <radialGradient id="moonGlow"><stop offset="0" stop-color="#ffd59a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd59a" stop-opacity="0"/></radialGradient>
    <radialGradient id="lamp"><stop offset="0" stop-color="#ffb347" stop-opacity=".55"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
    <linearGradient id="beam" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff6c8" stop-opacity=".85"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></linearGradient>
    <linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9ecf6"/><stop offset="1" stop-color="#aab1c9"/></linearGradient>
    <linearGradient id="winLit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2c4"/><stop offset="1" stop-color="#ffc46b"/></linearGradient>
    <linearGradient id="inside" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7d6"/><stop offset="1" stop-color="#ffcf6b"/></linearGradient>
    <linearGradient id="heap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e2350"/><stop offset="1" stop-color="#0c0f27"/></linearGradient>
  </defs>
  <rect width="1600" height="900" fill="url(#sky)"/>
  <g class="stars">${stars()}</g>
  <circle cx="1010" cy="190" r="160" fill="url(#moonGlow)"/>
  <circle class="moon" cx="1010" cy="190" r="54" fill="#ffe2b0"/>
  <!-- Терриконы -->
  <path d="M260 700 L540 432 Q565 412 590 432 L880 700 Z" fill="url(#heap)"/>
  <path d="M900 700 L1110 470 Q1132 452 1154 470 L1420 700 Z" fill="url(#heap)" opacity=".85"/>
  <path d="M-40 700 L170 520 Q186 508 202 520 L420 700 Z" fill="url(#heap)" opacity=".7"/>
  <!-- Шахтный копёр -->
  <g class="kopyor" stroke="#2a3070" stroke-width="7" fill="none" stroke-linecap="round">
    <path d="M610 700 L660 420 L710 700"/><path d="M626 610 H694 M640 530 H680 M650 470 H670"/><path d="M660 420 L760 700" stroke-width="5"/>
    <g class="wheel" style="transform-origin:660px 404px"><circle cx="660" cy="404" r="30"/><path d="M630 404 H690 M660 374 V434 M639 383 L681 425 M681 383 L639 425" stroke-width="4"/></g>
    <circle class="kop-light" cx="660" cy="372" r="5" fill="#ff5d5d" stroke="none"/>
  </g>
  <g class="city">${blocks()}</g>
  <!-- Платформа -->
  <rect y="700" width="1600" height="200" fill="#080a19"/>
  <rect y="738" width="1600" height="6" fill="#1a1e3d"/>
  <rect y="752" width="1600" height="4" fill="#1a1e3d"/>
  <rect y="770" width="1600" height="130" fill="#0d1024"/>
  <path d="M0 774 H1600" stroke="#ffc83d" stroke-width="5" stroke-dasharray="26 18" opacity=".8"/>
  ${[180, 520, 1080, 1440].map((x) => `<g class="lampg"><circle cx="${x}" cy="560" r="120" fill="url(#lamp)"/><rect x="${x - 3}" y="560" width="6" height="214" fill="#1c2042"/><rect x="${x - 22}" y="552" width="44" height="10" rx="5" fill="#ffcf7a"/></g>`).join('')}
  <g class="sign"><rect x="1150" y="470" width="300" height="70" rx="10" fill="#05060c" stroke="#2a2f55" stroke-width="3"/><text x="1300" y="502" text-anchor="middle" fill="#ffb703" font-family="Unbounded Variable, sans-serif" font-weight="800" font-size="26">ҚАРАҒАНДЫ</text><text x="1300" y="528" text-anchor="middle" fill="#ffb70399" font-family="Onest Variable, sans-serif" font-weight="700" font-size="17" letter-spacing="3">КАРАГАНДА · ПУТЬ 1</text></g>
  <!-- Поезд: дверь первого вагона ровно на x=800 -->
  <g class="train">
    <polygon class="beam" points="372,690 -300,600 -300,800" fill="url(#beam)"/>
    <path d="M470 585 H1150 V735 H420 Q400 735 400 712 L404 660 Q412 598 470 585 Z" fill="url(#body)"/>
    <path d="M412 640 Q420 602 470 596 H520 V650 H412 Z" fill="#1a2038"/>
    <rect x="1160" y="585" width="760" height="150" fill="url(#body)"/>
    <rect x="400" y="696" width="1520" height="12" fill="#c8f03c"/>
    <rect x="400" y="710" width="1520" height="4" fill="#6e4cff"/>
    ${carWindows(540, 1140, 760, 840)}${carWindows(1180, 1900, 0, 0)}
    <rect class="door-in" x="770" y="600" width="60" height="128" rx="4" fill="url(#inside)"/>
    <rect class="door l" x="770" y="600" width="30" height="128" rx="3" fill="#cfd5e6" stroke="#8b93ad" stroke-width="2"/>
    <rect class="door r" x="800" y="600" width="30" height="128" rx="3" fill="#cfd5e6" stroke="#8b93ad" stroke-width="2"/>
    <rect x="779" y="612" width="12" height="40" rx="3" fill="#ffe7a8"/><rect x="809" y="612" width="12" height="40" rx="3" fill="#ffe7a8"/>
    <text x="960" y="684" fill="#1a2038" font-family="Unbounded Variable, sans-serif" font-weight="800" font-size="20" letter-spacing="2">LOCAL MODE</text>
    <text x="1560" y="684" fill="#1a2038" font-family="Unbounded Variable, sans-serif" font-weight="800" font-size="20" letter-spacing="2">KRG · 2031</text>
    <circle cx="414" cy="690" r="9" fill="#fff6c8"/>
    <g fill="#141832">${[480, 600, 1000, 1100, 1220, 1340, 1700, 1820].map((x) => `<circle cx="${x}" cy="740" r="16"/>`).join('')}</g>
  </g>
  <rect class="fade" width="1600" height="900" fill="#05060f" opacity="0"/>
</svg>`;
}

/**
 * Запуск хореографии. fast — повторный визит: поезд уже стоит у платформы.
 * Возвращает объект с методами skip() и board() (открыть двери и уйти дальше).
 */
export function playIntro(root, { fast = false, reduced = false, onBoard }) {
  const q = (s) => root.querySelector(s);
  const qa = (s) => root.querySelectorAll(s);
  const ctx = gsap.context(() => {});
  const wins = [...qa('.win')];
  gsap.set(wins, { fill: '#ffcf6b', opacity: 0 });

  // Вечное: колесо копра крутится, звёзды мерцают, огонёк на вышке мигает, окна живут своей жизнью
  if (!reduced) {
    ctx.add(() => {
      gsap.to(q('.wheel'), { rotation: 360, duration: 9, repeat: -1, ease: 'none', svgOrigin: '660 404' });
      gsap.to(qa('.star'), { opacity: 0.15, duration: () => 1 + Math.random() * 2, repeat: -1, yoyo: true, stagger: { each: 0.05, from: 'random' } });
      gsap.to(q('.kop-light'), { opacity: 0.1, duration: 0.6, repeat: -1, yoyo: true, ease: 'steps(1)' });
      gsap.to(wins.filter((_, i) => i % 9 === 0), { opacity: 0.15, duration: 2.4, repeat: -1, yoyo: true, repeatDelay: 3, stagger: { each: 0.7, from: 'random' } });
    });
  }

  const split = SplitText.create(q('.intro-h1'), { type: 'chars,words', charsClass: 'ch', wordsClass: 'w' });
  const ui = qa('.intro-ui > :not(.intro-h1)');
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });

  if (fast || reduced) {
    gsap.set(wins, { opacity: (i) => (i % 3 ? 0.9 : 0.25) });
    gsap.set(q('.train'), { x: 0 });
    gsap.set(q('.beam'), { opacity: 0.35 });
    if (!reduced) tl.from(split.chars, { yPercent: 110, opacity: 0, stagger: 0.015, duration: 0.5 }).from(ui, { y: 16, opacity: 0, stagger: 0.06, duration: 0.4 }, '<0.2');
  } else {
    gsap.set(q('.train'), { x: 2100 });
    gsap.set(q('.beam'), { opacity: 0 });
    gsap.set(split.chars, { yPercent: 110, opacity: 0 });
    gsap.set(ui, { y: 18, opacity: 0 });
    tl.to(wins, { opacity: (i) => (i % 3 ? 0.9 : 0.25), duration: 0.08, stagger: { each: 0.012, from: 'random' } }, 0)
      .to(q('.beam'), { opacity: 0.9, duration: 0.6 }, 0.6)
      .add(() => { sfx('horn'); }, 0.7)
      .to(q('.train'), { x: 0, duration: 3.1, ease: 'expo.out' }, 0.7)
      .add(() => { for (let k = 0; k < 6; k++) setTimeout(() => sfx('clack'), k * 230); }, 0.75)
      .to(q('.train'), { y: 2, duration: 0.12, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 3.2)
      .to(q('.beam'), { opacity: 0.35, duration: 0.8 }, 3.3)
      .add(() => sfx('chime'), 3.4)
      .to(split.chars, { yPercent: 0, opacity: 1, stagger: 0.02, duration: 0.6 }, 2.2)
      .to(ui, { y: 0, opacity: 1, stagger: 0.08, duration: 0.5 }, 2.8);
  }
  tl.play();

  return {
    /** Колбэк, когда хореография доиграла. */
    done: (fn) => (tl.progress() === 1 ? fn() : tl.eventCallback('onComplete', fn)),
    skip: () => tl.progress(1),
    /** Двери открываются, камера «входит» в вагон, затем onBoard. */
    async board() {
      tl.progress(1);
      sfx('chime');
      buzz(30);
      if (reduced) { onBoard(); return; }
      const svg = q('.intro-svg');
      const door = q('.door-in').getBoundingClientRect();
      const box = svg.getBoundingClientRect();
      const ox = ((door.left + door.width / 2 - box.left) / box.width) * 100;
      const oy = ((door.top + door.height / 2 - box.top) / box.height) * 100;
      const out = gsap.timeline({ onComplete: () => { ctx.revert(); onBoard(); } });
      out.to(q('.door.l'), { x: -30, duration: 0.55, ease: 'power2.inOut' })
        .to(q('.door.r'), { x: 30, duration: 0.55, ease: 'power2.inOut' }, '<')
        .to(q('.intro-ui'), { opacity: 0, y: -20, duration: 0.35 }, '<')
        .to(svg, { scale: 9, transformOrigin: `${ox}% ${oy}%`, duration: 1.1, ease: 'power3.in' }, '+=0.1')
        .to(q('.fade'), { opacity: 1, duration: 0.35 }, '-=0.35');
    },
    kill: () => { tl.kill(); ctx.revert(); split.revert(); },
  };
}
