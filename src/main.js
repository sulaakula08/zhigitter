import '@fontsource-variable/unbounded';
import '@fontsource-variable/onest';
import './styles.css';
import {
  createIcons, Code, HardHat, Stethoscope, BookOpen, Briefcase, Palette, House, Compass, Calculator, Route,
  CircleCheck, Sun, Moon, ArrowRight, ArrowLeft, ArrowUpRight, Clock, MapPin, Wifi, WifiOff, ShieldCheck, Users,
  MessageCircle, Copy, Sparkles, Check, X, Info, Trash2, Download, Flag, Send, Lock, Coins, Smartphone, Languages,
  TrendingUp, Monitor, PartyPopper, Heart, Plane,
} from 'lucide';
import { animate, inView, stagger } from 'motion';
import confetti from 'canvas-confetti';
import { t, getLang, setLang, L, SUS_Q } from './i18n.js';
import { FIELDS, TYPES, OPPS, SLOTS, PATHS, FIELD_SALARY, CITY, DATA_DATE } from './data.js';
import { rankOpps, calcCities, susScore, requestCode } from './logic.js';

const ICONS = {
  Code, HardHat, Stethoscope, BookOpen, Briefcase, Palette, House, Compass, Calculator, Route, CircleCheck, Sun, Moon,
  ArrowRight, ArrowLeft, ArrowUpRight, Clock, MapPin, Wifi, WifiOff, ShieldCheck, Users, MessageCircle, Copy, Sparkles,
  Check, X, Info, Trash2, Download, Flag, Send, Lock, Coins, Smartphone, Languages, TrendingUp, Monitor, PartyPopper,
  Heart, Plane,
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');

/* ================= Хранилище: только localStorage, без сервера ================= */
const KEY = 'mumkin:v1';
const blank = () => ({ profile: null, before: null, after: null, steps: [], sus: null, reports: 0 });
let S = (() => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return blank(); } })();
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

