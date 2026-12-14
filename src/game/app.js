// мүмкін · Local Mode — игра-поезд по профессиям Караганды. Главная страница сайта.
// Путь: интро (поезд приходит) → билет → интуиция → карта города (8 станций) → итоги →
// звонок наставнику (ИИ-репетиция) → проездной в реальность: разговор, задача, встреча, проба.
import '@fontsource-variable/unbounded';
import '@fontsource-variable/onest';
import '@fontsource/pixelify-sans/600.css';
import './game.css';
import '../pwa.js';
import { logoMark } from '../logo.js';
import { gsap } from 'gsap';
import confetti from 'canvas-confetti';
import { toPng } from 'html-to-image';
import { STATIONS, STATS, LINES, FINAL_ADJ, TXT, GUESS_IDS } from './content.js';
import { newRun, choose, form, stageOf, topStation, astSalary, yearLeft, guessHits, NEED_FOR_TERMINAL } from './logic.js';
import { sprite, TRAIN } from './sprite.js';
import { MENTORS, offlineAnswer } from './mentors.js';
import { VIEW, DISTRICTS, WATER, HEAPS, STREETS, STOPS, LINE_PATH } from './karaganda.js';
import { introScene, playIntro } from './intro.js';
import { sfx, buzz, soundOn, toggleSound } from './sound.js';
import { AMBASSADORS, OPPS, SLOTS } from '../data.js';
import { requestCode } from '../logic.js';
import {
  createIcons, Pickaxe, Zap, CodeXml, ChartColumn, Stethoscope, School, Landmark, Palette, Brain, Wrench, Users, Flag,
  Copy, Download, RotateCcw, Check, ArrowRight, ExternalLink, TrainFront, Phone, PhoneOff, Send, Volume2, VolumeX,
  Ticket, MapPin, MessageCircle, Lock, Sparkles, Stamp, ClipboardCheck, Hammer, X, Briefcase,
} from 'lucide';
import { siTelegram, siWhatsapp } from 'simple-icons';

const GI = {
  Pickaxe, Zap, CodeXml, ChartColumn, Stethoscope, School, Landmark, Palette, Brain, Wrench, Users, Flag, Copy, Download, RotateCcw,
  Check, ArrowRight, ExternalLink, TrainFront, Phone, PhoneOff, Send, Volume2, VolumeX, Ticket, MapPin, MessageCircle, Lock, Sparkles,
  Stamp, ClipboardCheck, Hammer, X, Briefcase,
};
const ic = (name) => `<i data-lucide="${name}"></i>`;
const brand = (si) => `<svg class="brand" viewBox="0 0 24 24" fill="#${si.hex}" aria-hidden="true"><path d="${si.path}"/></svg>`;
const icons = (root) => createIcons({ icons: GI, root });

/* ================= Состояние: только localStorage ================= */
const KEY = 'localmode:v2';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lang = localStorage.getItem('mumkin:lang') === 'kz' ? 'kz' : 'ru';
const blankPass = () => ({ rehearsal: false, taskText: null, talk: null, task: null, meet: null, trial: null, note: '', open: 'talk', slot: {} });
const blank = () => ({ screen: 'intro', run: newRun(), call: null, pass: blankPass() });
let G = (() => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return s ? { ...blank(), ...s, pass: { ...blankPass(), ...s.pass } } : blank();
  } catch { return blank(); }
})();
const save = () => localStorage.setItem(KEY, JSON.stringify(G));

const t = (k, v) => { let s = TXT[lang][k] ?? TXT.ru[k] ?? k; if (v) for (const [a, b] of Object.entries(v)) s = s.replaceAll(`{${a}}`, b); return s; };
const L = (o) => (o ? o[lang] ?? o.ru : '');
const fmt = (n) => new Intl.NumberFormat('ru-RU').format(n);
const money = (k) => (Math.abs(k) >= 1000 ? `${(Math.abs(k) / 1000).toFixed(1).replace('.', ',')} млн ₸` : `${fmt(Math.abs(k))} ${lang === 'kz' ? 'мың ₸' : 'тыс. ₸'}`);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
const st = (id) => STATIONS.find((s) => s.id === id);
const lineOf = () => form(G.run).line || 'it';
const amb = () => AMBASSADORS.find((a) => a.id === MENTORS[lineOf()].amb);
const firstName = (a) => L(a.name).split(',')[0];

/** Уборка таймеров/анимаций экрана при перерисовке. */
let cleanups = [];
const onCleanup = (fn) => cleanups.push(fn);

function formTitle(f) {
  if (f.stage === 0 || !f.line) return t('stage0');
  const base = L(LINES[f.line]);
  return f.stage >= 2 ? `${base}-${L(FINAL_ADJ[f.stat])}` : base;
}

function toast(text) {
  $('.g-toast')?.remove();
  const el = document.createElement('div');
  el.className = 'g-toast';
  el.textContent = text;
  document.body.append(el);
  if (!reduced) gsap.from(el, { y: 16, opacity: 0, duration: 0.3 });
  setTimeout(() => el.remove(), 2600);
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); } catch { /* старый браузер */ }
  toast(t('copied'));
}

/** Шаг попадает и в «Мои шаги» на сайте-инструментах (общий localStorage). */
function addSiteStep(step) {
  try {
    const k = 'mumkin:v2';
    const S = JSON.parse(localStorage.getItem(k) || 'null') || { profile: null, before: null, after: null, steps: [], sus: null, reports: 0, plan: null };
    S.steps = [{ ...step, status: 'sent', at: Date.now() }, ...(S.steps || [])];
    localStorage.setItem(k, JSON.stringify(S));
  } catch { /* хранилище недоступно */ }
}

/* ================= Табло с перекидными буквами ================= */
const FLAP = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ0123456789ӘҒҚҢӨҰҮІ';
function flapIn(root, delay = 0) {
  $$('[data-flap]', root).forEach((el, n) => {
    const target = el.dataset.flap;
    if (reduced) { el.textContent = target; return; }
    el.textContent = target.replace(/\S/g, ' ');
    const start = setTimeout(() => {
      let frame = 0;
      const settle = 6 + n * 3;
      const iv = setInterval(() => {
        frame++;
        if (frame % 3 === 0) sfx('flap');
        el.textContent = [...target].map((ch, i) => (ch === ' ' || frame > settle + i ? ch : FLAP[(Math.random() * FLAP.length) | 0])).join('');
        if (frame > settle + target.length) { clearInterval(iv); el.textContent = target; }
      }, 38);
      onCleanup(() => clearInterval(iv));
    }, delay);
    onCleanup(() => clearTimeout(start));
  });
}

