import '@fontsource-variable/unbounded';
import '@fontsource-variable/onest';
import './styles.css';
import './pwa.js';
import { logoMark } from './logo.js';
import { siTelegram, siWhatsapp } from 'simple-icons';
/** Настоящий логотип мессенджера (Simple Icons) */
const brandIcon = (si) => `<svg class="brand" viewBox="0 0 24 24" fill="#${si.hex}" aria-hidden="true"><path d="${si.path}"/></svg>`;
import {
  createIcons, Code, HardHat, Stethoscope, BookOpen, Briefcase, Palette, House, Compass, Route,
  CircleCheck, Sun, Moon, ArrowRight, ArrowLeft, ArrowUpRight, Clock, MapPin, WifiOff, ShieldCheck, Users,
  MessageCircle, Copy, Sparkles, Check, X, Info, Trash2, Download, Flag, Send, Lock, Coins, Smartphone, Languages,
  TrendingUp, Monitor, PartyPopper, Heart, Plane, TriangleAlert, Gift, Phone, Building2, Wallet, Rocket, Store,
  RefreshCw, Calendar, Bot, TrainFront,
} from 'lucide';
import { animate, inView, stagger } from 'motion';
import confetti from 'canvas-confetti';
import { t, getLang, setLang, L, SUS_Q } from './i18n.js';
import {
  FIELDS, TYPES, OPPS, SLOTS, PATHS, DATA_DATE, SKILLS, SKILL_KZ, VACANCIES, LEVELS, SCHEDULES, MARKET, CITY,
  AMBASSADORS, PROGRAMS,
} from './data.js';
import {
  rankOpps, rankVacancies, cashflow, careerTrack, checkPrograms, localPlan, missingSkill, validateAiPlan,
  susScore, requestCode,
} from './logic.js';

const ICONS = {
  Code, HardHat, Stethoscope, BookOpen, Briefcase, Palette, House, Compass, Route, CircleCheck, Sun, Moon,
  ArrowRight, ArrowLeft, ArrowUpRight, Clock, MapPin, WifiOff, ShieldCheck, Users, MessageCircle, Copy, Sparkles,
  Check, X, Info, Trash2, Download, Flag, Send, Lock, Coins, Smartphone, Languages, TrendingUp, Monitor, PartyPopper,
  Heart, Plane, TriangleAlert, Gift, Phone, Building2, Wallet, Rocket, Store, RefreshCw, Calendar, Bot,
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');

/* ================= Хранилище: только localStorage, без сервера ================= */
const KEY = 'mumkin:v2';
const blank = () => ({ profile: null, before: null, after: null, steps: [], sus: null, reports: 0, plan: null });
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
/** Сумма в тыс. ₸ → «340 тыс. ₸» или «1,8 млн ₸» */
const money = (k, sign = false) => {
  const s = sign && k > 0 ? '+' : k < 0 ? '−' : '';
  const a = Math.abs(k);
  return a >= 1000 ? `${s}${(a / 1000).toFixed(1).replace('.', ',')} ${t('mln')}` : `${s}${fmt(a)} ${t('thousand')}`;
};
const skillName = (s) => (getLang() === 'kz' ? SKILL_KZ[s] || s : s);
const opp = (id) => OPPS.find((o) => o.id === id);
const vac = (id) => VACANCIES.find((v) => v.id === id);
const amb = (id) => AMBASSADORS.find((a) => a.id === id);
const TR = { t, L, skill: skillName };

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

/** Окно «сообщение готово»: текст, копирование, «Я отправил(а)» → шаг в «Моих шагах». */
function messageSheet({ title, text, contact, step }) {
  const enc = encodeURIComponent(text);
  const links = contact
    ? `${contact.telegram ? `<a class="btn btn-ghost" target="_blank" rel="noopener" href="https://t.me/${contact.telegram}?text=${enc}">${brandIcon(siTelegram)}${t('open_tg')}</a>` : ''}
       ${contact.whatsapp ? `<a class="btn btn-ghost" target="_blank" rel="noopener" href="https://wa.me/${contact.whatsapp}?text=${enc}">${brandIcon(siWhatsapp)}${t('open_wa')}</a>` : ''}`
    : `<div class="note" style="font-size:14px">${i('info')}<p>${t('demo_contact')}</p></div>`;
  sheet(`
    <h3 class="display">${title || t('msg_title')}</h3>
    <p class="muted" style="margin:0;font-size:14px">${i('lock')} ${t('msg_sub')}</p>
    <div class="msg-box">${esc(text)}</div>
    <div class="stack" style="margin-top:22px">
      <button class="btn btn-ghost" data-copy>${i('copy')}${t('copy')}</button>
      ${links}
      <button class="btn btn-primary" data-sent>${i('circle-check')}${t('sent')}</button>
    </div>`, (bg, close) => {
    bg.querySelector('[data-copy]').onclick = () => copyText(text);
    bg.querySelector('[data-sent]').onclick = () => {
      S.steps.unshift({ ...step, status: 'sent', at: Date.now() });
      save(); close(); updateBadge();
      toast(t('st_sent'), 'send');
      location.hash = '#/steps';
    };
  });
}

const profileOr = (field) => S.profile || { course: 1, field, skills: [] };

/* ================= Общие куски разметки ================= */
const typeTag = (type) => `<span class="tag ${TYPES[type].color}">${L(TYPES[type])}</span>`;
const reasonsHtml = (rs) => (rs?.length ? `<div class="reasons">${rs.map((r) => `<span>${i('check')}${t('r_' + r)}</span>`).join('')}</div>` : '');

function oppCard(o, match) {
  return `<a class="card reveal" href="#/opp/${o.id}">
    <div class="card-top">${typeTag(o.type)}${match ? `<span class="score">${match.score}%</span>` : ''}</div>
    <div><h3>${L(o.title)}</h3><div class="org">${L(o.org)}</div></div>
    <div class="meta">
      <span>${i('clock')}${o.hours} ${t('hours')}</span>
      <span>${i(o.format === 'online' ? 'monitor' : 'map-pin')}${o.format === 'online' ? t('online') : L(o.district)}</span>
      ${o.stipend ? `<span>${i('coins')}${fmt(o.stipend)} ${t('tenge')}</span>` : ''}
    </div>
    ${reasonsHtml(match?.reasons)}
  </a>`;
}

function vacCard(v, match) {
  return `<div class="card vac-card reveal">
    <div class="card-top"><span class="tag ${v.level === 'intern' ? 'lime' : v.level === 'lead' ? 'violet' : 'sky'}">${L(LEVELS[v.level])}</span>${match ? `<span class="score">${match.score}%</span>` : ''}</div>
    <div><h3>${L(v.title)}</h3><div class="org">${i('building-2')} ${L(v.company)}</div></div>
    <div class="vac-salary">${fmt(v.salary)} <small>${t('thousand')} / ${t('k_month')}</small></div>
    <div class="meta"><span>${i('clock')}${L(SCHEDULES[v.schedule])}</span><span>${i('calendar')}${v.posted}</span></div>
    <div class="reasons">${v.skills.map((s) => `<span class="${match?.common?.includes(s) ? 'hit' : ''}">${skillName(s)}</span>`).join('')}</div>
    ${reasonsHtml(match?.reasons?.filter((r) => r !== 'field'))}
    <button class="btn btn-ghost btn-sm" data-apply="${v.id}">${i('send')}${t('apply')}</button>
  </div>`;
}

function bindApply(root) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-apply]');
    if (!b) return;
    const v = vac(b.dataset.apply);
    const p = profileOr(v.field);
    const code = requestCode();
    const text = t('vac_msg', {
      title: L(v.title), course: p.course, field: L(FIELDS[p.field]),
      skills: (p.skills?.length ? p.skills : v.skills).map(skillName).join(', '), code,
    });
    messageSheet({ text, contact: null, step: { kind: 'vac', id: v.id, code } });
  });
}