/* ================= Тема ================= */
const themeKey = 'mumkin:theme';
function applyTheme(th) {
  document.documentElement.dataset.theme = th;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', th === 'dark' ? '#0c0b11' : '#f3f1ea');
}
applyTheme(localStorage.getItem(themeKey) || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
setLang(getLang());

/* ================= Утилиты ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const i = (name) => `<i data-lucide="${name}"></i>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => new Intl.NumberFormat('ru-RU').format(n);
const opp = (id) => OPPS.find((o) => o.id === id);

function toast(text, icon = 'check') {
  $('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${i(icon)}<span>${esc(text)}</span>`;
  document.body.append(el);
  createIcons({ icons: ICONS, root: el });
  if (!reduced) animate(el, { opacity: [0, 1], y: [12, 0] }, { duration: 0.3 });
  setTimeout(() => el.remove(), 2600);
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const ta = document.createElement('textarea'); ta.value = text; document.body.append(ta); ta.select();
    document.execCommand('copy'); ta.remove();
  }
  toast(t('copied'));
}

function sheet(html, onMount) {
  const bg = document.createElement('div');
  bg.className = 'sheet-bg';
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  const close = () => { bg.remove(); document.body.style.overflow = ''; };
  bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-close]')) close(); });
  document.body.append(bg);
  document.body.style.overflow = 'hidden';
  createIcons({ icons: ICONS, root: bg });
  if (!reduced) animate(bg.firstChild, { y: [60, 0], opacity: [0, 1] }, { duration: 0.35, ease: [0.2, 0.8, 0.2, 1] });
  onMount?.(bg, close);
}

/* ================= Общие куски разметки ================= */
const typeTag = (type) => `<span class="tag ${TYPES[type].color}">${L(TYPES[type])}</span>`;

function oppCard(o, match) {
  const reasons = match?.reasons?.length
    ? `<div class="reasons">${match.reasons.map((r) => `<span>${i('check')}${t('r_' + r)}</span>`).join('')}</div>` : '';
  return `<a class="card reveal" href="#/opp/${o.id}">
    <div class="card-top">${typeTag(o.type)}${match ? `<span class="score">${match.score}%</span>` : ''}</div>
    <div><h3>${L(o.title)}</h3><div class="org">${L(o.org)}</div></div>
    <div class="meta">
      <span>${i('clock')}${o.hours} ${t('hours')}</span>
      <span>${i(o.format === 'online' ? 'monitor' : 'map-pin')}${o.format === 'online' ? t('online') : L(o.district)}</span>
      ${o.stipend ? `<span>${i('coins')}${fmt(o.stipend)} ${t('tenge')}</span>` : ''}
    </div>
    ${reasons}
  </a>`;
}

/* ================= Экраны ================= */
const views = {};

views.home = () => {
  const words = Object.values(TYPES).map(L).concat(Object.values(FIELDS).map(L));
  const sample = OPPS.slice(0, 3);
  return `
  <section class="hero">
    <div class="blob b1"></div><div class="blob b2"></div>
    <div class="wrap hero-grid">
      <div>
        <span class="eyebrow">${t('hero_eyebrow')}</span>
        <h1 class="display">${t('hero_title_1')}<br><span class="stroke">${t('hero_title_2')}</span> <span class="hl">${t('hero_title_3')}</span></h1>
        <p class="lead">${t('hero_sub')}</p>
        <div class="hero-ctas">
          <a class="btn btn-lime" href="#/start">${i('sparkles')}${t('cta_start')}${i('arrow-right')}</a>
          <a class="btn btn-ghost" href="#/calc">${i('calculator')}${t('cta_calc')}</a>
        </div>
        <div class="chips">
          <span class="chip">${i('lock')}${t('chip_noreg')}</span>
          <span class="chip">${i('wifi-off')}${t('chip_offline')}</span>
          <span class="chip">${i('languages')}${t('chip_lang')}</span>
          <span class="chip">${i('smartphone')}${t('chip_android')}</span>
        </div>
      </div>
      <div class="sticker-stack" aria-hidden="true">
        ${sample.map((o, n) => `<div class="sticker s${n + 1}">${typeTag(o.type)}<div class="t">${L(o.title)}</div><div class="muted" style="font-size:13px">${L(o.org)}</div></div>`).join('')}
      </div>
    </div>
  </section>
  <div class="marquee" aria-hidden="true"><div class="marquee-track">
    ${[0, 1].map(() => `<span>${words.map((w) => `<span>${w}</span>`).join('')}</span>`).join('')}
  </div></div>

  <section class="section wrap">
    <span class="eyebrow">01</span>
    <h2 class="display">${t('how_title')}</h2>
    <div class="steps3">
      ${[1, 2, 3].map((n) => `<div class="step3 reveal"><div class="num">0${n}</div><h3>${t(`how_${n}t`)}</h3><p>${t(`how_${n}d`)}</p></div>`).join('')}
    </div>
  </section>

  <section class="section wrap">
    <div class="bento">
      <a class="tile violet wide tall reveal" href="#/opps">
        <span class="go">${i('arrow-up-right')}</span>
        <div><div class="big" data-count="${OPPS.length}">${OPPS.length}</div><p>${t('bento_opps_d')}</p></div>
        <h3>${t('bento_opps')}</h3>
      </a>
      <a class="tile lime wide reveal" href="#/calc">
        <span class="go">${i('arrow-up-right')}</span>
        ${i('coins')}
        <div><h3>${t('bento_calc')}</h3><p>${t('bento_calc_d')}</p></div>
      </a>
      <a class="tile reveal" href="#/paths">
        <span class="go">${i('arrow-up-right')}</span>
        <div class="big" style="color:var(--accent)">3</div>
        <div><h3>${t('bento_paths')}</h3><p>${t('bento_paths_d')}</p></div>
      </a>
      <a class="tile coral reveal" href="#/steps">
        <span class="go">${i('arrow-up-right')}</span>
        ${i('circle-check')}
        <div><h3>${t('bento_steps')}</h3><p>${t('bento_steps_d')}</p></div>
      </a>
    </div>
  </section>

  <section class="section wrap">
    <div class="note reveal">${i('heart')}<div><b>${t('honest_t')}</b><p>${t('honest_d')}</p></div></div>
  </section>`;
};
views.home.after = () => {
  if (reduced) return;
  const big = $('[data-count]');
  if (big) animate(0, +big.dataset.count, { duration: 1.2, onUpdate: (v) => (big.textContent = Math.round(v)) });
  animate('.hero h1, .hero .lead, .hero-ctas, .chips', { opacity: [0, 1], y: [24, 0] }, { delay: stagger(0.08), duration: 0.6, ease: [0.2, 0.8, 0.2, 1] });
  animate('.sticker', { opacity: [0, 1], scale: [0.85, 1] }, { delay: stagger(0.12, { startDelay: 0.25 }), duration: 0.5 });
};

/* ---------- Квиз (6 шагов) ---------- */
let qStep = 0;
let draft = null;
const QN = 6;
views.start = () => {
  draft ??= S.profile ? { ...S.profile, types: [...S.profile.types] } : { field: null, course: null, hours: null, format: null, types: [] };
  draft.before ??= S.before;
  const opt = (on, attrs, inner) => `<button class="opt ${on ? 'on' : ''}" ${attrs}>${inner}</button>`;
  let body = '';
  let ok = false;
  if (qStep === 0) {
    body = `<h2 class="display">${t('q1')}</h2><div class="options cols2">${Object.entries(FIELDS).map(([k, f]) =>
      opt(draft.field === k, `data-set="field" data-v="${k}"`, `<span class="ico">${i(f.icon)}</span>${L(f)}`)).join('')}</div>`;
    ok = !!draft.field;
  } else if (qStep === 1) {
    body = `<h2 class="display">${t('q2')}</h2><p class="muted">${t('college')}</p><div class="options cols2">${[1, 2, 3, 4].map((c) =>
      opt(draft.course === c, `data-set="course" data-v="${c}"`, `<span class="big">${c}</span>${t('course')}`)).join('')}</div>`;
    ok = !!draft.course;
  } else if (qStep === 2) {
    body = `<h2 class="display">${t('q3')}</h2><div class="options cols2">${[2, 5, 10, 20].map((h) =>
      opt(draft.hours === h, `data-set="hours" data-v="${h}"`, `<span class="big">${h === 20 ? '20+' : h}</span>${t('h')}`)).join('')}</div>`;
    ok = !!draft.hours;
  } else if (qStep === 3) {
    body = `<h2 class="display">${t('q4')}</h2><div class="options cols3">${[['offline', 'map-pin'], ['online', 'monitor'], ['any', 'sparkles']].map(([k, ic]) =>
      opt(draft.format === k, `data-set="format" data-v="${k}"`, `<span class="ico">${i(ic)}</span>${t('f_' + k)}`)).join('')}</div>`;
    ok = !!draft.format;
  } else if (qStep === 4) {
    body = `<h2 class="display">${t('q5')}</h2><p class="muted">${t('q5_hint')}</p><div class="options cols2">${Object.entries(TYPES).map(([k, ty]) =>
      opt(draft.types.includes(k), `data-toggle="${k}"`, `<span class="tag ${ty.color}">${L(ty)}</span>`)).join('')}</div>`;
    ok = draft.types.length > 0;
  } else {
    body = `<h2 class="display">${t('q6')}</h2><p class="muted">${t('q6_hint')}</p><div class="options cols2">${[0, 1, 2, 3].map((n) =>
      opt(draft.before === n, `data-set="before" data-v="${n}"`, `<span class="big">${n === 3 ? '3+' : n}</span>`)).join('')}</div>`;
    ok = draft.before !== null && draft.before !== undefined;
  }
  return `<div class="wrap quiz">
    <div class="muted" style="font-size:13px;font-weight:700;margin-bottom:8px">${t('q_step')} ${qStep + 1} ${t('q_of')} ${QN}</div>
    <div class="progress"><i style="width:${((qStep + 1) / QN) * 100}%"></i></div>
    <div class="q-body">${body}</div>
    <div class="quiz-nav">
      <button class="btn btn-ghost" data-q="back" ${qStep === 0 ? 'disabled' : ''}>${i('arrow-left')}${t('back')}</button>
      <button class="btn btn-primary" data-q="next" ${ok ? '' : 'disabled'}>${qStep === QN - 1 ? t('done') : t('next')}${i('arrow-right')}</button>
    </div>
  </div>`;
};
views.start.after = (root) => {
  if (!reduced) animate('.q-body', { opacity: [0, 1], x: [24, 0] }, { duration: 0.35 });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.set) { const v = b.dataset.v; draft[b.dataset.set] = isNaN(+v) ? v : +v; if (qStep < QN - 1) { qStep++; } render(); }
    else if (b.dataset.toggle) { const k = b.dataset.toggle; draft.types = draft.types.includes(k) ? draft.types.filter((x) => x !== k) : [...draft.types, k]; render(); }
    else if (b.dataset.q === 'back') { qStep = Math.max(0, qStep - 1); render(); }
    else if (b.dataset.q === 'next') {
      if (qStep < QN - 1) { qStep++; render(); return; }
      const { before, ...profile } = draft;
      S.profile = profile; S.before = before; save();
      draft = null; qStep = 0;
      location.hash = '#/match';
    }
  });
};