/* ================= Экраны ================= */
const screens = {};

/* ---------- 0. Интро: ночная Караганда, приходит поезд ---------- */
screens.intro = () => {
  const rows = [
    { dir: t('dir_krg'), status: t('st_board'), go: true },
    { dir: t('dir_ast'), status: t('st_later') },
    { dir: t('dir_ala'), status: t('st_later') },
  ];
  return `<section class="intro">
    ${introScene()}
    <div class="intro-ui">
      <span class="kicker">${t('intro_kicker')}</span>
      <h1 class="intro-h1">${t('intro_h1')}</h1>
      <p class="intro-sub">${t('intro_sub')}</p>
      <div class="mini-board" role="list">
        ${rows.map((r) => `<button class="mb-row ${r.go ? 'go' : 'later'}" data-row="${r.go ? 'go' : 'later'}" role="listitem">
          <span class="mb-dir" data-flap="${esc(r.dir.toUpperCase())}"></span><span class="mb-st"><i></i>${r.status}</span></button>`).join('')}
      </div>
      <button class="g-btn lime big" data-go>${ic('train-front')}${t('intro_go')}</button>
    </div>
    <button class="intro-skip" data-skip>${t('intro_skip')}</button>
  </section>`;
};
screens.intro.after = (root) => {
  const fast = !!sessionStorage.getItem('lm:intro');
  sessionStorage.setItem('lm:intro', '1');
  const next = () => go(!G.run.who ? 'ticket' : G.run.guesses || G.run.guessSkipped ? 'map' : 'guess');
  const ctrl = playIntro(root, { fast, reduced, onBoard: next });
  onCleanup(() => ctrl.kill());
  ctrl.done(() => $('[data-skip]', root)?.remove());
  flapIn(root, fast ? 200 : 2600);
  root.addEventListener('click', (e) => {
    const r = e.target.closest('[data-row]');
    if (r?.dataset.row === 'later') { toast(t('later_toast')); gsap.fromTo(r, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.3)' }); return; }
    if (e.target.closest('[data-skip]')) { ctrl.skip(); $('[data-skip]', root).remove(); return; }
    if (r || e.target.closest('[data-go]')) { $$('button', root).forEach((b) => (b.disabled = true)); ctrl.board(); }
  });
};

/* ---------- 1. Билет ---------- */
screens.ticket = () => `<section class="ticket-scr">
  <div class="ticket">
    <div class="tk-head"><span class="pix">${t('ticket').toUpperCase()} № ${String(Date.now()).slice(-6)}</span><span class="tk-logo">LOCAL MODE</span></div>
    <div class="tk-grid">
      <div><small>${t('passenger')}</small><b>${t('anon')}</b></div>
      <div><small>${t('route')}</small><b>${t('route_v')}</b></div>
      <div><small>${t('col_track')}</small><b class="pix">1</b></div>
      <div><small>${t('col_time')}</small><b class="pix">10:00</b></div>
    </div>
    <div class="tk-perf"></div>
    <p class="tk-q">${t('who')}</p>
    <div class="tk-who">${['school', 'local', 'away'].map((w) => `<button class="chip ${G.run.who === w ? 'on' : ''}" data-who="${w}">${t('who_' + w)}</button>`).join('')}</div>
    <button class="g-btn lime block" data-board ${G.run.who ? '' : 'disabled'}>${t('board_btn')} ${ic('arrow-right')}</button>
    <div class="tk-barcode" aria-hidden="true">${Array.from({ length: 42 }, (_, i) => `<i style="width:${1 + ((i * 7) % 4)}px"></i>`).join('')}</div>
  </div>
</section>`;
screens.ticket.after = (root) => {
  if (!reduced) gsap.from($('.ticket', root), { y: 60, rotate: -4, opacity: 0, duration: 0.7, ease: 'back.out(1.4)' });
  root.addEventListener('click', async (e) => {
    const w = e.target.closest('[data-who]');
    if (w) { sfx('tap'); G.run.who = w.dataset.who; save(); $$('[data-who]', root).forEach((b) => b.classList.toggle('on', b === w)); $('[data-board]', root).disabled = false; return; }
    if (e.target.closest('[data-board]')) {
      const tk = $('.ticket', root);
      tk.classList.add('punched');
      sfx('stamp'); buzz(40);
      if (!reduced) await gsap.timeline().to(tk, { y: -10, scale: 0.97, duration: 0.12 }).to(tk, { y: 0, scale: 1, duration: 0.2 }).to(tk, { x: -80, opacity: 0, duration: 0.35, ease: 'power2.in' });
      go(G.run.guesses || G.run.guessSkipped ? 'map' : 'guess');
    }
  });
};

/* ---------- 2. Интуиция ---------- */
const guessDraft = {};
screens.guess = () => `<section class="guess-scr wrapc">
  <span class="kicker">${t('guess_h').toUpperCase()}</span>
  <h2 class="g-h2">${t('guess_q')}</h2>
  <p class="muted">${t('guess_sub')}</p>
  <div class="guesses">${GUESS_IDS.map((id) => {
    guessDraft[id] ??= 250;
    return `<label class="guess" style="--c:${LINES[st(id).line].color}"><span class="g-emo">${ic(st(id).icon)}</span><span class="g-name">${L(st(id).name)}</span>
      <b class="pix" data-gv="${id}">${guessDraft[id]}</b><small>${t('per_month')}</small>
      <input type="range" min="80" max="900" step="10" value="${guessDraft[id]}" data-g="${id}" style="--p:${((guessDraft[id] - 80) / 820) * 100}%"></label>`;
  }).join('')}</div>
  <div class="row-btns"><button class="g-btn ghost" data-skip>${t('skip')}</button><button class="g-btn lime" data-gogo>${t('guess_go')} ${ic('arrow-right')}</button></div>
</section>`;
screens.guess.after = (root) => {
  if (!reduced) gsap.from($$('.guess', root), { y: 24, opacity: 0, stagger: 0.08, duration: 0.5, ease: 'power3.out' });
  root.addEventListener('input', (e) => {
    const id = e.target.dataset.g;
    if (!id) return;
    guessDraft[id] = +e.target.value;
    e.target.style.setProperty('--p', `${((guessDraft[id] - 80) / 820) * 100}%`);
    $(`[data-gv="${id}"]`, root).textContent = e.target.value;
    if (guessDraft[id] % 50 === 0) sfx('tap');
  });
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-skip]')) { G.run.guesses = null; G.run.guessSkipped = true; go('map'); }
    if (e.target.closest('[data-gogo]')) { G.run.guesses = { ...guessDraft }; go('map'); }
  });
};