/* Плитки на главной: у всех одна схема — иконка и стрелка сверху, цифра + заголовок + пояснение снизу */
function bentoTiles() {
  const f = qpField || S.profile?.field || 'it';
  const cf = cashflow(MARKET[f], CITY, { ownHousing: false, course: 3 });
  const max = Math.max(cf.krg.y3, cf.ast.y3, 1);
  const bar = (k) => `<div class="tb-row"><span>${L(CITY[k])}</span><div class="tb-bar ${k}"><i style="width:${(Math.max(cf[k].y3, 0) / max) * 100}%"></i></div><b>${money(cf[k].y3, true)}</b></div>`;
  const top = (icon) => `<div class="tile-top"><span class="tile-ico">${i(icon)}</span><span class="go">${i('arrow-up-right')}</span></div>`;
  return `
    <a class="tile lime wide tall reveal" href="${S.profile ? '#/analysis' : '#/start'}">
      ${top('wallet')}
      <div class="tile-viz"><small>${L(FIELDS[f])} · ${t('h_3')}</small>${bar('krg')}${bar('ast')}</div>
      <div class="tile-body"><h3 class="tile-h">${t('bento_an')}</h3><p>${t('bento_an_d')}</p></div>
    </a>
    <a class="tile violet wide reveal" href="#/vacancies">
      ${top('briefcase')}
      <div class="tile-body"><div class="big" data-count="${VACANCIES.length}">${VACANCIES.length}</div><h3>${t('bento_vac')}</h3><p>${t('bento_vac_d')}</p></div>
    </a>
    <a class="tile reveal" href="#/opps">
      ${top('compass')}
      <div class="tile-body"><div class="big accent">${OPPS.length}</div><h3>${t('bento_opps')}</h3><p>${t('bento_opps_d')}</p></div>
    </a>
    <a class="tile coral reveal" href="#/steps">
      ${top('circle-check')}
      <div class="tile-body"><div class="big">${S.steps.length}</div><h3>${t('bento_steps')}</h3><p>${t('bento_steps_d')}</p></div>
    </a>`;
}

/* ================= Экраны ================= */
const views = {};

/* Быстрый расчёт на главной: польза в один клик, ещё до анкеты */
let qpField = null;
function quickPreview() {
  qpField ??= S.profile?.field || 'it';
  const cf = cashflow(MARKET[qpField], CITY, { ownHousing: false, course: 3 });
  const tr = careerTrack(MARKET[qpField]);
  const max = Math.max(Math.abs(cf.krg.y1), Math.abs(cf.ast.y1), 1);
  const krgWins = cf.diff1 >= 0;
  const row = (k) => `<div class="qp-row ${k}">
      <div class="qp-row-head"><span>${i(k === 'krg' ? 'house' : 'plane')}${L(CITY[k])}</span><b data-num="${cf[k].y1}">${money(cf[k].y1, true)}</b></div>
      <div class="qp-bar"><i style="--w:${(Math.max(cf[k].y1, 0) / max) * 100}%"></i></div>
    </div>`;
  return `
    <div class="qp-head"><span class="qp-live"></span><b>${t('qp_title')}</b><span class="muted">· ${t('h_1')}</span></div>
    <p class="qp-sub">${t('qp_sub')}</p>
    <div class="qp-fields" role="group">${Object.entries(FIELDS).map(([k, f]) =>
      `<button class="qp-f ${k === qpField ? 'on' : ''}" data-qpf="${k}" aria-pressed="${k === qpField}" title="${esc(L(f))}">${i(f.icon)}<span>${L(f)}</span></button>`).join('')}</div>
    <div class="qp-rows">${row('krg')}${row('ast')}</div>
    <p class="qp-cap muted">${t('qp_year')}</p>
    <div class="qp-verdict ${krgWins ? 'krg' : 'ast'}">${i(krgWins ? 'trending-up' : 'info')}
      <span><b>${t(krgWins ? 'qp_win_krg' : 'qp_win_ast', { sum: money(Math.abs(cf.diff1)) })}</b>${tr.leadCompetitionX > 1 ? `, ${t('qp_lead', { x: String(tr.leadCompetitionX).replace('.', ',') })}` : ''}.</span></div>
    <a class="qp-more" href="#/start"><span><b>${t('qp_more')}</b><small>${t('qp_more_d')}</small></span>${i('arrow-right')}</a>`;
}
function bindQuickPreview(root) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-qpf]');
    if (!b) return;
    qpField = b.dataset.qpf;
    const box = $('[data-qp]', root);
    box.innerHTML = quickPreview();
    createIcons({ icons: ICONS, root: box });
    animateQp(box);
    // Плитка «Караганда vs Астана» показывает ту же сферу, что и быстрый расчёт
    const bento = $('.bento', root);
    if (bento) {
      bento.innerHTML = bentoTiles();
      createIcons({ icons: ICONS, root: bento });
      $$('.reveal', bento).forEach((el) => (el.style.opacity = 1));
    }
  });
}
function animateQp(box) {
  if (reduced) return;
  $$('.qp-bar i', box).forEach((el) => animate(el, { width: ['0%', el.style.getPropertyValue('--w')] }, { duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }));
  $$('[data-num]', box).forEach((el) => {
    const to = +el.dataset.num;
    animate(0, to, { duration: 0.8, ease: [0.2, 0.8, 0.2, 1], onUpdate: (v) => (el.textContent = money(Math.round(v), true)) });
  });
}