/* ---------- Подборка ---------- */
views.match = () => {
  if (!S.profile) return `<div class="wrap page-head"><div class="empty">${i('sparkles')}<p>${t('no_profile')}</p><a class="btn btn-lime" href="#/start">${t('cta_start')}${i('arrow-right')}</a></div></div>`;
  const ranked = rankOpps(OPPS, S.profile).slice(0, 6);
  return `<div class="wrap">
    <div class="page-head"><span class="eyebrow">${L(FIELDS[S.profile.field])} · ${S.profile.course} ${t('course')}</span>
      <h1 class="display">${t('match_title')}</h1><p>${t('match_sub')}</p>
      <a class="btn btn-ghost btn-sm" style="margin-top:14px" href="#/start">${t('match_edit')}</a></div>
    <div class="grid-cards">${ranked.map((m) => oppCard(m.opp, m)).join('')}</div>
  </div>`;
};

/* ---------- Все возможности ---------- */
let fType = 'all';
let fField = 'all';
views.opps = () => {
  const list = OPPS.filter((o) => (fType === 'all' || o.type === fType) && (fField === 'all' || o.field === fField));
  return `<div class="wrap">
    <div class="page-head"><span class="eyebrow">Қарағанды · Караганда</span><h1 class="display">${t('opps_title')}</h1><p>${t('opps_sub')}</p></div>
    <div class="filters">
      <button class="pill ${fType === 'all' ? 'on' : ''}" data-ft="all">${t('all')}</button>
      ${Object.entries(TYPES).map(([k, v]) => `<button class="pill ${fType === k ? 'on' : ''}" data-ft="${k}">${L(v)}</button>`).join('')}
    </div>
    <div class="filters" style="padding-top:0">
      <button class="pill ${fField === 'all' ? 'on' : ''}" data-ff="all">${t('all')}</button>
      ${Object.entries(FIELDS).map(([k, v]) => `<button class="pill ${fField === k ? 'on' : ''}" data-ff="${k}">${i(v.icon)}${L(v)}</button>`).join('')}
    </div>
    <p class="muted" style="font-size:13px">${t('found')}: ${list.length}</p>
    <div class="grid-cards">${list.map((o) => oppCard(o)).join('')}</div>
  </div>`;
};
views.opps.after = (root) => root.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ft],[data-ff]');
  if (!b) return;
  if (b.dataset.ft) fType = b.dataset.ft; else fField = b.dataset.ff;
  render({ keepScroll: true });
});