/* ---------- 3. Карта Караганды ---------- */
function hud() {
  const f = form(G.run);
  return `<aside class="hud">
    <div class="hud-char">${sprite(f, 'bob')}</div>
    <div class="hud-info">
      <span class="kicker pix">LV ${f.stage}</span>
      <b class="hud-name">${formTitle(f)}</b>
      <div class="stats">${Object.entries(STATS).map(([k, s]) => `<span class="stat" title="${L(s)}">${ic(s.icon)}<i style="--v:${Math.min(100, G.run.stats[k] * 12)}%"></i><b class="pix">${G.run.stats[k]}</b></span>`).join('')}</div>
    </div>
    <div class="hud-found"><span class="pix">${G.run.found.length}/${STATIONS.length}</span><small>${t('found')}</small></div>
  </aside>`;
}

const pct = (v, of) => `${(v / of) * 100}%`;
function mapMarkup() {
  const found = new Set(G.run.found);
  const litDistricts = new Map();
  for (const id of G.run.found) litDistricts.set(STOPS[id].d, LINES[st(id).line].color);
  const n = G.run.found.length;
  const left = Math.max(0, NEED_FOR_TERMINAL - n);
  return `<div class="kmap">
    <svg viewBox="0 0 ${VIEW.w} ${VIEW.h}" aria-hidden="true">
      <defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter></defs>
      ${DISTRICTS.map((d) => `<polygon class="dist ${litDistricts.has(d.id) ? 'lit' : ''}" data-d="${d.id}" points="${d.pts}" style="--c:${litDistricts.get(d.id) || '#c8f03c'}"/>`).join('')}
      ${WATER.map((w) => `<path class="water" d="${w}"/>`).join('')}
      ${STREETS.map((s) => `<path class="street" d="${s}"/>`).join('')}
      ${HEAPS.map(([x, y, k]) => `<path class="heap" d="M${x - 16 * k} ${y} L${x} ${y - 18 * k} L${x + 16 * k} ${y} Z"/>`).join('')}
      ${DISTRICTS.map((d) => `<text class="d-name ${litDistricts.has(d.id) ? 'lit' : ''}" x="${d.lx}" y="${d.ly}" text-anchor="middle">${esc(L(d.name).toUpperCase())}</text>`).join('')}
      <path class="rail-bed" d="${LINE_PATH}"/>
      <path class="rail-ties" d="${LINE_PATH}"/>
      <path class="rail-lit" d="${LINE_PATH}" filter="url(#glow)"/>
      <path class="rail-lit core" d="${LINE_PATH}"/>
      <g class="m-train"><g class="m-train-r">
        <rect x="-15" y="-7" width="30" height="14" rx="5" fill="#e9ecf6"/><rect x="-15" y="2" width="30" height="3" fill="#c8f03c"/>
        <rect x="6" y="-5" width="7" height="6" rx="2" fill="#1a2038"/><rect x="-11" y="-5" width="5" height="5" rx="1" fill="#ffcf6b"/><rect x="-4" y="-5" width="5" height="5" rx="1" fill="#ffcf6b"/>
        <circle cx="15" cy="0" r="2.4" fill="#fff6c8"/></g></g>
    </svg>
    <span class="m-node start" style="left:${pct(STOPS.start.x, VIEW.w)};top:${pct(STOPS.start.y, VIEW.h)}"><i>${ic('train-front')}</i><em>${t('map_start')}</em></span>
    ${STATIONS.map((s) => {
      const on = found.has(s.id);
      const p = STOPS[s.id];
      const flip = p.x > 230 ? 'flip' : '';
      return `<button class="m-node ${on ? 'found' : ''} ${G.run.at === s.id ? 'here' : ''} ${flip}" data-stn="${s.id}" style="left:${pct(p.x, VIEW.w)};top:${pct(p.y, VIEW.h)};--c:${LINES[s.line].color}" aria-label="${esc(on ? L(s.name) : L(s.place))}">
        <i>${on ? ic(s.icon) : '<b class="pix">?</b>'}</i><em>${on ? esc(L(s.name)) : esc(L(s.place))}${on ? `<small class="pix">${s.salary}</small>` : ''}</em></button>`;
    }).join('')}
    <button class="m-node end ${left ? 'locked' : 'open'}" data-term style="left:${pct(STOPS.end.x, VIEW.w)};top:${pct(STOPS.end.y, VIEW.h)}">
      <i>${left ? ic('lock') : ic('flag')}</i><em>${t('terminal')} · 2031<small>${left ? t('terminal_lock', { n: left }) : t('terminal_go')}</small></em></button>
    <span class="m-scheme">${t('map_scheme')}</span>
  </div>`;
}

screens.map = () => `<section class="map-scr">
  ${hud()}
  <div class="map-col">
    <div class="map-head"><h2 class="g-h2">${t('map_h')}</h2><p class="muted">${t('map_hint')}</p></div>
    ${mapMarkup()}
  </div>
</section>`;

/** Геометрия линии: длина и «километр» каждой станции. */
function geometry(root) {
  const path = $('.rail-bed', root);
  const len = path.getTotalLength();
  const dist = {};
  const samples = [];
  for (let i = 0; i <= 600; i++) { const p = path.getPointAtLength((len * i) / 600); samples.push([p.x, p.y, (len * i) / 600]); }
  for (const [id, s] of Object.entries(STOPS)) {
    let best = samples[0];
    for (const p of samples) if (Math.hypot(p[0] - s.x, p[1] - s.y) < Math.hypot(best[0] - s.x, best[1] - s.y)) best = p;
    dist[id] = best[2];
  }
  return { path, len, dist };
}

