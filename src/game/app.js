import '@fontsource-variable/unbounded';
import '@fontsource-variable/onest';
import '@fontsource/pixelify-sans/600.css';
import './game.css';
import '../pwa.js';
import { logoMark } from '../logo.js';
import { animate, stagger } from 'motion';
import confetti from 'canvas-confetti';
import { toPng } from 'html-to-image';
import { STATIONS, STATS, LINES, FINAL_ADJ, TXT, GUESS_IDS } from './content.js';
import { newRun, choose, form, stageOf, topStation, astSalary, yearLeft, guessHits, route, NEED_FOR_TERMINAL } from './logic.js';
import { sprite, TRAIN } from './sprite.js';
import {
  createIcons, Pickaxe, Zap, CodeXml, ChartColumn, Stethoscope, School, Landmark, Palette, Brain, Wrench, Users, Flag,
  Copy, Download, RotateCcw, ArrowLeftRight, Star, Check, ArrowRight, ExternalLink,
} from 'lucide';
import { siTelegram, siWhatsapp } from 'simple-icons';

const GI = { Pickaxe, Zap, CodeXml, ChartColumn, Stethoscope, School, Landmark, Palette, Brain, Wrench, Users, Flag, Copy, Download, RotateCcw, ArrowLeftRight, Star, Check, ArrowRight, ExternalLink };
const ic = (name) => `<i data-lucide="${name}"></i>`;
/** Настоящий логотип бренда (Simple Icons) */
const brand = (si) => `<svg class="brand" viewBox="0 0 24 24" fill="#${si.hex}" aria-hidden="true"><path d="${si.path}"/></svg>`;
const icons = (root) => createIcons({ icons: GI, root });

/* ================= Состояние: только localStorage ================= */
const KEY = 'localmode:v1';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lang = localStorage.getItem('mumkin:lang') === 'kz' ? 'kz' : 'ru';
let G = (() => { try { return { screen: 'board', run: newRun(), reverse: false, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { screen: 'board', run: newRun(), reverse: false }; } })();
const save = () => localStorage.setItem(KEY, JSON.stringify(G));

const t = (k, v) => { let s = TXT[lang][k] ?? k; if (v) for (const [a, b] of Object.entries(v)) s = s.replaceAll(`{${a}}`, b); return s; };
const L = (o) => (o ? o[lang] ?? o.ru : '');
const fmt = (n) => new Intl.NumberFormat('ru-RU').format(n);
const money = (k) => (Math.abs(k) >= 1000 ? `${(Math.abs(k) / 1000).toFixed(1).replace('.', ',')} ${lang === 'kz' ? 'млн ₸' : 'млн ₸'}` : `${fmt(Math.abs(k))} ${lang === 'kz' ? 'мың ₸' : 'тыс. ₸'}`);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
const st = (id) => STATIONS.find((s) => s.id === id);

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
  if (!reduced) animate(el, { opacity: [0, 1], y: [16, 0] }, { duration: 0.3 });
  setTimeout(() => el.remove(), 2600);
}

/* ================= Табло с перекидными буквами ================= */
const FLAP = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ0123456789ӘҒҚҢӨҰҮІ';
function flapIn(root) {
  $$('[data-flap]', root).forEach((el, n) => {
    const target = el.dataset.flap;
    if (reduced) { el.textContent = target; return; }
    let frame = 0;
    const settle = 8 + n * 3;
    const iv = setInterval(() => {
      frame++;
      el.textContent = [...target].map((ch, i) => (ch === ' ' || frame > settle + i ? ch : FLAP[(Math.random() * FLAP.length) | 0])).join('');
      if (frame > settle + target.length) { clearInterval(iv); el.textContent = target; }
    }, 38);
  });
}

/* ================= Экраны ================= */
const screens = {};