views.home = () => {
  const words = Object.values(TYPES).map(L).concat(Object.values(FIELDS).map(L));
  return `
  <section class="hero">
    <div class="blob b1"></div><div class="blob b2"></div>
    <div class="wrap hero-grid">
      <div>
        <span class="eyebrow">${t('hero_eyebrow')}</span>
        <h1 class="display">${t('hero_title_1')} <span class="soft">${t('hero_title_2')}</span><br><span class="hl">${t('hero_title_3')}</span></h1>
        <p class="lead">${t('hero_sub')}</p>
        <div class="hero-ctas">
          <a class="btn btn-lime" href="#/start">${i('sparkles')}${t('cta_start')}${i('arrow-right')}</a>
          <a class="btn btn-ghost" href="#/vacancies">${i('briefcase')}${t('nav_vac')}</a>
          <a class="btn btn-ghost" href="./">${i('train-front')}${t('game_cta')}</a>
        </div>
        <div class="chips">
          <span class="chip">${i('lock')}${t('chip_noreg')}</span>
          <span class="chip">${i('wifi-off')}${t('chip_offline')}</span>
          <span class="chip">${i('languages')}${t('chip_lang')}</span>
          <span class="chip">${i('smartphone')}${t('chip_android')}</span>
        </div>
      </div>
      <div class="qp" data-qp>${quickPreview()}</div>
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
    <div class="bento">${bentoTiles()}</div>
    <div class="note reveal" style="margin-top:16px">${i('heart')}<div><b>${t('honest_t')}</b><p>${t('honest_d')}</p></div></div>
  </section>`;
};
views.home.after = (root) => {
  bindQuickPreview(root);
  if (reduced) return;
  const big = $('[data-count]');
  if (big) animate(0, +big.dataset.count, { duration: 1.2, onUpdate: (v) => (big.textContent = Math.round(v)) });
  animate('.hero h1, .hero .lead, .hero-ctas, .chips', { opacity: [0, 1], y: [24, 0] }, { delay: stagger(0.08), duration: 0.6, ease: [0.2, 0.8, 0.2, 1] });
  animate('.qp', { opacity: [0, 1], y: [30, 0], rotate: [2, 0] }, { delay: 0.25, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] });
  animateQp($('[data-qp]', root));
};