/* ---------- Карточка возможности + реальное действие ---------- */
let chosenSlot = null;
views.opp = (id) => {
  const o = opp(id);
  if (!o) return `<div class="wrap page-head"><a class="back-link" href="#/opps">${i('arrow-left')}${t('nav_opps')}</a></div>`;
  if (!o.slots.includes(chosenSlot)) chosenSlot = o.slots.length === 1 ? o.slots[0] : null;
  return `<div class="wrap">
    <div class="page-head">
      <a class="back-link" href="#/opps">${i('arrow-left')}${t('nav_opps')}</a>
      <div style="margin-top:14px">${typeTag(o.type)} <span class="tag" style="background:var(--surface-2);color:var(--text)">${L(FIELDS[o.field])}</span></div>
      <h1 class="display">${L(o.title)}</h1><p style="font-weight:600">${L(o.org)}</p>
    </div>
    <div class="detail">
      <div class="stack">
        <div class="panel reveal"><p style="margin:0 0 14px">${L(o.desc)}</p>
          <div class="meta">
            <span>${i('clock')}${o.hours} ${t('hours')}</span>
            <span>${i(o.format === 'online' ? 'monitor' : 'map-pin')}${o.format === 'online' ? t('online') : L(o.district)}</span>
            ${o.stipend ? `<span>${i('coins')}${fmt(o.stipend)} ${t('tenge')}</span>` : ''}
          </div></div>
        <div class="panel reveal"><h3>${t('choose_slot')}</h3>
          <div class="slots">${o.slots.map((s) => `<button class="slot ${chosenSlot === s ? 'on' : ''}" data-slot="${s}">${L(SLOTS[s])}</button>`).join('')}</div>
          <button class="btn btn-lime btn-block" style="margin-top:16px" data-act="request" ${chosenSlot ? '' : 'disabled'}>${i('send')}${t('request')}</button>
        </div>
      </div>
      <div class="panel reveal"><h3>${i('shield-check')} ${t('safety')}</h3>
        <ul class="safety-list">
          ${o.safety.verified ? `<li>${i('check')}${t('s_verified')}</li>` : ''}
          ${o.safety.group ? `<li>${i('check')}${t('s_group')}</li>` : ''}
          <li>${i('check')}${t('s_nocontract')}</li>
          ${o.safety.complaints ? `<li>${i('check')}${t('s_complaints')}</li>` : ''}
        </ul>
        <button class="btn btn-ghost btn-sm btn-block" style="margin-top:16px" data-act="report">${i('flag')}${t('report')}</button>
      </div>
    </div>
  </div>`;
};
views.opp.after = (root, id) => {
  const o = opp(id);
  if (!o) return;
  root.addEventListener('click', (e) => {
    const s = e.target.closest('[data-slot]');
    if (s) { chosenSlot = s.dataset.slot; render({ keepScroll: true }); return; }
    const a = e.target.closest('[data-act]');
    if (a?.dataset.act === 'request') openRequest(o);
    if (a?.dataset.act === 'report') openReport();
  });
};