screens.map.after = (root) => {
  const geo = geometry(root);
  const train = $('.m-train', root);
  const trainR = $('.m-train-r', root);
  const lit = $$('.rail-lit', root);
  const reach = () => Math.max(0, ...[...G.run.found, G.run.at].filter(Boolean).map((id) => geo.dist[id]));
  const pos = { d: geo.dist[G.run.at || 'start'] };
  const place = () => {
    const p = geo.path.getPointAtLength(pos.d);
    const q = geo.path.getPointAtLength(Math.min(geo.len, pos.d + 1));
    const back = geo.path.getPointAtLength(Math.max(0, pos.d - 1));
    const a = (Math.atan2(q.y - back.y, q.x - back.x) * 180) / Math.PI;
    train.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
    trainR.setAttribute('transform', `rotate(${a.toFixed(1)})`);
  };
  lit.forEach((l) => { l.style.strokeDasharray = geo.len; l.style.strokeDashoffset = geo.len - reach(); });
  place();
  if (!reduced) {
    gsap.from($$('.m-node', root), { scale: 0, opacity: 0, stagger: 0.04, duration: 0.45, ease: 'back.out(2)', delay: 0.15 });
    gsap.from($$('.dist', root), { opacity: 0, duration: 0.8, stagger: 0.05 });
    if (G.fresh) { // только что открыта станция: район «загорается»
      const d = $(`.dist[data-d="${STOPS[G.fresh].d}"]`, root);
      if (d) gsap.fromTo(d, { fillOpacity: 0.6 }, { fillOpacity: 0.2, duration: 1.4, ease: 'power2.out' });
      G.fresh = null;
    }
  }

  let moving = false;
  async function travel(to) {
    const target = geo.dist[to];
    if (reduced) { pos.d = target; place(); return; }
    const dur = Math.min(2.2, 0.5 + Math.abs(target - pos.d) / 420);
    const clack = setInterval(() => sfx('clack'), 260);
    await gsap.to(pos, { d: target, duration: dur, ease: 'power2.inOut', onUpdate: place });
    clearInterval(clack);
    const rd = Math.max(reach(), target);
    lit.forEach((l) => gsap.to(l, { strokeDashoffset: geo.len - rd, duration: 0.6 }));
  }

  root.addEventListener('click', async (e) => {
    if (moving) return;
    const s = e.target.closest('[data-stn]');
    if (s) {
      const id = s.dataset.stn;
      sfx('tap');
      if (G.run.found.includes(id)) { openCard(id, null); return; }
      moving = true;
      s.classList.add('arriving');
      await travel(id);
      moving = false;
      openScene(id);
      return;
    }
    const term = e.target.closest('[data-term]');
    if (term) {
      if (term.classList.contains('locked')) {
        buzz([30, 40, 30]);
        toast(t('terminal_lock_t', { n: NEED_FOR_TERMINAL - G.run.found.length }));
        gsap.fromTo(term, { x: -6 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
        return;
      }
      moving = true;
      await travel('end');
      sfx('chime');
      logRun();
      go('wrapped');
    }
  });
};

/* ---------- Сцена на станции, карточка, эволюция ---------- */
function overlay(html, cls = '') {
  const o = document.createElement('div');
  o.className = `g-over ${cls}`;
  o.innerHTML = `<div class="g-sheet">${html}</div>`;
  document.body.append(o);
  icons(o);
  document.body.style.overflow = 'hidden';
  if (!reduced) gsap.from($('.g-sheet', o), { y: 80, opacity: 0, duration: 0.45, ease: 'power3.out' });
  const close = () => { o.remove(); document.body.style.overflow = ''; };
  return { o, close };
}

function openScene(id) {
  const s = st(id);
  sfx('chime');
  const { o, close } = overlay(`
    <div class="plat-sign" style="--c:${LINES[s.line].color}"><span>${t('arriving').toUpperCase()}</span><b data-flap="${esc(L(s.place).toUpperCase())}"></b></div>
    <div class="scene" style="--c:${LINES[s.line].color}">
      <span class="scene-emo">${ic(s.icon)}</span>
      <span class="kicker">${t('day').toUpperCase()}</span>
      <p class="scene-day">${L(s.day)}</p>
      <p class="scene-q">${L(s.q)}</p>
      <div class="opts">${s.a.map((a, i) => `<button class="opt" data-opt="${i}"><span class="pix">${'AB'[i]}</span>${L(a)}
        <span class="opt-d">${Object.entries(a.d).map(([k, v]) => `${ic(STATS[k].icon)}+${v}`).join(' ')}</span></button>`).join('')}</div>
    </div>`, 'scene-over');
  flapIn(o);
  if (!reduced) gsap.from($$('.opt', o), { x: 30, opacity: 0, stagger: 0.08, duration: 0.4, delay: 0.3 });
  o.addEventListener('click', (e) => {
    const b = e.target.closest('[data-opt]');
    if (!b) return;
    sfx('ok');
    const before = stageOf(G.run);
    G.run = choose(G.run, id, +b.dataset.opt);
    G.fresh = id;
    save();
    close();
    openCard(id, before);
  });
}

function stationCard(s) {
  const ast = astSalary(s);
  return `<div class="dex" style="--c:${LINES[s.line].color}">
    <div class="dex-top"><span class="pix">№${String(STATIONS.indexOf(s) + 1).padStart(2, '0')}</span><span>${L(LINES[s.line]).toUpperCase()}</span></div>
    <div class="dex-emo">${ic(s.icon)}</div>
    <h3>${L(s.name)}</h3><p class="muted">${L(s.place)}</p>
    <div class="dex-pay"><div><small>${t('start_pay')}</small><b class="pix">${s.salary}</b><small>${t('per_month')}</small></div>
      <div class="vs"><small>${t('vs_ast')}</small><b class="pix">${ast}</b></div></div>
    <div class="dex-first"><small>${t('first')}</small><p>${L(s.first)}</p></div>
  </div>`;
}

function openCard(id, stageBefore) {
  const s = st(id);
  const fresh = stageBefore !== null;
  const { o, close } = overlay(`${fresh ? `<p class="reveal-h">${t('reveal')}</p>` : ''}${stationCard(s)}
    <button class="g-btn lime block" data-close>${t('back_map')} ${ic('arrow-right')}</button>`, 'card-over');
  if (fresh && !reduced) {
    gsap.from($('.dex', o), { rotateY: 100, scale: 0.7, duration: 0.8, ease: 'back.out(1.6)' });
    const a = s.a[G.run.choices[id]];
    Object.entries(a.d).forEach(([k, v], i) => floater(`+${v} ${L(STATS[k])}`, i));
  }
  o.addEventListener('click', (e) => {
    if (!e.target.closest('[data-close]') && e.target !== o) return;
    close();
    const after = stageOf(G.run);
    if (fresh && after > stageBefore) evolve(after);
    else render();
  });
}

function floater(text, i) {
  const f = document.createElement('div');
  f.className = 'floater pix';
  f.textContent = text;
  f.style.left = `${36 + i * 16}%`;
  document.body.append(f);
  gsap.fromTo(f, { y: 0, opacity: 1 }, { y: -130, opacity: 0, duration: 1.4, delay: 0.4 + i * 0.15, ease: 'power2.out', onComplete: () => f.remove() });
}

async function evolve(stage) {
  const f = form(G.run);
  const prev = { ...f, stage: stage - 1 };
  const { o, close } = overlay(`<div class="evo">
    <p class="evo-h">${t('evolve').toUpperCase()}</p>
    <div class="evo-char" data-evo>${sprite(prev, 'big')}</div>
    <p class="evo-to">${t('evolve_to')}</p><h2 class="g-h2" data-evo-name style="opacity:0">${formTitle(f)}</h2>
    <button class="g-btn lime block" data-close style="opacity:0">${t('back_map')} ${ic('arrow-right')}</button></div>`, 'evo-over');
  const box = $('[data-evo]', o);
  sfx('evolve'); buzz([60, 40, 60, 40, 120]);
  if (!reduced) for (let k = 0; k < 7; k++) { box.innerHTML = sprite(k % 2 ? f : prev, 'big flash'); await wait(100 + k * 45); }
  box.innerHTML = sprite(f, 'big');
  if (!reduced) {
    gsap.from(box, { scale: 1.5, duration: 0.6, ease: 'elastic.out(1, 0.5)' });
    confetti({ particleCount: 140, spread: 90, origin: { y: 0.55 }, colors: [LINES[f.line].color, '#c8f03c', '#ffffff'] });
  }
  gsap.to([$('[data-evo-name]', o), $('[data-close]', o)], { opacity: 1, duration: 0.4, stagger: 0.15 });
  o.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) { close(); render(); } });
}