screens.board = () => {
  const rows = [
    { time: '00:00', dir: t('dir_krg'), track: '1', status: t('st_board'), go: true },
    { time: '∞', dir: t('dir_ast'), track: '2', status: t('st_later') },
    { time: '∞', dir: t('dir_ala'), track: '3', status: t('st_later') },
  ];
  return `<section class="board-scr">
    <div class="board-top"><span class="pix">KRG — AST · ${new Date().getFullYear()}</span><span class="clock pix" data-clock></span></div>
    <h1 class="g-title"><span>${t('title')}</span><small>${t('sub')}</small></h1>
    <div class="board" role="list">
      <div class="b-row b-head"><span>${t('col_time')}</span><span>${t('col_dir')}</span><span>${t('col_track')}</span><span>${t('col_status')}</span></div>
      ${rows.map((r) => `<button class="b-row ${r.go ? 'go' : 'later'}" data-row="${r.go ? 'go' : 'later'}" role="listitem">
        <span class="pix">${r.time}</span><span class="b-dir" data-flap="${esc(r.dir.toUpperCase())}"></span><span class="pix">${r.track}</span>
        <span class="b-st"><i></i>${r.status}</span></button>`).join('')}
    </div>
    <p class="board-hint"><span class="blink dot"></span> ${t('board_hint')}</p>
    <p class="board-note">${t('board_note')}</p>
  </section>`;
};
screens.board.after = (root) => {
  flapIn(root);
  const clock = $('[data-clock]', root);
  const tick = () => clock && (clock.textContent = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }));
  tick();
  root.addEventListener('click', (e) => {
    const r = e.target.closest('[data-row]');
    if (!r) return;
    if (r.dataset.row === 'later') { toast(t('later_toast')); if (!reduced) animate(r, { x: [0, -6, 6, -4, 0] }, { duration: 0.35 }); return; }
    go('ticket');
  });
};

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
  <div class="depart" aria-hidden="true">${TRAIN}</div>
</section>`;
screens.ticket.after = (root) => {
  if (!reduced) animate($('.ticket', root), { y: [40, 0], rotate: [-3, 0], opacity: [0, 1] }, { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] });
  root.addEventListener('click', async (e) => {
    const w = e.target.closest('[data-who]');
    if (w) { G.run.who = w.dataset.who; save(); $$('[data-who]', root).forEach((b) => b.classList.toggle('on', b === w)); $('[data-board]', root).disabled = false; return; }
    if (e.target.closest('[data-board]')) {
      // Компостер: билет пробивается, поезд проезжает через экран
      const tk = $('.ticket', root);
      tk.classList.add('punched');
      if (!reduced) {
        await animate(tk, { y: [0, -14, 0], scale: [1, 0.97, 1] }, { duration: 0.35 }).finished;
        const tr = $('.depart', root);
        tr.style.display = 'block';
        animate(tk, { opacity: [1, 0], x: [0, -60] }, { duration: 0.4 });
        await animate(tr, { x: ['-110vw', '110vw'] }, { duration: 1.1, ease: [0.6, 0, 0.3, 1] }).finished;
      }
      go(G.run.guesses ? 'map' : 'guess');
    }
  });
};

const guessDraft = {};
screens.guess = () => `<section class="guess-scr wrapc">
  <span class="kicker pix">01 / ${t('guess_h').toUpperCase()}</span>
  <h2 class="g-h2">${t('guess_h')}</h2>
  <p class="muted">${t('guess_sub')}</p>
  <div class="guesses">${GUESS_IDS.map((id) => {
    guessDraft[id] ??= 250;
    return `<label class="guess" style="--c:${LINES[st(id).line].color}"><span class="g-emo">${ic(st(id).icon)}</span><span class="g-name">${L(st(id).name)}</span>
      <b class="pix" data-gv="${id}">${guessDraft[id]}</b><small>${t('per_month')}</small>
      <input type="range" min="80" max="900" step="10" value="${guessDraft[id]}" data-g="${id}"></label>`;
  }).join('')}</div>
  <div class="row-btns"><button class="g-btn ghost" data-skip>${t('skip')}</button><button class="g-btn lime" data-gogo>${t('guess_go')} ${ic('arrow-right')}</button></div>