function openRequest(o) {
  const code = requestCode();
  const p = S.profile || { course: 1, field: o.field };
  const text = t('msg_tpl', { course: p.course, field: L(FIELDS[p.field]), title: L(o.title), slot: L(SLOTS[chosenSlot]), code });
  const enc = encodeURIComponent(text);
  const links = o.contact
    ? `${o.contact.telegram ? `<a class="btn btn-ghost" target="_blank" rel="noopener" href="https://t.me/${o.contact.telegram}?text=${enc}">${i('send')}${t('open_tg')}</a>` : ''}
       ${o.contact.whatsapp ? `<a class="btn btn-ghost" target="_blank" rel="noopener" href="https://wa.me/${o.contact.whatsapp}?text=${enc}">${i('message-circle')}${t('open_wa')}</a>` : ''}`
    : `<div class="note" style="font-size:14px">${i('info')}<p>${t('demo_contact')}</p></div>`;
  sheet(`
    <h3 class="display">${t('msg_title')}</h3>
    <p class="muted" style="margin:0;font-size:14px">${i('lock')} ${t('msg_sub')}</p>
    <div class="msg-box">${esc(text)}</div>
    <div class="stack" style="margin-top:22px">
      <button class="btn btn-ghost" data-copy>${i('copy')}${t('copy')}</button>
      ${links}
      <button class="btn btn-primary" data-sent>${i('circle-check')}${t('sent')}</button>
    </div>`, (bg, close) => {
    bg.querySelector('[data-copy]').onclick = () => copyText(text);
    bg.querySelector('[data-sent]').onclick = () => {
      S.steps.unshift({ oppId: o.id, slot: chosenSlot, code, status: 'sent', at: Date.now() });
      save(); close(); updateBadge();
      toast(t('st_sent'), 'send');
      location.hash = '#/steps';
    };
  });
}

function openReport() {
  sheet(`
    <h3 class="display">${t('report_title')}</h3>
    <p class="muted" style="margin:0;font-size:14px">${t('report_sub')}</p>
    <div class="radio-list">${[1, 2, 3, 4].map((n) => `<label><input type="radio" name="rep" value="${n}" ${n === 1 ? 'checked' : ''}>${t('r' + n)}</label>`).join('')}</div>
    <div class="stack"><button class="btn btn-primary" data-send>${i('flag')}${t('report_send')}</button>
    <button class="btn btn-ghost" data-close>${t('back')}</button></div>`, (bg, close) => {
    bg.querySelector('[data-send]').onclick = () => { S.reports++; save(); close(); toast(t('report_ok'), 'shield-check'); };
  });
}

/* ---------- Мои шаги ---------- */
const STATUSES = ['sent', 'agreed', 'done'];
views.steps = () => {
  if (!S.steps.length) return `<div class="wrap"><div class="page-head"><h1 class="display">${t('steps_title')}</h1></div>
    <div class="empty">${i('route')}<p>${t('steps_empty')}</p><a class="btn btn-lime" href="${S.profile ? '#/match' : '#/start'}">${t('to_opps')}${i('arrow-right')}</a></div></div>`;
  return `<div class="wrap">
    <div class="page-head"><h1 class="display">${t('steps_title')}</h1><p>${t('steps_sub')}</p></div>
    <div class="grid-cards">${S.steps.map((s, n) => {
      const o = opp(s.oppId);
      if (!o) return '';
      return `<div class="card step-card reveal">
        <div class="card-top">${typeTag(o.type)}<span class="code">${s.code}</span></div>
        <div><h3>${L(o.title)}</h3><div class="org">${L(o.org)} · ${L(SLOTS[s.slot])}</div></div>
        <div class="tracker">${STATUSES.map((st) => `<button class="${st} ${STATUSES.indexOf(s.status) >= STATUSES.indexOf(st) ? 'on' : ''}" data-st="${st}" data-n="${n}">${st === 'done' ? i('party-popper') : ''}${t('st_' + st)}</button>`).join('')}</div>
        ${s.status === 'done' ? `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:14px;font-weight:600">${t('again_q')}
          <button class="pill ${s.again === true ? 'on' : ''}" data-again="1" data-n="${n}">${t('yes')}</button>
          <button class="pill ${s.again === false ? 'on' : ''}" data-again="0" data-n="${n}">${t('no')}</button></div>` : ''}
        <button class="back-link" data-rm="${n}" style="justify-self:start">${i('x')}${t('remove')}</button>
      </div>`;
    }).join('')}</div>
  </div>`;
};
views.steps.after = (root) => root.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const n = +b.dataset.n;
  if (b.dataset.st) {
    const was = S.steps[n].status;
    S.steps[n].status = b.dataset.st;
    save(); render({ keepScroll: true });
    if (b.dataset.st === 'done' && was !== 'done' && !reduced) {
      confetti({ particleCount: 110, spread: 75, origin: { y: 0.7 }, colors: ['#c8f03c', '#6e4cff', '#ff6a3d', '#38c6f4'] });
    }
  } else if (b.dataset.again) { S.steps[n].again = b.dataset.again === '1'; save(); render({ keepScroll: true }); }
  else if (b.dataset.rm) { S.steps.splice(+b.dataset.rm, 1); save(); updateBadge(); render({ keepScroll: true }); }
});