/* ---------- 4. Конечная: итоги в стиле Wrapped ---------- */
let story = 0;
function logRun() {
  const log = JSON.parse(localStorage.getItem('localmode:log') || '[]');
  log.push({ who: G.run.who, found: G.run.found.length, line: form(G.run).line, hits: guessHits(G.run.guesses), date: new Date().toISOString().slice(0, 10) });
  localStorage.setItem('localmode:log', JSON.stringify(log.slice(-50)));
}

function storyCards() {
  const f = form(G.run);
  const top = topStation(G.run);
  const y = yearLeft(top);
  const hits = guessHits(G.run.guesses);
  return [
    `<div class="story s1" style="--c:${LINES[f.line].color}" data-share>
      <span class="kicker">${t('w_form').toUpperCase()}</span>
      <div class="story-char">${sprite(f, 'big bob')}</div>
      <h2 class="story-big">${formTitle(f)}</h2>
      <div class="story-stats">${Object.entries(STATS).map(([k, s]) => `<div><span>${ic(s.icon)} ${L(s)}</span><i style="--v:${Math.min(100, G.run.stats[k] * 12)}%"></i><b class="pix">${G.run.stats[k]}</b></div>`).join('')}</div>
      <span class="story-brand">мүмкін · LOCAL MODE</span>
    </div>`,
    `<div class="story s2">
      <span class="kicker">${t('w_found').toUpperCase()}</span>
      <div class="story-num pix">${G.run.found.length}</div><p class="story-of">${t('w_found_of', { n: STATIONS.length })}</p>
      <div class="mini-dex">${STATIONS.map((s) => `<span class="${G.run.found.includes(s.id) ? 'on' : ''}" style="--c:${LINES[s.line].color}">${G.run.found.includes(s.id) ? ic(s.icon) : '?'}</span>`).join('')}</div>
    </div>`,
    `<div class="story s3">
      <span class="kicker">${t('w_money').toUpperCase()}</span>
      <p class="muted">${t('w_money_sub', { job: L(top.name) })}</p>
      ${[['krg', lang === 'kz' ? 'Қарағанды' : 'Караганда', y.krg], ['ast', 'Астана', y.ast]].map(([k, n, v]) => `<div class="m-row ${k}">
        <span>${n}</span><div class="m-bar"><i style="--v:${(Math.max(v, 0) / Math.max(y.krg, y.ast, 1)) * 100}%"></i></div><b class="pix">${v < 0 ? '−' : '+'}${money(v)}</b></div>`).join('')}
      <p class="story-verdict">${t(y.diff >= 0 ? 'w_money_krg' : 'w_money_ast', { sum: money(y.diff) })}</p>
      <p class="muted small">${t('w_money_note')}</p>
    </div>`,
    `<div class="story s4">
      <span class="kicker">${t('w_guess').toUpperCase()}</span>
      ${hits === null ? `<p class="story-of">${t('w_guess_none')}</p>` : `<div class="story-num pix">${hits}/3</div><p class="story-of">${t('w_guess_sub', { n: hits })}</p>
      <div class="g-list">${GUESS_IDS.map((id) => `<div><span>${ic(st(id).icon)} ${L(st(id).name)}</span><span class="muted">${t('you_said')} <b class="pix">${G.run.guesses[id]}</b></span><span>${t('real')} <b class="pix">${st(id).salary}</b></span></div>`).join('')}</div>`}
      <button class="g-btn lime block ring-btn" data-call>${ic('phone')}${t('w_call')}</button>
    </div>`,
  ];
}

screens.wrapped = () => {
  const cards = storyCards();
  story = Math.min(story, cards.length - 1);
  return `<section class="wrapped-scr">
    <div class="bars">${cards.map((_, i) => `<i class="${i < story ? 'done' : i === story ? 'now' : ''}"></i>`).join('')}</div>
    <div class="story-wrap" data-story>${cards[story]}</div>
    <p class="tap-hint muted">${t('tap_next')}</p>
    <div class="row-btns center">${story === 0 ? `<button class="g-btn ghost" data-save>${ic('download')}${t('save_card')}</button>` : ''}</div>
  </section>`;
};
screens.wrapped.after = (root) => {
  const card = $('.story', root);
  if (!reduced) {
    gsap.from(card, { opacity: 0, scale: 0.94, duration: 0.45, ease: 'power3.out' });
    gsap.from($$('.story > *', root), { y: 18, opacity: 0, stagger: 0.06, duration: 0.45, delay: 0.1 });
    if (story === 2) $$('.m-bar i', root).forEach((el) => gsap.from(el, { width: 0, duration: 1, ease: 'power3.out', delay: 0.3 }));
    if (story === 1) gsap.from($('.story-num', root), { textContent: 0, duration: 1, snap: { textContent: 1 }, ease: 'power2.out' });
  }
  root.addEventListener('click', async (e) => {
    if (e.target.closest('[data-call]')) { go('call'); return; }
    if (e.target.closest('[data-save]')) {
      const url = await toPng($('[data-share]', root), { pixelRatio: 3, backgroundColor: '#0b0d1a' });
      const a = document.createElement('a'); a.href = url; a.download = 'local-mode-karaganda.png'; a.click();
      return;
    }
    if (!e.target.closest('[data-story]')) return;
    sfx('tap');
    const left = e.clientX < innerWidth * 0.3;
    story = Math.max(0, Math.min(storyCards().length - 1, story + (left ? -1 : 1)));
    render();
  });
};