</section>`;
screens.guess.after = (root) => {
  root.addEventListener('input', (e) => {
    const id = e.target.dataset.g;
    if (!id) return;
    guessDraft[id] = +e.target.value;
    $(`[data-gv="${id}"]`, root).textContent = e.target.value;
  });
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-skip]')) { G.run.guesses = null; G.run.guessSkipped = true; go('map'); }
    if (e.target.closest('[data-gogo]')) { G.run.guesses = { ...guessDraft }; go('map'); }
  });
};

/* ---------- Линия «Караганда»: станции-профессии ---------- */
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

screens.map = () => {
  const n = G.run.found.length;
  const left = Math.max(0, NEED_FOR_TERMINAL - n);
  return `<section class="map-scr">
    ${hud()}
    <div class="map-head"><h2 class="g-h2">${t('map_h')}</h2><p class="muted">${t('map_sub')}</p></div>
    <div class="line">
      <div class="track"><i class="track-lit" style="--p:${(n / STATIONS.length) * 100}%"></i></div>
      <div class="train-dot" data-train>${TRAIN}</div>
      ${STATIONS.map((s, i) => {
        const found = G.run.found.includes(s.id);
        return `<button class="stn ${found ? 'found' : ''} ${G.run.at === s.id ? 'here' : ''}" data-stn="${s.id}" style="--c:${LINES[s.line].color}">
          <span class="node"></span>
          <span class="stn-card">
            <span class="stn-emo ${found ? '' : 'sil'}">${ic(s.icon)}</span>
            <span class="stn-txt"><small class="pix">${String(i + 1).padStart(2, '0')} · ${found ? L(LINES[s.line]) : '???'}</small>
            <b>${found ? L(s.name) : L(s.place)}</b>
            ${found ? `<span class="pay pix">${s.salary} <small>${t('per_month')}</small></span>` : ''}</span>
          </span></button>`;
      }).join('')}
      <button class="stn terminal ${left ? 'locked' : ''}" data-term>
        <span class="node"></span>
        <span class="stn-card"><span class="stn-emo">${ic('flag')}</span><span class="stn-txt"><small class="pix">END</small><b>${t('terminal')}</b>
        <span class="muted">${left ? t('terminal_lock', { n: left }) : t('terminal_go')}</span></span></span></button>
    </div>
  </section>`;
};
function placeTrain(root, id, instant) {
  const dot = $('[data-train]', root);
  const target = id ? $(`[data-stn="${id}"] .node`, root) : $('.stn .node', root);
  if (!dot || !target) return Promise.resolve();
  const line = $('.line', root).getBoundingClientRect();
  const r = target.getBoundingClientRect();
  const y = r.top - line.top + r.height / 2 - 14;
  if (instant || reduced) { dot.style.transform = `translateY(${y}px)`; return Promise.resolve(); }
  return animate(dot, { transform: `translateY(${y}px)` }, { duration: 0.9, ease: [0.65, 0, 0.35, 1] }).finished;
}
screens.map.after = (root) => {
  requestAnimationFrame(() => placeTrain(root, G.run.at, true));
  if (!reduced) animate($$('.stn', root), { opacity: [0, 1], x: [-14, 0] }, { delay: stagger(0.04), duration: 0.35 });
  root.addEventListener('click', async (e) => {
    const s = e.target.closest('[data-stn]');
    if (s) {
      const id = s.dataset.stn;
      if (G.run.found.includes(id)) { openCard(id, null); return; }
      $$('.stn', root).forEach((b) => (b.disabled = true));
      s.classList.add('arriving');
      await placeTrain(root, id);
      openScene(id);
      return;
    }
    const term = e.target.closest('[data-term]');
    if (term) {
      if (term.classList.contains('locked')) { toast(t('terminal_lock', { n: NEED_FOR_TERMINAL - G.run.found.length })); return; }
      await placeTrain(root, null);
      logRun();
      go('wrapped');
    }
  });
};

/* ---------- Платформа: сцена профессии ---------- */
function overlay(html, cls = '') {
  const o = document.createElement('div');
  o.className = `g-over ${cls}`;
  o.innerHTML = `<div class="g-sheet">${html}</div>`;
  document.body.append(o);
  icons(o);
  document.body.style.overflow = 'hidden';
  if (!reduced) animate($('.g-sheet', o), { y: [80, 0], opacity: [0, 1] }, { duration: 0.45, ease: [0.2, 0.8, 0.2, 1] });
  const close = () => { o.remove(); document.body.style.overflow = ''; };
  return { o, close };
}

function openScene(id) {
  const s = st(id);
  const { o, close } = overlay(`
    <div class="plat-sign" style="--c:${LINES[s.line].color}"><span class="pix">${t('arriving').toUpperCase()}</span><b data-flap="${esc(L(s.place).toUpperCase())}"></b></div>
    <div class="scene" style="--c:${LINES[s.line].color}">
      <span class="scene-emo">${ic(s.icon)}</span>
      <span class="kicker pix">${t('day').toUpperCase()}</span>
      <p class="scene-day">${L(s.day)}</p>
      <p class="scene-q">${L(s.q)}</p>
      <div class="opts">${s.a.map((a, i) => `<button class="opt" data-opt="${i}"><span class="pix">${'AB'[i]}</span>${L(a)}
        <span class="opt-d">${Object.entries(a.d).map(([k, v]) => `${ic(STATS[k].icon)}+${v}`).join(' ')}</span></button>`).join('')}</div>
    </div>`, 'scene-over');
  flapIn(o);
  o.addEventListener('click', (e) => {
    const b = e.target.closest('[data-opt]');
    if (!b) return;
    const before = stageOf(G.run);
    G.run = choose(G.run, id, +b.dataset.opt);
    save();
    close();
    openCard(id, before);
  });
}

function stationCard(s) {
  const ast = astSalary(s);
  return `<div class="dex" style="--c:${LINES[s.line].color}">
    <div class="dex-top"><span class="pix">№${String(STATIONS.indexOf(s) + 1).padStart(2, '0')}</span><span class="pix">${L(LINES[s.line]).toUpperCase()}</span></div>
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
  const { o, close } = overlay(`${fresh ? `<p class="reveal-h pix">${t('reveal')}</p>` : ''}${stationCard(s)}
    <button class="g-btn lime block" data-close>${t('back_map')} ${ic('arrow-right')}</button>`, 'card-over');
  if (fresh && !reduced) {
    animate($('.dex', o), { rotateY: [90, 0], scale: [0.8, 1] }, { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] });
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
  f.style.left = `${42 + i * 14}%`;
  document.body.append(f);
  animate(f, { y: [0, -120], opacity: [1, 0] }, { duration: 1.4, delay: 0.3 + i * 0.15, ease: 'easeOut' }).finished.then(() => f.remove());
}