/* ---------- Калькулятор «остаться или уехать» ---------- */
const calcState = { field: null, withParents: true, shareRent: false };
views.calc = () => {
  calcState.field ??= S.profile?.field || 'it';
  const r = calcCities(CITY, FIELD_SALARY[calcState.field], calcState);
  const max = Math.max(...Object.values(r).map((x) => Math.max(x.left, 0)), 1);
  const local = OPPS.filter((o) => o.field === calcState.field);
  return `<div class="wrap">
    <div class="page-head"><span class="eyebrow">${t('per_month')}</span><h1 class="display">${t('calc_title')}</h1><p>${t('calc_sub')}</p></div>
    <div class="calc">
      <div class="panel">
        <h3>${t('field')}</h3>
        <div class="field-select">${Object.entries(FIELDS).map(([k, v]) => `<button class="pill ${calcState.field === k ? 'on' : ''}" data-cf="${k}">${i(v.icon)}${L(v)}</button>`).join('')}</div>
        <div style="margin-top:16px">
          <label class="switch">${t('parents')}<input type="checkbox" data-opt="withParents" ${calcState.withParents ? 'checked' : ''}></label>
          <label class="switch">${t('share')}<input type="checkbox" data-opt="shareRent" ${calcState.shareRent ? 'checked' : ''}></label>
        </div>
      </div>
      <div class="panel">
        <div class="city-rows">${Object.entries(r).map(([k, x]) => `
          <div class="city-row ${k}">
            <div class="head"><span class="name">${i(k === 'krg' ? 'house' : 'plane')}${L(CITY[k])}</span><span class="val">${x.left > 0 ? '+' : ''}${fmt(x.left)}</span></div>
            <div class="bar"><i style="width:${(Math.max(x.left, 0) / max) * 100}%"></i></div>
            <div class="breakdown">${t('salary')} ${fmt(x.salary)} − ${t('spend')} ${fmt(x.spend)} (${t('rent')} ${fmt(x.rent)}) · ${t('per_month')}</div>
          </div>`).join('')}
        </div>
        <div class="note" style="margin-top:18px">${i('info')}<p>${t('calc_more')}</p></div>
      </div>
    </div>
    <section class="section">
      <h2 class="display" style="font-size:22px">${t('calc_opps')}</h2>
      <div class="grid-cards">${local.map((o) => oppCard(o)).join('')}</div>
    </section>
  </div>`;
};
views.calc.after = (root) => {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cf]');
    if (b) { calcState.field = b.dataset.cf; render({ keepScroll: true }); }
  });
  root.addEventListener('change', (e) => {
    const k = e.target.dataset.opt;
    if (!k) return;
    calcState[k] = e.target.checked;
    render({ keepScroll: true });
  });
};