/* ---------- 5. Звонок наставнику (ИИ-репетиция) ---------- */
const MAX_Q = 3;
function callState() {
  const line = lineOf();
  if (!G.call || G.call.line !== line) G.call = { line, started: false, msgs: [], asked: 0, ended: false, offline: false };
  return G.call;
}
const avatar = (a, cls = '') => `<span class="ava ${cls}" style="--c:${LINES[lineOf()].color}">${esc(firstName(a)[0])}</span>`;

function bubbles(c) {
  return c.msgs.map((m) => m.kind === 'task'
    ? `<div class="bub task-bub"><span class="kicker">${ic('clipboard-check')} ${t('call_task_h').toUpperCase()}</span><p>${esc(m.text)}</p>
        <button class="g-btn lime block" data-accept>${t('call_task_btn')} ${ic('arrow-right')}</button></div>`
    : `<div class="bub ${m.role === 'user' ? 'me' : 'them'}">${esc(m.text)}</div>`).join('');
}

screens.call = () => {
  const c = callState();
  const a = amb();
  const m = MENTORS[c.line];
  if (!c.started) {
    return `<section class="call-in" style="--c:${LINES[c.line].color}">
      <p class="ci-label">${ic('phone')} ${t('call_in')}</p>
      <div class="ci-ava">${avatar(a, 'big')}<span class="ring r1"></span><span class="ring r2"></span><span class="ring r3"></span></div>
      <h2 class="ci-name">${esc(L(a.name))}</h2>
      <p class="ci-role">${esc(L(m.role))}</p>
      <p class="ci-ai">${ic('sparkles')} ${t('call_ai')}</p>
      <div class="ci-btns">
        <button class="ci-b decline" data-decline aria-label="${t('call_decline')}">${ic('phone-off')}<small>${t('call_decline')}</small></button>
        <button class="ci-b accept" data-accept-call aria-label="${t('call_accept')}">${ic('phone')}<small>${t('call_accept')}</small></button>
      </div>
    </section>`;
  }
  const left = m.qa.filter((x) => !c.msgs.some((y) => y.role === 'user' && y.text === L(x.q)));
  return `<section class="call-chat" style="--c:${LINES[c.line].color}">
    <header class="cc-head">${avatar(a)}<div><b>${esc(L(a.name))}</b><small>${esc(L(m.role))}</small></div>
      <span class="cc-time pix" data-timer>00:00</span></header>
    <p class="cc-ai">${ic('sparkles')} ${t('call_ai')}${c.offline ? ` · ${t('call_offline')}` : ''}</p>
    <div class="cc-msgs" data-msgs>${bubbles(c)}</div>
    ${c.ended ? '' : `<div class="cc-sugg" data-sugg>${left.slice(0, 3).map((x) => `<button class="chip" data-q="${esc(L(x.q))}">${esc(L(x.q))}</button>`).join('')}</div>
    <form class="cc-input" data-form><input name="q" maxlength="200" autocomplete="off" placeholder="${t('call_ph')}"><button class="g-btn lime" aria-label="${t('call_send')}">${ic('send')}</button></form>
    <div class="cc-foot"><span class="muted small">${t('call_left', { n: Math.max(0, MAX_Q - c.asked) })}</span>${c.asked ? `<button class="g-btn ghost sm" data-end>${ic('phone-off')}${t('call_end')}</button>` : ''}</div>`}
  </section>`;
};