async function evolve(stage) {
  const f = form(G.run);
  const prev = { ...f, stage: stage - 1 };
  const { o, close } = overlay(`<div class="evo">
    <p class="pix evo-h">${t('evolve').toUpperCase()}</p>
    <div class="evo-char" data-evo>${sprite(prev, 'big')}</div>
    <p class="evo-to">${t('evolve_to')}</p><h2 class="g-h2" data-evo-name style="opacity:0">${formTitle(f)}</h2>
    <button class="g-btn lime block" data-close style="opacity:0">${t('back_map')} ${ic('arrow-right')}</button></div>`, 'evo-over');
  const box = $('[data-evo]', o);
  if (!reduced) {
    // Мигание старой и новой формы, как эволюция в покемонах
    for (let k = 0; k < 6; k++) { box.innerHTML = sprite(k % 2 ? f : prev, 'big flash'); await wait(110 + k * 40); }
  }
  box.innerHTML = sprite(f, 'big');
  if (!reduced) {
    animate(box, { scale: [1.4, 1] }, { duration: 0.5 });
    confetti({ particleCount: 120, spread: 80, origin: { y: 0.55 }, colors: [LINES[f.line].color, '#c8f03c', '#ffffff'] });
  }
  $('[data-evo-name]', o).style.opacity = 1;
  $('[data-close]', o).style.opacity = 1;
  o.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) { close(); render(); } });
}