/* ---------- Карьерные пути + замер «после» ---------- */
let pathField = null;
views.paths = () => {
  pathField ??= S.profile?.field || 'it';
  return `<div class="wrap">
    <div class="page-head"><span class="eyebrow">${t('start_salary')} · ${t('per_month')}</span><h1 class="display">${t('paths_title')}</h1><p>${t('paths_sub')}</p></div>
    <div class="filters">${Object.entries(FIELDS).map(([k, v]) => `<button class="pill ${pathField === k ? 'on' : ''}" data-pf="${k}">${i(v.icon)}${L(v)}</button>`).join('')}</div>
    <div class="grid-cards">${PATHS[pathField].map((p, n) => {
      const o = opp(p.opp);
      return `<div class="card reveal"><div class="path"><div class="n">${n + 1}</div><div>
        <h3>${L(p)}</h3>
        <div class="sal">${fmt(p.salary)}<small> ${t('per_month')}</small></div>
        <div class="muted" style="font-size:14px">${L(p.edu)}</div>
      </div></div>
      <a class="btn btn-ghost btn-sm" href="#/opp/${o.id}">${t('first_step')}: ${L(TYPES[o.type])}${i('arrow-right')}</a></div>`;
    }).join('')}</div>
    <section class="section"><div class="panel">
      <span class="eyebrow">${t('check_t')}</span>
      <p style="font-weight:700;font-size:18px;margin:8px 0 12px">${t('check_q')}</p>
      <div class="likert" style="grid-template-columns:repeat(4,1fr)">${[0, 1, 2, 3].map((n) => `<button class="${S.after === n ? 'on' : ''}" data-after="${n}">${n === 3 ? '3+' : n}</button>`).join('')}</div>
    </div></section>
  </div>`;
};
views.paths.after = (root) => root.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.pf) { pathField = b.dataset.pf; render({ keepScroll: true }); }
  if (b.dataset.after) { S.after = +b.dataset.after; save(); render({ keepScroll: true }); toast(t('check_ok'), 'trending-up'); }
});

/* ---------- Прогресс / метрика / SUS ---------- */
let susDraft = Array(10).fill(0);
views.progress = () => {
  const done = S.steps.filter((s) => s.status === 'done').length;
  const fmtN = (v) => (v === null || v === undefined ? '—' : v === 3 ? '3+' : v);
  return `<div class="wrap">
    <div class="page-head"><h1 class="display">${t('pr_title')}</h1><p>${t('pr_sub')}</p></div>
    <div class="kpis">
      <div class="kpi reveal"><div class="l">${t('m_contacts')}</div><div class="v">${done}</div></div>
      <div class="kpi reveal"><div class="l">${t('m_paths')}</div><div class="v">${fmtN(S.before)} → ${fmtN(S.after)}</div></div>
      <div class="kpi reveal"><div class="l">${t('m_sus')}</div><div class="v">${S.sus ?? '—'}</div></div>
      <div class="kpi wide"><div class="muted" style="font-size:13.5px">${i('info')} ${t('m_hint')}</div></div>
    </div>
    <section class="section"><div class="panel">
      <h3 class="display" style="font-size:20px">${t('sus_title')}</h3>
      <p class="muted" style="margin:0 0 6px;font-size:14px">${t('sus_sub')}</p>
      ${SUS_Q[getLang()].map((q, n) => `<div class="sus-q">${n + 1}. ${q}
        <div class="likert">${[1, 2, 3, 4, 5].map((v) => `<button class="${susDraft[n] === v ? 'on' : ''}" data-sus="${n}" data-v="${v}">${v}</button>`).join('')}</div></div>`).join('')}
      <button class="btn btn-primary btn-block" style="margin-top:16px" data-act="sus" ${susDraft.every((x) => x) ? '' : 'disabled'}>${t('sus_save')}</button>
    </div></section>
    <section class="section stack">
      <button class="btn btn-ghost" data-act="export">${i('download')}${t('export')}</button>
      <button class="btn btn-ghost" data-act="wipe" style="color:var(--coral)">${i('trash-2')}${t('wipe')}</button>
    </section>
  </div>`;
};
views.progress.after = (root) => root.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.sus) { susDraft[+b.dataset.sus] = +b.dataset.v; render({ keepScroll: true }); return; }
  const a = b.dataset.act;
  if (a === 'sus') { S.sus = susScore(susDraft); save(); toast(`${t('sus_res')}: ${S.sus}`, 'sparkles'); render({ keepScroll: true }); }
  if (a === 'export') {
    const anon = {
      field: S.profile?.field ?? null, course: S.profile?.course ?? null, before: S.before, after: S.after, sus: S.sus,
      contactsDone: S.steps.filter((s) => s.status === 'done').length, stepsTotal: S.steps.length,
      again: S.steps.filter((s) => s.again === true).length, lang: getLang(), date: new Date().toISOString().slice(0, 10),
    };
    copyText(JSON.stringify(anon));
  }
  if (a === 'wipe' && confirm(t('wipe_confirm'))) { S = blank(); save(); susDraft = Array(10).fill(0); updateBadge(); toast(t('wiped'), 'trash-2'); render(); }
});