async function askMentor(c, q) {
  const history = c.msgs.filter((m) => !m.kind).map((m) => ({ role: m.role, text: m.text }));
  const firstUser = history.findIndex((h) => h.role === 'user');
  const body = { line: c.line, lang, history: history.slice(firstUser) };
  if (!c.offline && navigator.onLine !== false) {
    try {
      const ctrl = new AbortController();
      const to = setTimeout(() => ctrl.abort(), 9000);
      const r = await fetch('/api/mentor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal });
      clearTimeout(to);
      if (r.ok) { const j = await r.json(); if (j.text) return j.text; }
    } catch { /* сеть или ИИ недоступны */ }
    c.offline = true;
  }
  return offlineAnswer(c.line, q, lang);
}

screens.call.after = (root) => {
  const c = callState();
  const m = MENTORS[c.line];
  if (!c.started) {
    // Звонок: рингтон и вибрация, пока не ответишь
    const ring = () => { sfx('ring'); setTimeout(() => sfx('ring'), 180); buzz([200, 100, 200]); };
    ring();
    const iv = setInterval(ring, 1700);
    onCleanup(() => clearInterval(iv));
    if (!reduced) gsap.from($$('.call-in > *', root), { y: 20, opacity: 0, stagger: 0.07, duration: 0.5 });
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-decline]')) { G.call.started = false; go('pass'); }
      if (e.target.closest('[data-accept-call]')) {
        sfx('ok');
        c.started = true; c.t0 = Date.now();
        c.msgs = [{ role: 'model', text: L(m.hello) }];
        save(); render();
      }
    });
    return;
  }
  const box = $('[data-msgs]', root);
  const scrollDown = () => { box.scrollTop = box.scrollHeight; };
  scrollDown(); requestAnimationFrame(scrollDown); setTimeout(scrollDown, 300);
  const timer = $('[data-timer]', root);
  const tick = () => { const s = Math.floor((Date.now() - (c.t0 || Date.now())) / 1000); timer.textContent = `${String((s / 60) | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  tick();
  const iv = setInterval(tick, 1000);
  onCleanup(() => clearInterval(iv));
  if (!reduced) { const last = box.lastElementChild; if (last) gsap.from(last, { y: 14, opacity: 0, duration: 0.35 }); }

  let busy = false;
  async function finish() {
    c.ended = true;
    const task = L(m.task);
    c.msgs.push({ role: 'model', text: t('call_bye') });
    c.msgs.push({ role: 'model', kind: 'task', text: task });
    G.pass.rehearsal = true;
    G.pass.taskText = task;
    save(); sfx('ok'); render({ keep: true });
  }
  async function send(q) {
    if (busy || c.ended || !q.trim()) return;
    busy = true;
    c.msgs.push({ role: 'user', text: q.trim() });
    c.asked++;
    save(); render({ keep: true });
    const nb = $('[data-msgs]');
    const typing = document.createElement('div');
    typing.className = 'bub them typing';
    typing.innerHTML = '<i></i><i></i><i></i>';
    nb.append(typing);
    nb.scrollTo({ top: nb.scrollHeight });
    const [ans] = await Promise.all([askMentor(c, q.trim()), wait(900)]);
    c.msgs.push({ role: 'model', text: ans });
    sfx('tap');
    save();
    busy = false;
    if (c.asked >= MAX_Q) { await wait(500); finish(); } else render({ keep: true });
  }
  root.addEventListener('click', (e) => {
    const s = e.target.closest('[data-q]');
    if (s) send(s.dataset.q);
    if (e.target.closest('[data-end]')) finish();
    if (e.target.closest('[data-accept]')) {
      if (!reduced) confetti({ particleCount: 90, spread: 70, origin: { y: 0.8 }, colors: [LINES[c.line].color, '#c8f03c'] });
      go('pass');
    }
  });
  $('[data-form]', root)?.addEventListener('submit', (e) => { e.preventDefault(); const v = e.target.q.value; e.target.q.value = ''; send(v); });
};

/* ---------- 6. Проездной в реальность: 4 штампа ---------- */
const STAMPS = [
  { id: 'talk', icon: 'phone', type: 'mentor' },
  { id: 'task', icon: 'hammer', type: 'task' },
  { id: 'meet', icon: 'message-circle', type: 'meeting' },
  { id: 'trial', icon: 'briefcase', type: 'trial' },
];
const fieldOpp = (type) => OPPS.find((o) => o.type === type && o.field === lineOf()) || OPPS.find((o) => o.type === type);
const dateStr = (ts) => new Date(ts).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
const shareBtns = (msg) => `<a class="g-btn ghost" target="_blank" rel="noopener" href="https://t.me/share/url?url=${encodeURIComponent('https://zhigitter.vercel.app')}&text=${encodeURIComponent(msg)}">${brand(siTelegram)}${t('tg')}</a>
  <a class="g-btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">${brand(siWhatsapp)}${t('wa')}</a>
  <button class="g-btn ghost" data-copy="${esc(msg)}">${ic('copy')}${t('copy')}</button>`;
const slotChips = (key, slots) => {
  G.pass.slot[key] ??= slots[0];
  return `<div class="slots">${slots.map((s) => `<button class="chip ${G.pass.slot[key] === s ? 'on' : ''}" data-slot="${key}:${s}">${L(SLOTS[s])}</button>`).join('')}</div>`;
};

function passCard(f) {
  const n = STAMPS.filter((s) => G.pass[s.id]).length;
  return `<div class="pass" data-pass style="--c:${LINES[f.line].color}">
    <div class="pass-top"><span>${logoMark()}</span><b>${t('pass_title')}</b><span class="pix">${n}/4</span></div>
    <div class="pass-body">
      <div class="pass-char">${sprite(f, 'bob')}</div>
      <div><small>${t('passenger')}</small><b>${formTitle(f)}</b><small>${t('route')}</small><b>${L(topStation(G.run).name)} · KRG</b></div>
    </div>
    <div class="pass-slots">${STAMPS.map((s, i) => `<div class="slot-c ${G.pass[s.id] ? 'on' : ''}" data-stamp="${s.id}">
      <span class="slot-ring">${ic(s.icon)}</span><small>${t('st_' + s.id)}</small>
      ${G.pass[s.id] ? `<span class="ink" style="--r:${[-14, 9, -6, 12][i]}deg"><b>${t('st_' + s.id).toUpperCase()}</b><span class="pix">${dateStr(G.pass[s.id])}</span></span>` : ''}
    </div>`).join('')}</div>
    <div class="pass-holo"></div>
  </div>`;
}

function actionBody(id) {
  const a = amb();
  const job = L(topStation(G.run).name);
  const who = t('who_msg_' + (G.run.who || 'local'));
  if (id === 'talk') {
    const msg = t('a_talk_msg', { name: firstName(a), who, job, slot: L(SLOTS[G.pass.slot.talk ?? a.slots[0]]) });
    return `<div class="amb-row">${avatar(a)}<div><b>${esc(L(a.name))}</b><p class="muted small">${esc(L(a.story))}</p></div></div>
      ${G.pass.rehearsal ? `<p class="done-chip">${ic('check')} ${t('rehearsal_ok')}</p>` : `<button class="g-btn ghost sm" data-recall>${ic('phone')}${t('rehearse')}</button>`}
      <b class="lbl">${t('a_slot')}</b>${slotChips('talk', a.slots)}
      <div class="q-msg">${esc(msg)}</div><div class="q-btns">${shareBtns(msg)}</div>
      <button class="g-btn lime block" data-do="talk">${ic('stamp')}${t('a_booked')}</button>`;
  }
  if (id === 'task') {
    const o = fieldOpp('task');
    return `<div class="q-msg">${esc(G.pass.taskText || L(MENTORS[lineOf()].task))}</div>
      ${o ? `<p class="muted small">${t('a_task_co')}: <a class="lnk" href="./app.html#/opp/${o.id}">${esc(L(o.title))} · ${esc(L(o.org))}</a></p>` : ''}
      <textarea data-note maxlength="300" rows="2" placeholder="${t('a_task_ph')}">${esc(G.pass.note || '')}</textarea>
      <button class="g-btn lime block" data-do="task">${ic('stamp')}${t('a_task_done')}</button>`;
  }
  if (id === 'meet') {
    const msg = t('quest_msg', { who, job });
    return `<p class="muted small">${t('a_meet_d')}</p><div class="q-msg">${esc(msg)}</div><div class="q-btns">${shareBtns(msg)}</div>
      <button class="g-btn lime block" data-do="meet">${ic('stamp')}${t('sent')}</button>`;
  }
  const o = fieldOpp('trial');
  const msg = t('a_trial_msg', { who, title: L(o.title), org: L(o.org), slot: L(SLOTS[G.pass.slot.trial ?? o.slots[0]]) });
  return `<div class="opp-mini"><b>${esc(L(o.title))}</b><p class="muted small">${esc(L(o.org))} · ${esc(L(o.district))} · ${o.hours} ч</p><p class="small">${esc(L(o.desc))}</p></div>
    <b class="lbl">${t('a_slot')}</b>${slotChips('trial', o.slots)}
    <div class="q-msg">${esc(msg)}</div><div class="q-btns">${shareBtns(msg)}</div>
    <button class="g-btn lime block" data-do="trial">${ic('stamp')}${t('a_trial_sent')}</button>`;
}

screens.pass = () => {
  const f = form(G.run);
  const n = STAMPS.filter((s) => G.pass[s.id]).length;
  const open = G.pass.open;
  return `<section class="pass-scr">
    <div class="pass-head"><span class="kicker">${t('pass_kicker')}</span><h2 class="g-h2">${n === 4 ? t('pass_done_h') : t('pass_h')}</h2>
      <p class="muted">${n === 4 ? t('pass_done_sub') : t('pass_sub')}</p></div>
    ${passCard(f)}
    <div class="row-btns center"><button class="g-btn ghost sm" data-save-pass>${ic('download')}${t('save_pass')}</button></div>
    <div class="acts">${STAMPS.map((s) => `<div class="act ${G.pass[s.id] ? 'done' : ''} ${open === s.id ? 'open' : ''}" data-act="${s.id}">
      <button class="act-h" data-toggle="${s.id}"><span class="act-ico">${G.pass[s.id] ? ic('check') : ic(s.icon)}</span>
        <span><small>${t('st_' + s.id).toUpperCase()}</small><b>${t('a_' + s.id + '_h')}</b></span></button>
      ${open === s.id ? `<div class="act-b">${actionBody(s.id)}</div>` : ''}
    </div>`).join('')}</div>
    <p class="muted small center demo-note">${t('demo_contact')}</p>
    <div class="row-btns center">
      <button class="g-btn ghost" data-replay>${ic('rotate-ccw')}${t('replay')}</button>
      <a class="g-btn ghost" href="./app.html#/steps">${t('steps_link')}${ic('external-link')}</a>
    </div>
  </section>`;
};

async function stampIt(root, id) {
  G.pass[id] = Date.now();
  const left = STAMPS.find((s) => !G.pass[s.id]);
  G.pass.open = left ? left.id : null;
  save();
  render({ keep: true });
  const slot = $(`[data-stamp="${id}"]`);
  const ink = $('.ink', slot);
  sfx('stamp'); buzz([20, 30, 80]);
  if (!reduced && ink) {
    await gsap.timeline()
      .from(ink, { scale: 2.6, opacity: 0, rotate: '-=30', duration: 0.28, ease: 'power4.in' })
      .to('[data-pass]', { y: 4, duration: 0.06, yoyo: true, repeat: 1 }, '-=0.02');
  }
  if (!left) {
    sfx('evolve');
    if (!reduced) {
      const end = Date.now() + 1200;
      (function frame() {
        confetti({ particleCount: 6, angle: 60, spread: 60, origin: { x: 0 }, colors: ['#c8f03c', '#6e4cff', '#ffc83d'] });
        confetti({ particleCount: 6, angle: 120, spread: 60, origin: { x: 1 }, colors: ['#c8f03c', '#38c6f4', '#ff7a8a'] });
        if (Date.now() < end) requestAnimationFrame(frame);
      })();
    }
  } else toast(t('stamped'));
}

screens.pass.after = (root) => {
  if (!reduced && !G.passSeen) {
    G.passSeen = true;
    gsap.from('[data-pass]', { y: 60, rotateX: 40, opacity: 0, duration: 0.9, ease: 'back.out(1.4)' });
    gsap.from($$('.act', root), { y: 20, opacity: 0, stagger: 0.07, duration: 0.45, delay: 0.3 });
  }
  root.addEventListener('input', (e) => { if (e.target.matches('[data-note]')) { G.pass.note = e.target.value; save(); } });
  root.addEventListener('click', async (e) => {
    const tg = e.target.closest('[data-toggle]');
    if (tg) { sfx('tap'); G.pass.open = G.pass.open === tg.dataset.toggle ? null : tg.dataset.toggle; save(); render({ keep: true }); return; }
    const sl = e.target.closest('[data-slot]');
    if (sl) { const [k, v] = sl.dataset.slot.split(':'); G.pass.slot[k] = v; sfx('tap'); save(); render({ keep: true }); return; }
    const cp = e.target.closest('[data-copy]');
    if (cp) { copy(cp.dataset.copy); return; }
    if (e.target.closest('[data-recall]')) { G.call = null; go('call'); return; }
    const d = e.target.closest('[data-do]');
    if (d) {
      const id = d.dataset.do;
      if (id === 'task' && (G.pass.note || '').trim().length < 3) { toast(t('a_task_need')); $('[data-note]', root)?.focus(); return; }
      const code = requestCode();
      if (id === 'talk') addSiteStep({ kind: 'amb', id: amb().id, slot: G.pass.slot.talk ?? amb().slots[0], code });
      if (id === 'trial') { const o = fieldOpp('trial'); addSiteStep({ kind: 'opp', id: o.id, slot: G.pass.slot.trial ?? o.slots[0], code }); }
      stampIt(root, id);
      return;
    }
    if (e.target.closest('[data-save-pass]')) {
      const url = await toPng($('[data-pass]'), { pixelRatio: 3, backgroundColor: '#0b0d1a' });
      const a = document.createElement('a'); a.href = url; a.download = 'local-mode-pass.png'; a.click();
      return;
    }
    if (e.target.closest('[data-replay]')) {
      G = { ...blank(), screen: 'ticket' };
      story = 0; save(); render();
    }
  });
};

/* ================= Каркас ================= */
function go(screen) { G.screen = screen; if (screen === 'wrapped') story = 0; save(); render(); }

function guard() {
  const s = G.screen;
  if (!screens[s]) G.screen = 'intro';
  if (['guess', 'map', 'wrapped', 'call', 'pass'].includes(G.screen) && !G.run.who) G.screen = 'intro';
  if (['wrapped', 'call', 'pass'].includes(G.screen) && G.run.found.length < NEED_FOR_TERMINAL) G.screen = 'map';
}

function render({ keep = false } = {}) {
  cleanups.forEach((fn) => { try { fn(); } catch { /* уже убрано */ } });
  cleanups = [];
  guard();
  document.documentElement.lang = lang === 'kz' ? 'kk' : 'ru';
  const y = scrollY;
  const app = document.getElementById('game');
  const fresh = app.cloneNode(false);
  app.replaceWith(fresh);
  fresh.dataset.screen = G.screen;
  fresh.innerHTML = `
    <header class="g-top">
      <a class="g-logo" href="./" title="мүмкін"><span>${logoMark()}</span><b>мүмкін</b><em class="pix">LOCAL MODE</em></a>
      <nav class="g-nav">
        <a class="g-link" href="./app.html">${ic('chart-column')}<span>${t('tools')}</span></a>
        <button class="chip icon" data-sound aria-label="${t('sound')}">${soundOn() ? ic('volume-2') : ic('volume-x')}</button>
        <button class="chip" data-lang>${t('lang')}</button>
      </nav>
    </header>
    <main class="g-main">${screens[G.screen]()}</main>`;
  $('[data-lang]', fresh).onclick = () => { lang = lang === 'ru' ? 'kz' : 'ru'; localStorage.setItem('mumkin:lang', lang); render({ keep: true }); };
  $('[data-sound]', fresh).onclick = () => { toggleSound(); render({ keep: true }); };
  icons(fresh);
  screens[G.screen].after?.(fresh);
  scrollTo({ top: keep ? y : 0, behavior: 'instant' });
}

render();