/* ---------- Конечная: итоги в стиле Wrapped ---------- */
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
      <span class="kicker pix">${t('w_form').toUpperCase()}</span>
      <div class="story-char">${sprite(f, 'big bob')}</div>
      <h2 class="story-big">${formTitle(f)}</h2>
      <div class="story-stats">${Object.entries(STATS).map(([k, s]) => `<div><span>${ic(s.icon)} ${L(s)}</span><i style="--v:${Math.min(100, G.run.stats[k] * 12)}%"></i><b class="pix">${G.run.stats[k]}</b></div>`).join('')}</div>
      <span class="story-brand pix">LOCAL MODE · KRG</span>
    </div>`,
    `<div class="story s2">
      <span class="kicker pix">${t('w_found').toUpperCase()}</span>
      <div class="story-num pix">${G.run.found.length}</div><p class="story-of">${t('w_found_of', { n: STATIONS.length })}</p>
      <div class="mini-dex">${STATIONS.map((s) => `<span class="${G.run.found.includes(s.id) ? 'on' : ''}" style="--c:${LINES[s.line].color}">${G.run.found.includes(s.id) ? ic(s.icon) : '?'}</span>`).join('')}</div>
    </div>`,
    `<div class="story s3">
      <span class="kicker pix">${t('w_money').toUpperCase()}</span>
      <p class="muted">${t('w_money_sub', { job: L(top.name) })}</p>
      ${[['krg', lang === 'kz' ? 'Қарағанды' : 'Караганда', y.krg], ['ast', 'Астана', y.ast]].map(([k, n, v]) => `<div class="m-row ${k}">
        <span>${n}</span><div class="m-bar"><i style="--v:${(Math.max(v, 0) / Math.max(y.krg, y.ast, 1)) * 100}%"></i></div><b class="pix">${v < 0 ? '−' : '+'}${money(v)}</b></div>`).join('')}
      <p class="story-verdict">${t(y.diff >= 0 ? 'w_money_krg' : 'w_money_ast', { sum: money(y.diff) })}</p>
      <p class="muted small">${t('w_money_note')}</p>
    </div>`,
    `<div class="story s4">
      <span class="kicker pix">${t('w_guess').toUpperCase()}</span>
      ${hits === null ? `<p class="story-of">${t('w_guess_none')}</p>` : `<div class="story-num pix">${hits}/3</div><p class="story-of">${t('w_guess_sub', { n: hits })}</p>
      <div class="g-list">${GUESS_IDS.map((id) => `<div><span>${ic(st(id).icon)} ${L(st(id).name)}</span><span class="muted">${t('you_said')} <b class="pix">${G.run.guesses[id]}</b></span><span>${t('real')} <b class="pix">${st(id).salary}</b></span></div>`).join('')}</div>`}
      <button class="g-btn lime block" data-plan>${t('to_plan')} ${ic('arrow-right')}</button>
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
    <div class="row-btns">${story === 0 ? `<button class="g-btn ghost" data-save>${ic('download')}${t('save_card')}</button>` : ''}</div>
  </section>`;
};
screens.wrapped.after = (root) => {
  const card = $('.story', root);
  if (!reduced) animate(card, { opacity: [0, 1], scale: [0.94, 1] }, { duration: 0.4, ease: [0.2, 0.8, 0.2, 1] });
  if (story === 2 && !reduced) $$('.m-bar i', root).forEach((el) => animate(el, { width: ['0%', getComputedStyle(el).getPropertyValue('--v')] }, { duration: 0.9 }));
  root.addEventListener('click', async (e) => {
    if (e.target.closest('[data-plan]')) { go('plan'); return; }
    if (e.target.closest('[data-save]')) {
      const url = await toPng($('[data-share]', root), { pixelRatio: 3, backgroundColor: '#0b0d1a' });
      const a = document.createElement('a'); a.href = url; a.download = 'local-mode-karaganda.png'; a.click();
      return;
    }
    if (!e.target.closest('[data-story]')) return;
    const left = e.clientX < innerWidth * 0.3;
    const total = storyCards().length;
    story = Math.max(0, Math.min(total - 1, story + (left ? -1 : 1)));
    render();
  });
};

/* ---------- Маршрут: горизонтальная линия + реальный квест ---------- */
function stepText(s) {
  if (s.text) return L(s.text);
  const v = Object.fromEntries(Object.entries(s.vars).map(([k, x]) => [k, k === 'stat' ? L(STATS[x]) : typeof x === 'object' ? L(x) : x]));
  return t(s.key, v);
}
screens.plan = () => {
  const top = topStation(G.run);
  let steps = route(G.run);
  if (G.reverse) steps = [...steps].reverse();
  const doneIdx = steps.reduce((m, s, i) => (G.run.plan[s.id] ? i : m), -1);
  const who = t('who_msg_' + (G.run.who || 'local'));
  const msg = t('quest_msg', { who, job: L(top.name) });
  const f = form(G.run);
  return `<section class="plan-scr">
    <div class="plan-head">
      <div class="plan-char">${sprite(f, 'bob')}</div>
      <div><span class="kicker pix">${formTitle(f).toUpperCase()}</span><h2 class="g-h2">${t('plan_h')}</h2><p class="muted">${t('plan_sub', { job: L(top.name) })}</p></div>
    </div>
    <button class="chip rev ${G.reverse ? 'on' : ''}" data-rev>${ic('arrow-left-right')} ${G.reverse ? t('forward') : t('reverse')}</button>
    <div class="route ${G.reverse ? 'reverse' : ''}" style="--c:${LINES[f.line].color}">
      <div class="r-track"><i style="--p:${steps.length > 1 ? (Math.max(doneIdx, 0) / (steps.length - 1)) * 100 : 0}%"></i></div>
      ${steps.map((s, i) => `<label class="r-stn ${G.run.plan[s.id] ? 'done' : ''} ${s.id === 'goal' ? 'goal' : ''}">
        <span class="r-when pix">${t(s.when)}</span>
        <span class="r-node">${G.run.plan[s.id] ? ic('check') : s.id === 'goal' ? ic('star') : i + 1}</span>
        <input type="checkbox" data-step="${s.id}" ${G.run.plan[s.id] ? 'checked' : ''}>
        <span class="r-txt">${esc(stepText(s))}</span>
      </label>`).join('')}
    </div>
    <div class="quest ${G.run.questSent ? 'done' : ''}">
      <span class="kicker pix">${t('quest_h').toUpperCase()}</span>
      <p class="muted">${t('quest_sub')}</p>
      <div class="q-msg" data-msg>${esc(msg)}</div>
      <div class="q-btns">
        <a class="g-btn ghost" target="_blank" rel="noopener" href="https://t.me/share/url?url=${encodeURIComponent(' ')}&text=${encodeURIComponent(msg)}">${brand(siTelegram)}${t('tg')}</a>
        <a class="g-btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">${brand(siWhatsapp)}${t('wa')}</a>
        <button class="g-btn ghost" data-copy>${ic('copy')}${t('copy')}</button>
        <button class="g-btn lime" data-sent>${ic('check')}${t('sent')}</button>
      </div>
    </div>
    <div class="row-btns end">
      <button class="g-btn ghost" data-replay>${ic('rotate-ccw')}${t('replay')}</button>
      <a class="g-btn ghost" href="./index.html#/start">${t('site')}${ic('external-link')}</a>
    </div>
  </section>`;
};
screens.plan.after = (root) => {
  if (!reduced) animate($$('.r-stn', root), { opacity: [0, 1], y: [16, 0] }, { delay: stagger(0.07), duration: 0.4 });
  const msg = $('[data-msg]', root).textContent;
  root.addEventListener('change', (e) => {
    const id = e.target.dataset.step;
    if (!id) return;
    G.run.plan[id] = e.target.checked;
    if (id === 'quest' && e.target.checked) G.run.questSent = true;
    save();
    render({ keep: true });
  });
  root.addEventListener('click', async (e) => {
    if (e.target.closest('[data-rev]')) { G.reverse = !G.reverse; save(); render({ keep: true }); return; }
    if (e.target.closest('[data-copy]')) {
      try { await navigator.clipboard.writeText(msg); } catch { /* старые браузеры */ }
      toast(t('copied'));
    }
    if (e.target.closest('[data-sent]')) {
      G.run.questSent = true; G.run.plan.quest = true; save();
      if (!reduced) confetti({ particleCount: 160, spread: 90, origin: { y: 0.7 }, colors: ['#c8f03c', '#6e4cff', '#ffc83d', '#38c6f4'] });
      toast(t('sent_ok'));
      render({ keep: true });
    }
    if (e.target.closest('[data-replay]')) { G = { screen: 'board', run: newRun(), reverse: false }; story = 0; save(); render(); }
  });
};

/* ================= Каркас ================= */
function go(screen) { G.screen = screen; if (screen === 'wrapped') story = 0; save(); render(); }

function render({ keep = false } = {}) {
  if (!screens[G.screen] || (['map', 'wrapped', 'plan'].includes(G.screen) && !G.run.who)) G.screen = 'board';
  if (['wrapped', 'plan'].includes(G.screen) && G.run.found.length < NEED_FOR_TERMINAL) G.screen = 'map';
  document.documentElement.lang = lang === 'kz' ? 'kk' : 'ru';
  const y = scrollY;
  const app = document.getElementById('game');
  const fresh = app.cloneNode(false);
  app.replaceWith(fresh);
  fresh.dataset.screen = G.screen;
  fresh.innerHTML = `
    <header class="g-top">
      <a class="g-logo" href="./index.html" title="мүмкін"><span>${logoMark()}</span>LOCAL MODE</a>
      <span class="g-demo">${t('demo')}</span>
      <button class="chip" data-lang>${t('lang')}</button>
    </header>
    <main class="g-main">${screens[G.screen]()}</main>`;
  $('[data-lang]', fresh).onclick = () => { lang = lang === 'ru' ? 'kz' : 'ru'; localStorage.setItem('mumkin:lang', lang); render({ keep: true }); };
  icons(fresh);
  screens[G.screen].after?.(fresh);
  scrollTo(0, keep ? y : 0);
}

render();