/* ---------- Шаг 1. Анкета без регистрации (6 коротких шагов, ~30 секунд) ---------- */
let qStep = 0;
let draft = null;
const QN = 6;
views.start = () => {
  draft ??= S.profile
    ? { ...S.profile, skills: [...S.profile.skills], before: S.before }
    : { field: null, skills: [], course: null, ownHousing: null, priority: null, before: S.before };
  const opt = (on, attrs, inner) => `<button class="opt ${on ? 'on' : ''}" ${attrs}>${inner}</button>`;
  let body = '';
  let ok = false;
  if (qStep === 0) {
    body = `<h2 class="display">${t('q1')}</h2><div class="options cols2">${Object.entries(FIELDS).map(([k, f]) =>
      opt(draft.field === k, `data-set="field" data-v="${k}"`, `<span class="ico">${i(f.icon)}</span>${L(f)}`)).join('')}</div>`;
    ok = !!draft.field;
  } else if (qStep === 1) {
    body = `<h2 class="display">${t('qs')}</h2><p class="muted">${t('qs_hint')}</p><div class="options chips-opts">${SKILLS[draft.field].map((s) =>
      opt(draft.skills.includes(s), `data-skill="${esc(s)}"`, skillName(s))).join('')}</div>`;
    ok = true;
  } else if (qStep === 2) {
    body = `<h2 class="display">${t('q2')}</h2><p class="muted">${t('college')}</p><div class="options cols2">${[1, 2, 3, 4].map((c) =>
      opt(draft.course === c, `data-set="course" data-v="${c}"`, `<span class="big">${c}</span>${t('course')}`)).join('')}</div>`;
    ok = !!draft.course;
  } else if (qStep === 3) {
    body = `<h2 class="display">${t('qh')}</h2><div class="options cols2">
      ${opt(draft.ownHousing === true, 'data-set="ownHousing" data-v="true"', `<span class="ico">${i('house')}</span>${t('qh_yes')}`)}
      ${opt(draft.ownHousing === false, 'data-set="ownHousing" data-v="false"', `<span class="ico">${i('building-2')}</span>${t('qh_no')}`)}</div>`;
    ok = draft.ownHousing !== null;
  } else if (qStep === 4) {
    body = `<h2 class="display">${t('qp')}</h2><div class="options">${[['money', 'wallet'], ['growth', 'rocket'], ['business', 'store']].map(([k, ic]) =>
      opt(draft.priority === k, `data-set="priority" data-v="${k}"`, `<span class="ico">${i(ic)}</span><span><b>${t('pr_' + k)}</b><br><small class="muted">${t(`pr_${k}_d`)}</small></span>`)).join('')}</div>`;
    ok = !!draft.priority;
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
      <button class="btn btn-primary" data-q="next" ${ok ? '' : 'disabled'}>${qStep === 1 && !draft.skills.length ? t('skip') : qStep === QN - 1 ? t('done') : t('next')}${i('arrow-right')}</button>
    </div>
  </div>`;
};
views.start.after = (root) => {
  if (!reduced) animate('.q-body', { opacity: [0, 1], x: [24, 0] }, { duration: 0.35 });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.set) {
      const raw = b.dataset.v;
      const v = raw === 'true' ? true : raw === 'false' ? false : isNaN(+raw) ? raw : +raw;
      if (b.dataset.set === 'field' && v !== draft.field) draft.skills = [];
      draft[b.dataset.set] = v;
      if (qStep < QN - 1) qStep++;
      render();
    } else if (b.dataset.skill) {
      const s = b.dataset.skill;
      draft.skills = draft.skills.includes(s) ? draft.skills.filter((x) => x !== s) : [...draft.skills, s];
      render();
    } else if (b.dataset.q === 'back') { qStep = Math.max(0, qStep - 1); render(); }
    else if (b.dataset.q === 'next') {
      if (qStep < QN - 1) { qStep++; render(); return; }
      const { before, ...profile } = draft;
      S.profile = profile; S.before = before; S.plan = null; save();
      draft = null; qStep = 0;
      location.hash = '#/analysis';
    }
  });
};

/* ---------- Шаги 2–4. Анализ: «Реальность vs Мегаполис», план, реальное действие ---------- */
let horizon = 1;
let shareRent = false;
let aiLoading = false;

function analysisCtx(p) {
  const market = MARKET[p.field];
  const cf = cashflow(market, CITY, p, { shareRent });
  const track = careerTrack(market);
  const vacs = rankVacancies(VACANCIES, p);
  const opps = rankOpps(OPPS, p);
  const ambassador = AMBASSADORS.find((a) => a.field === p.field);
  const juniorCount = VACANCIES.filter((v) => v.field === p.field && (v.level === 'intern' || v.level === 'junior')).length;
  return {
    market, cf, track, vacs, opps, amb: ambassador, juniorCount, growth: market.krg.growth,
    topSkill: missingSkill(VACANCIES, p.field, p.skills), programs: checkPrograms(p),
  };
}
const planKey = (p) => JSON.stringify([p, getLang(), shareRent]);

/** Запрос плана у ИИ (серверная функция /api/plan). Любая ошибка → остаётся план по правилам. */
async function fetchAiPlan(p, ctx) {
  if (aiLoading || !navigator.onLine) return;
  aiLoading = true;
  const key = planKey(p);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 45000);
  try {
    const payload = {
      lang: getLang(),
      profile: { field: L(FIELDS[p.field]), skills: p.skills, course: p.course, ownHousing: p.ownHousing, priority: p.priority },
      numbers: {
        currency: 'тыс. тенге в месяц', karaganda: { salary: ctx.cf.krg.salary, monthlyLeft: ctx.cf.krg.monthly, left1y: ctx.cf.krg.y1, left3y: ctx.cf.krg.y3 },
        astana: { salary: ctx.cf.ast.salary, monthlyLeft: ctx.cf.ast.monthly, left1y: ctx.cf.ast.y1, left3y: ctx.cf.ast.y3 },
        track: ctx.track, missingSkill: ctx.topSkill?.skill,
      },
      programs: ctx.programs.map((x) => ({ name: L(PROGRAMS[x.id]), status: x.status })),
      opportunities: ctx.opps.slice(0, 3).map((x) => ({ title: L(x.opp.title), org: L(x.opp.org), type: x.opp.type })),
      vacancies: ctx.vacs.slice(0, 8).map((x) => ({ id: x.vac.id, title: L(x.vac.title), company: L(x.vac.company), salary: x.vac.salary, level: x.vac.level, schedule: x.vac.schedule })),
      ambassador: ctx.amb ? { name: L(ctx.amb.name), story: L(ctx.amb.story) } : null,
    };
    const r = await fetch('/api/plan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctrl.signal });
    if (!r.ok) throw new Error('http ' + r.status);
    const plan = validateAiPlan(await r.json(), VACANCIES.map((v) => v.id));
    if (plan && planKey(S.profile) === key) {
      // ИИ выбрал меньше 3 вакансий — добираем лучшими из нашего подбора
      for (const x of ctx.vacs) { if (plan.vacancyIds.length >= 3) break; if (!plan.vacancyIds.includes(x.vac.id)) plan.vacancyIds.push(x.vac.id); }
      S.plan = { key, ...plan }; save();
    }
  } catch { /* сеть/ключ/ответ — оставляем план по правилам */ }
  finally {
    clearTimeout(timer);
    aiLoading = false;
    if (location.hash.startsWith('#/analysis')) render({ keepScroll: true });
  }
}

views.analysis = () => {
  const p = S.profile;
  if (!p) return `<div class="wrap"><section class="empty-hero reveal">
    <span class="eyebrow">${t('nav_analysis')}</span>
    <h1 class="display">${t('ae_title')}</h1>
    <p class="lead">${t('ae_sub')}</p>
    <ul class="ae-list">${[['wallet', 1], ['trending-up', 2], ['gift', 3], ['calendar', 4]].map(([ic, n]) =>
      `<li><span class="ae-ico">${i(ic)}</span><span><b>${t(`ae_${n}t`)}</b><small>${t(`ae_${n}d`)}</small></span></li>`).join('')}</ul>
    <div class="ae-cta"><a class="btn btn-lime" href="#/start">${t('cta_start')}${i('arrow-right')}</a><span class="muted">${t('ae_note')}</span></div>
  </section></div>`;
  const ctx = analysisCtx(p);
  const { cf, track } = ctx;
  if (!S.plan || S.plan.key !== planKey(p)) {
    // Сразу показываем план по правилам, параллельно просим ИИ улучшить его
    S.plan = { key: planKey(p), ...localPlan(p, ctx, TR) }; save();
    queueMicrotask(() => fetchAiPlan(p, ctx));
  }
  const plan = S.plan;
  const hKey = horizon === 1 ? 'y1' : 'y3';
  const hLabel = t(horizon === 1 ? 'h_1' : 'h_3');
  const diff = horizon === 1 ? cf.diff1 : cf.diff3;
  const maxAbs = Math.max(Math.abs(cf.krg[hKey]), Math.abs(cf.ast[hKey]), 1);
  const cityCard = (k) => {
    const c = cf[k];
    return `<div class="city-card ${k} ${(k === 'krg') === diff >= 0 ? 'win' : ''}">
      <div class="city-name">${i(k === 'krg' ? 'house' : 'plane')}${L(CITY[k])}</div>
      <div class="city-total">${money(c[hKey], true)}</div>
      <div class="muted city-sub">${t('k_total', { h: hLabel })}</div>
      <div class="bar"><i style="width:${(Math.max(c[hKey], 0) / maxAbs) * 100}%"></i></div>
      <ul class="breakdown-list">
        <li><span>${t('k_salary')}</span><b>${fmt(c.salary)}</b></li>
        ${['rent', 'utilities', 'transport', 'food'].map((x) => `<li><span>${t('k_' + x)}</span><b>${x === 'rent' && k === 'krg' && p.ownHousing ? t('own_home') : '−' + fmt(c.costs[x])}</b></li>`).join('')}
        <li class="sum"><span>${t('k_month')}</span><b>${money(c.monthly, true)}</b></li>
      </ul>
    </div>`;
  };
  const vacsNow = plan.vacancyIds.map(vac).filter(Boolean);
  const topOpp = ctx.opps[0]?.opp;
  const a = ctx.amb;
  const progsOk = ctx.programs.filter((x) => x.status !== 'no').length;
  const goodVacs = ctx.vacs.filter((x) => x.score > 50).length;
  const x = String(track.leadCompetitionX).replace('.', ',');
  const tabs = [['money', 'wallet'], ['track', 'trending-up'], ['ben', 'gift'], ['plan', 'calendar'], ['vac', 'briefcase'], ['act', 'phone']];
  return `<div class="wrap analysis">
    <div class="page-head">
      <span class="eyebrow">${L(FIELDS[p.field])} · ${p.course} ${t('course')} · ${t('pr_' + p.priority)}</span>
      <h1 class="display">${t('an_title')}</h1><p>${t('an_sub')}</p>
    </div>

    <section class="summary reveal">
      <div class="summary-head"><h2 class="display">${i('sparkles')} ${t('sum_title')}</h2>
        <a class="btn btn-ghost btn-sm" href="#/start">${i('refresh-cw')}${t('match_edit')}</a></div>
      <div class="sum-grid">
        <button class="sum-tile lime" data-jump="money"><span class="v">${money(Math.abs(diff))}</span><span class="l">${t(diff >= 0 ? 'sum_money_krg' : 'sum_money_ast', { h: hLabel })}</span></button>
        <button class="sum-tile violet" data-jump="track"><span class="v">${t('sum_lead_v', { x })}</span><span class="l">${t('sum_lead')}</span></button>
        <button class="sum-tile" data-jump="ben"><span class="v">${progsOk}</span><span class="l">${t('sum_progs')}</span></button>
        <button class="sum-tile" data-jump="vac"><span class="v">${goodVacs}</span><span class="l">${t('sum_vacs')}</span></button>
      </div>
      <button class="btn btn-lime" data-jump="act">${i('phone')}${t('sum_cta')}${i('arrow-right')}</button>
    </section>

    <nav class="an-tabs" aria-label="${t('sum_title')}"><div class="an-tabs-in">
      ${tabs.map(([k, ic]) => `<button data-jump="${k}" data-tab="${k}">${i(ic)}${t('tab_' + k)}</button>`).join('')}
    </div></nav>

    <section class="panel reveal" id="sec-money">
      <div class="panel-head">
        <h2 class="display h2s">${i('wallet')} ${t('net_title')}</h2>
        <div class="seg" role="group"><button data-h="1" class="${horizon === 1 ? 'on' : ''}">${t('h_1')}</button><button data-h="3" class="${horizon === 3 ? 'on' : ''}">${t('h_3')}</button></div>
      </div>
      <p class="muted small">${t('net_hint')} · ${t('per_month')}</p>
      <div class="city-grid">${cityCard('krg')}${cityCard('ast')}</div>
      <div class="verdict">${i('sparkles')}<b>${t(diff >= 0 ? 'verdict_krg' : 'verdict_ast', { h: hLabel, sum: money(Math.abs(diff)) })}</b></div>
      <label class="switch">${t('share_rent')}<input type="checkbox" data-share ${shareRent ? 'checked' : ''}></label>
    </section>

    <section class="panel reveal" id="sec-track">
      <h2 class="display h2s">${i('trending-up')} ${t('track_title')}</h2>
      <div class="split"><div>
      <div class="cmp">
        <div class="cmp-row head"><span></span><span>${L(CITY.krg)}</span><span>${L(CITY.ast)}</span></div>
        ${[['tr_open', track.openKrg, track.openAst], ['tr_pervac', track.perVacKrg, track.perVacAst], ['tr_lead', track.perLeadKrg, track.perLeadAst], ['tr_years', track.leadYearsKrg, track.leadYearsAst]]
          .map(([k, a1, b1]) => `<div class="cmp-row"><span>${t(k)}</span><b>${fmt(a1)}</b><b>${fmt(b1)}</b></div>`).join('')}
      </div>
      <div class="verdict alt">${i('rocket')}<b>${t('tr_x', { x: String(track.leadCompetitionX).replace('.', ',') })}</b></div>
      <p class="muted small">${t('tr_emp', { n: track.employers })}</p>
      </div><div>
      <h3 class="split-h">${t('paths_in')}</h3>
      <div class="paths-mini">${PATHS[p.field].map((x, n) => `<div class="pm"><span class="n">${n + 1}</span><span>${L(x)}</span><b>${fmt(x.salary)} <small>${t('thousand')}</small></b></div>`).join('')}</div>
      </div></div>
    </section>

    <section class="panel reveal" id="sec-ben">
      <h2 class="display h2s">${i('gift')} ${t('ben_title')}</h2>
      <div class="progs">${ctx.programs.map((x) => `<div class="prog ${x.status}">
        <span class="st">${t('st_' + x.status)}</span>
        <div><b>${L(PROGRAMS[x.id])}</b><p>${t(x.why)}</p><small class="muted">${L(PROGRAMS[x.id].what)}</small></div></div>`).join('')}</div>
      <p class="muted small">${i('info')} ${t('ben_check', { link: 'gov.kz / enbek.kz' })}</p>
    </section>

    <section class="panel reveal" id="sec-plan">
      <div class="panel-head">
        <h2 class="display h2s">${i('calendar')} ${t('plan_title')}</h2>
        <span class="src ${plan.source}">${i(plan.source === 'ai' ? 'bot' : 'check')}${aiLoading ? t('plan_loading') : t(plan.source === 'ai' ? 'plan_ai' : 'plan_rules')}</span>
      </div>
      <div class="split"><div>
      <ol class="timeline">${plan.months.map((m) => `<li><div class="tl-title">${esc(m.title)}</div><ul>${m.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></li>`).join('')}</ol>
      ${plan.source === 'rules' && !aiLoading ? `<button class="btn btn-ghost btn-sm" data-ai>${i('refresh-cw')}${t('plan_retry')}</button>` : ''}
      </div><div>
      <h3 class="split-h">${i('triangle-alert')} ${t('risk_title')}</h3>
      <div class="risks">${plan.risks.map((r) => `<div class="risk"><p>${esc(r.risk)}</p><p class="fix"><b>${t('risk_fix')}:</b> ${esc(r.fix)}</p></div>`).join('')}</div>
      </div></div>
    </section>

    <section class="section" id="sec-vac">
      <div class="row-head"><h2 class="display h2s">${i('briefcase')} ${t('vac_now')}</h2><a class="back-link" href="#/vacancies">${t('all_vac')}${i('arrow-right')}</a></div>
      <div class="grid-cards">${vacsNow.map((v) => vacCard(v, ctx.vacs.find((x) => x.vac.id === v.id))).join('')}</div>
    </section>

    <section class="section action-block reveal" id="sec-act">
      <h2 class="display">${t('act_title')}</h2>
      <p class="muted">${t('act_sub')}</p>
      <div class="actions2">
        ${a ? `<div class="act act-a">
          <span class="eyebrow">${t('act_a')}</span>
          <div class="amb"><span class="ava">${L(a.name)[0]}</span><div><b>${L(a.name)}</b><p>${L(a.story)}</p></div></div>
          <p class="muted small">${t('act_a_d')}</p>
          <button class="btn btn-lime btn-block" data-book="${a.id}">${i('phone')}${t('book')}</button>
        </div>` : ''}
        ${topOpp ? `<div class="act act-b">
          <span class="eyebrow">${t('act_b')}</span>
          <div>${typeTag(topOpp.type)}<h3>${L(topOpp.title)}</h3><p class="muted">${L(topOpp.org)} · ${topOpp.hours} ${t('hours')}</p></div>
          <p class="muted small">${t('act_b_d')}</p>
          <a class="btn btn-primary btn-block" href="#/opp/${topOpp.id}">${i('arrow-right')}${t('choose_slot')}</a>
        </div>` : ''}
      </div>
    </section>

    <section class="section"><div class="panel">
      <span class="eyebrow">${t('check_t')}</span>
      <p style="font-weight:700;font-size:18px;margin:8px 0 12px">${t('check_q')}</p>
      <div class="likert" style="grid-template-columns:repeat(4,1fr)">${[0, 1, 2, 3].map((n) => `<button class="${S.after === n ? 'on' : ''}" data-after="${n}">${n === 3 ? '3+' : n}</button>`).join('')}</div>
    </div></section>
  </div>`;
};
views.analysis.after = (root) => {
  bindApply(root);
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.jump) {
      const sec = $('#sec-' + b.dataset.jump, root);
      const off = ($('.top')?.offsetHeight || 0) + ($('.an-tabs', root)?.offsetHeight || 0) + 12;
      if (sec) scrollTo({ top: sec.getBoundingClientRect().top + scrollY - off, behavior: reduced ? 'auto' : 'smooth' });
      return;
    }
    if (b.dataset.h) { horizon = +b.dataset.h; render({ keepScroll: true }); }
    if (b.dataset.after) { S.after = +b.dataset.after; save(); render({ keepScroll: true }); toast(t('check_ok'), 'trending-up'); }
    if (b.dataset.ai !== undefined) { fetchAiPlan(S.profile, analysisCtx(S.profile)); render({ keepScroll: true }); }
    if (b.dataset.book) openBooking(amb(b.dataset.book));
  });
  root.addEventListener('change', (e) => {
    if (e.target.matches('[data-share]')) { shareRent = e.target.checked; render({ keepScroll: true }); }
  });
  // Подсветка текущего раздела во вкладках
  const tabs = $$('[data-tab]', root);
  if (!tabs.length || !('IntersectionObserver' in window)) return;
  anObserver?.disconnect();
  anObserver = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      const k = en.target.id.replace('sec-', '');
      tabs.forEach((tb) => tb.classList.toggle('on', tb.dataset.tab === k));
      // Прокручиваем только ленту вкладок, не страницу
      const tb = $(`[data-tab="${k}"]`, root);
      const bar = tb?.parentElement;
      if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = tb.offsetLeft - (bar.clientWidth - tb.offsetWidth) / 2;
    }
  }, { rootMargin: '-35% 0px -60% 0px' });
  $$('[id^="sec-"]', root).forEach((s) => anObserver.observe(s));
};
let anObserver = null;

function openBooking(a) {
  const p = profileOr(a.field);
  const code = requestCode();
  let slot = a.slots[0];
  let ch = 'tg';
  const msg = () => t('amb_msg', { name: L(a.name).split(',')[0], course: p.course, field: L(FIELDS[p.field]), slot: L(SLOTS[slot]), channel: t('ch_' + ch), code });
  sheet(`
    <h3 class="display">${t('book_title')}</h3>
    <div class="amb" style="margin:12px 0"><span class="ava">${L(a.name)[0]}</span><div><b>${L(a.name)}</b><p>${L(a.story)}</p></div></div>
    <b>${t('choose_slot')}</b>
    <div class="slots" style="margin:8px 0 14px">${a.slots.map((s, n) => `<button class="slot ${n === 0 ? 'on' : ''}" data-s="${s}">${L(SLOTS[s])}</button>`).join('')}</div>
    <b>${t('channel')}</b>
    <div class="slots" style="margin:8px 0 6px">${['tg', 'wa', 'call'].map((c, n) => `<button class="slot ${n === 0 ? 'on' : ''}" data-c="${c}">${c === 'tg' ? brandIcon(siTelegram) : c === 'wa' ? brandIcon(siWhatsapp) : i('phone')}${t('ch_' + c)}</button>`).join('')}</div>
    <div class="msg-box" data-msg>${esc(msg())}</div>
    <div class="stack" style="margin-top:22px">
      <button class="btn btn-ghost" data-copy>${i('copy')}${t('copy')}</button>
      <div class="note" style="font-size:14px">${i('info')}<p>${t('demo_contact')}</p></div>
      <button class="btn btn-primary" data-sent>${i('circle-check')}${t('sent')}</button>
    </div>`, (bg, close) => {
    bg.addEventListener('click', (e) => {
      const s = e.target.closest('[data-s],[data-c]');
      if (!s) return;
      if (s.dataset.s) slot = s.dataset.s; else ch = s.dataset.c;
      $$(s.dataset.s ? '[data-s]' : '[data-c]', bg).forEach((x) => x.classList.toggle('on', x === s));
      bg.querySelector('[data-msg]').textContent = msg();
    });
    bg.querySelector('[data-copy]').onclick = () => copyText(msg());
    bg.querySelector('[data-sent]').onclick = () => {
      S.steps.unshift({ kind: 'amb', id: a.id, slot, code, status: 'sent', at: Date.now() });
      save(); close(); updateBadge(); toast(t('st_sent'), 'send'); location.hash = '#/steps';
    };
  });
}

/* ---------- Вакансии ---------- */
let vField = null;
let vLevel = 'all';
let vSort = 'match';
views.vacancies = () => {
  vField ??= S.profile?.field || 'all';
  const ranked = rankVacancies(VACANCIES, S.profile);
  let list = ranked.filter((x) => (vField === 'all' || x.vac.field === vField) && (vLevel === 'all' || x.vac.level === vLevel));
  if (vSort === 'salary' || !S.profile) list = [...list].sort((a, b) => b.vac.salary - a.vac.salary);
  return `<div class="wrap">
    <div class="page-head"><span class="eyebrow">Қарағанды · Караганда</span><h1 class="display">${t('vac_title')}</h1><p>${t('vac_sub', { date: DATA_DATE })}</p></div>
    ${S.profile ? `<div class="seg" style="margin-top:14px"><button data-sort="match" class="${vSort === 'match' ? 'on' : ''}">${t('sort_match')}</button><button data-sort="salary" class="${vSort === 'salary' ? 'on' : ''}">${t('sort_salary')}</button></div>` : ''}
    <div class="filters">
      <button class="pill ${vField === 'all' ? 'on' : ''}" data-vf="all">${t('all')}</button>
      ${Object.entries(FIELDS).map(([k, v]) => `<button class="pill ${vField === k ? 'on' : ''}" data-vf="${k}">${i(v.icon)}${L(v)}</button>`).join('')}
    </div>
    <div class="filters" style="padding-top:0">
      <button class="pill ${vLevel === 'all' ? 'on' : ''}" data-vl="all">${t('all')}</button>
      ${Object.entries(LEVELS).map(([k, v]) => `<button class="pill ${vLevel === k ? 'on' : ''}" data-vl="${k}">${L(v)}</button>`).join('')}
    </div>
    <p class="muted" style="font-size:13px">${t('found')}: ${list.length}</p>
    <div class="grid-cards">${list.map((x) => vacCard(x.vac, S.profile ? x : null)).join('')}</div>
  </div>`;
};
views.vacancies.after = (root) => {
  bindApply(root);
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-vf],[data-vl],[data-sort]');
    if (!b) return;
    if (b.dataset.vf) vField = b.dataset.vf;
    if (b.dataset.vl) vLevel = b.dataset.vl;
    if (b.dataset.sort) vSort = b.dataset.sort;
    render({ keepScroll: true });
  });
};

/* ---------- Все возможности ---------- */
let fType = 'all';
let fField = 'all';
views.opps = () => {
  const ranked = rankOpps(OPPS, S.profile);
  const list = ranked.filter((x) => (fType === 'all' || x.opp.type === fType) && (fField === 'all' || x.opp.field === fField));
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
    <div class="grid-cards">${list.map((x) => oppCard(x.opp, S.profile ? x : null)).join('')}</div>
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
    if (a?.dataset.act === 'request') {
      const p = profileOr(o.field);
      const code = requestCode();
      const text = t('msg_tpl', { course: p.course, field: L(FIELDS[p.field]), title: L(o.title), slot: L(SLOTS[chosenSlot]), code });
      messageSheet({ text, contact: o.contact, step: { kind: 'opp', id: o.id, slot: chosenSlot, code } });
    }
    if (a?.dataset.act === 'report') openReport();
  });
};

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
function stepInfo(s) {
  if (s.kind === 'vac') { const v = vac(s.id); return v && { tag: `<span class="tag sky">${t('kind_vac')}</span>`, title: L(v.title), sub: L(v.company) }; }
  if (s.kind === 'amb') { const a = amb(s.id); return a && { tag: `<span class="tag violet">${t('kind_amb')}</span>`, title: L(a.name), sub: L(SLOTS[s.slot]) }; }
  const o = opp(s.id);
  return o && { tag: typeTag(o.type), title: L(o.title), sub: `${L(o.org)} · ${L(SLOTS[s.slot])}` };
}
views.steps = () => {
  if (!S.steps.length) return `<div class="wrap"><div class="page-head"><h1 class="display">${t('steps_title')}</h1></div>
    <div class="empty">${i('route')}<p>${t('steps_empty')}</p><a class="btn btn-lime" href="${S.profile ? '#/analysis' : '#/start'}">${S.profile ? t('to_analysis') : t('cta_start')}${i('arrow-right')}</a></div></div>`;
  return `<div class="wrap">
    <div class="page-head"><h1 class="display">${t('steps_title')}</h1><p>${t('steps_sub')}</p>
      <div class="steps-sum">${STATUSES.map((st) => `<span class="${st}"><b>${S.steps.filter((s) => STATUSES.indexOf(s.status) >= STATUSES.indexOf(st)).length}</b>${t('st_' + st)}</span>`).join('<i></i>')}</div></div>
    <div class="grid-cards">${S.steps.map((s, n) => {
      const info = stepInfo(s);
      if (!info) return '';
      return `<div class="card step-card reveal">
        <div class="card-top">${info.tag}<span class="code">${s.code}</span></div>
        <div><h3>${info.title}</h3><div class="org">${info.sub}</div></div>
        <div class="tracker">${STATUSES.map((st) => `<button class="${st} ${STATUSES.indexOf(s.status) >= STATUSES.indexOf(st) ? 'on' : ''} ${STATUSES.indexOf(s.status) + 1 === STATUSES.indexOf(st) ? 'next' : ''}" data-st="${st}" data-n="${n}">${st === 'done' ? i('party-popper') : ''}${t('st_' + st)}</button>`).join('')}</div>
        <p class="step-hint ${s.status}">${i(s.status === 'done' ? 'party-popper' : 'info')}${t('step_hint_' + s.status)}</p>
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
    save(); updateBadge(); render({ keepScroll: true });
    if (b.dataset.st === 'done' && was !== 'done' && !reduced) {
      confetti({ particleCount: 110, spread: 75, origin: { y: 0.7 }, colors: ['#c8f03c', '#6e4cff', '#ff6a3d', '#38c6f4'] });
    }
  } else if (b.dataset.again) { S.steps[n].again = b.dataset.again === '1'; save(); render({ keepScroll: true }); }
  else if (b.dataset.rm) { S.steps.splice(+b.dataset.rm, 1); save(); updateBadge(); render({ keepScroll: true }); }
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
      field: S.profile?.field ?? null, course: S.profile?.course ?? null, ownHousing: S.profile?.ownHousing ?? null,
      priority: S.profile?.priority ?? null, before: S.before, after: S.after, sus: S.sus,
      contactsDone: S.steps.filter((s) => s.status === 'done').length, stepsTotal: S.steps.length,
      byKind: ['opp', 'vac', 'amb'].reduce((o, k) => ({ ...o, [k]: S.steps.filter((s) => s.kind === k).length }), {}),
      again: S.steps.filter((s) => s.again === true).length, planSource: S.plan?.source ?? null,
      lang: getLang(), date: new Date().toISOString().slice(0, 10),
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
  ['home', 'house', '#/'], ['analysis', 'trending-up', '#/analysis'], ['vac', 'briefcase', '#/vacancies'],
  ['opps', 'compass', '#/opps'], ['steps', 'circle-check', '#/steps'],
];
const ALIASES = { match: 'analysis', calc: 'analysis', paths: 'analysis' };
const NAV_OF = { start: 'analysis', analysis: 'analysis', vacancies: 'vac', opp: 'opps' };

function shell() {
  const th = document.documentElement.dataset.theme;
  document.body.innerHTML = `
  <header class="top"><div class="wrap">
    <a class="logo" href="#/"><span class="logo-mark">${logoMark()}</span><span>мүмкін<small>${t('brandTag')}</small></span></a>
    <nav class="desk-nav">${NAV.map(([k, , h]) => `<a href="${h}" data-nav="${k}">${t('nav_' + k)}</a>`).join('')}<a href="#/progress" data-nav="progress">${t('nav_progress')}</a></nav>
    <div class="top-actions">
      <a class="game-pill" href="./">${i('train-front')}<span>${t('nav_game')}</span></a>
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
  let [route, arg] = location.hash.replace(/^#\/?/, '').split('/');
  route = ALIASES[route] || route;
  const name = views[route] ? route : 'home';
  const y = scrollY;
  // Пересоздаём #app, чтобы обработчики прошлого экрана не накапливались
  const old = $('#app');
  const app = old.cloneNode(false);
  old.replaceWith(app);
  app.innerHTML = views[name](arg);
  createIcons({ icons: ICONS, root: app });
  views[name].after?.(app, arg);
  const navKey = NAV_OF[name] || name;
  $$('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === navKey));
  document.title = `мүмкін — ${t('nav_' + (NAV.some((n) => n[0] === navKey) || navKey === 'progress' ? navKey : 'home'))}`;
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

// Шапка при прокрутке: опускается, становится «таблеткой» и прозрачнее. Только класс — всё движение в CSS.
let headerTick = false;
function syncHeader() {
  headerTick = false;
  document.querySelector('.top')?.classList.toggle('scrolled', scrollY > 24);
}
addEventListener('scroll', () => { if (!headerTick) { headerTick = true; requestAnimationFrame(syncHeader); } }, { passive: true });
syncHeader();