/* ---------- О данных ---------- */
views.about = () => `<div class="wrap">
  <div class="page-head"><h1 class="display">${t('about_title')}</h1></div>
  <div class="grid-cards">
    ${[['lock', 1], ['info', 2], ['shield-check', 3], ['wifi-off', 4]].map(([ic, n]) => `<div class="panel reveal">
      <div class="opt" style="border:0;padding:0;background:none;margin-bottom:10px"><span class="ico">${i(ic)}</span><b>${t(`about_${n}t`)}</b></div>
      <p class="muted" style="margin:0;font-size:15px">${t(`about_${n}d`, { date: DATA_DATE })}</p></div>`).join('')}
  </div>
  <section class="section"><div class="note">${i('heart')}<div><b>${t('honest_t')}</b><p>${t('honest_d')}</p></div></div></section>
</div>`;

/* ================= Каркас: шапка, навигация, роутер ================= */
const NAV = [
  ['home', 'house', '#/'], ['opps', 'compass', '#/opps'], ['calc', 'calculator', '#/calc'], ['paths', 'route', '#/paths'], ['steps', 'circle-check', '#/steps'],
];

function shell() {
  const th = document.documentElement.dataset.theme;
  document.body.innerHTML = `
  <div class="demo-bar">${t('demo')} · <a href="#/about">${t('nav_about')}</a></div>
  <header class="top"><div class="wrap">
    <a class="logo" href="#/"><span class="logo-mark">м</span><span>мүмкін<small>${t('brandTag')}</small></span></a>
    <nav class="desk-nav">${NAV.map(([k, , h]) => `<a href="${h}" data-nav="${k}">${t('nav_' + k)}</a>`).join('')}<a href="#/progress" data-nav="progress">${t('nav_progress')}</a></nav>
    <div class="top-actions">
      <div class="seg" role="group" aria-label="${t('lang')}">
        <button data-lang="kz" class="${getLang() === 'kz' ? 'on' : ''}">ҚАЗ</button><button data-lang="ru" class="${getLang() === 'ru' ? 'on' : ''}">РУС</button>
      </div>
      <button class="icon-btn" data-theme-toggle aria-label="${t('theme')}">${i(th === 'dark' ? 'sun' : 'moon')}</button>
    </div>
  </div></header>
  <main id="app"></main>
  <footer><div class="wrap"><span>${t('footer')}</span>
    <nav><a href="#/progress">${t('nav_progress')}</a><a href="#/about">${t('nav_about')}</a></nav></div></footer>
  <nav class="bottom-nav">${NAV.map(([k, ic, h]) => `<a href="${h}" data-nav="${k}"><span class="badge-dot">${i(ic)}${k === 'steps' ? '<span class="count" hidden></span>' : ''}</span>${t('nav_' + k)}</a>`).join('')}</nav>`;
  createIcons({ icons: ICONS });
  $$('[data-lang]').forEach((b) => (b.onclick = () => { setLang(b.dataset.lang); shell(); render(); }));
  $('[data-theme-toggle]').onclick = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(themeKey, next); applyTheme(next);
    const btn = $('[data-theme-toggle]');
    btn.innerHTML = i(next === 'dark' ? 'sun' : 'moon'); createIcons({ icons: ICONS, root: btn });
  };
  updateBadge();
}

function updateBadge() {
  const c = $('.bottom-nav .count');
  if (!c) return;
  const open = S.steps.filter((s) => s.status !== 'done').length;
  c.hidden = !open; c.textContent = open;
}

let stopInView = null;
function render({ keepScroll = false } = {}) {
  const [route, arg] = location.hash.replace(/^#\/?/, '').split('/');
  const name = views[route] ? route : 'home';
  const y = scrollY;
  // Пересоздаём #app, чтобы обработчики прошлого экрана не накапливались
  const old = $('#app');
  const app = old.cloneNode(false);
  old.replaceWith(app);
  app.innerHTML = views[name](arg);
  createIcons({ icons: ICONS, root: app });
  views[name].after?.(app, arg);
  $$('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === (name === 'match' || name === 'opp' ? 'opps' : name === 'start' ? '' : name)));
  document.title = `мүмкін — ${t('nav_' + (['start', 'match', 'opp'].includes(name) ? 'opps' : name))}`;
  if (keepScroll) { scrollTo(0, y); $$('.reveal', app).forEach((el) => (el.style.opacity = 1)); return; }
  scrollTo(0, 0);
  stopInView?.();
  if (reduced) return;
  stopInView = inView('#app .reveal', (el) => {
    animate(el, { opacity: [0, 1], y: [22, 0] }, { duration: 0.55, ease: [0.2, 0.8, 0.2, 1] });
  }, { margin: '0px 0px -8% 0px' });
}

shell();
render();
addEventListener('hashchange', () => render());
