// Собственная логика продукта. Чистые функции без DOM и без сети —
// их легко объяснить жюри и проверить тестами (npm test).
//
// Профиль студента: { field, skills[], course (1–4), ownHousing (bool), priority: 'money'|'growth'|'business' }

/* ---------- 1. Подбор возможностей (проба / задача / встреча / наставник) ---------- */
export function rankOpps(opps, p) {
  if (!p) return opps.map((o) => ({ opp: o, score: 0, reasons: [] }));
  const out = [];
  for (const o of opps) {
    if (p.course < o.minCourse) continue;
    let score = 0;
    const reasons = [];
    if (o.field === p.field) { score += 55; reasons.push('field'); }
    if (p.priority === 'money' && o.stipend > 0) { score += 25; reasons.push('stipend'); }
    if (p.priority === 'growth' && (o.type === 'mentor' || o.type === 'trial')) { score += 25; reasons.push('growth'); }
    if (p.priority === 'business' && (o.field === 'biz' || o.type === 'meeting')) { score += 25; reasons.push('business'); }
    if (o.hours <= 4) { score += 10; reasons.push('short'); }
    if (o.format === 'online') score += 5;
    out.push({ opp: o, score: Math.min(100, score), reasons });
  }
  return out.sort((a, b) => b.score - a.score || a.opp.hours - b.opp.hours);
}

/* ---------- 2. Подбор вакансий ---------- */
const LEVEL_FIT = { 1: ['intern'], 2: ['intern'], 3: ['intern', 'junior'], 4: ['junior', 'intern'] };
export function rankVacancies(vacs, p) {
  if (!p) return vacs.map((v) => ({ vac: v, score: 0, reasons: [] }));
  const maxSal = Math.max(...vacs.map((v) => v.salary));
  return vacs.map((v) => {
    let score = 0;
    const reasons = [];
    if (v.field === p.field) { score += 40; reasons.push('field'); }
    const common = v.skills.filter((s) => p.skills?.includes(s));
    if (common.length) { score += Math.min(30, common.length * 15); reasons.push('skills'); }
    if ((LEVEL_FIT[p.course] || []).includes(v.level)) { score += 15; reasons.push('level'); }
    else if (v.level === 'lead' || v.level === 'middle') score -= 10;
    if (p.priority === 'money') { score += Math.round((v.salary / maxSal) * 15); if (v.salary >= 300) reasons.push('salary'); }
    if (p.priority === 'growth' && (v.schedule === 'hybrid' || v.level === 'junior')) score += 8;
    if (v.schedule === 'remote' || v.schedule === 'hybrid') reasons.push('remote');
    return { vac: v, score: Math.max(0, Math.min(100, score)), reasons, common };
  }).sort((a, b) => b.score - a.score || b.vac.salary - a.vac.salary);
}

/* ---------- 3. «Реальность vs Мегаполис»: чистый остаток на 1 и 3 года ---------- */
// Возвращает по каждому городу: месячные расходы, месячный остаток в 1-й год,
// накопленный остаток за 1 и за 3 года (зарплата растёт на growth в год, цены — нет: это ориентир).
export function cashflow(market, city, p, { shareRent = false } = {}) {
  const out = {};
  for (const k of ['krg', 'ast']) {
    const m = market[k];
    const c = city[k];
    let rent = c.rent;
    if (k === 'krg' && p.ownHousing) rent = 0;
    else if (shareRent) rent = Math.round(rent / 2);
    const costs = { rent, utilities: c.utilities, transport: c.transport, food: c.food };
    const spend = rent + c.utilities + c.transport + c.food;
    const yearNet = (y) => Math.round((m.salary * (1 + m.growth) ** y - spend) * 12);
    out[k] = {
      salary: m.salary, costs, spend,
      monthly: m.salary - spend,
      y1: yearNet(0),
      y3: yearNet(0) + yearNet(1) + yearNet(2),
    };
  }
  out.diff1 = out.krg.y1 - out.ast.y1;
  out.diff3 = out.krg.y3 - out.ast.y3;
  return out;
}

/* ---------- 4. Карьерный трек и дефицит кадров ---------- */
export function careerTrack(market) {
  const { krg, ast } = market;
  return {
    openKrg: krg.open, openAst: ast.open,
    perVacKrg: krg.perVac, perVacAst: ast.perVac,
    perLeadKrg: krg.perLead, perLeadAst: ast.perLead,
    // во сколько раз ниже конкуренция на управленческие роли в регионе
    leadCompetitionX: Math.round((ast.perLead / krg.perLead) * 10) / 10,
    leadYearsKrg: krg.leadYears, leadYearsAst: ast.leadYears,
    employers: market.employers,
  };
}

/* ---------- 5. Льготы и программы: подходит / возможно / нет ---------- */
export function checkPrograms(p) {
  const r = [];
  r.push(p.course >= 3 ? { id: 'practice', status: 'yes', why: 'practice_yes' } : { id: 'practice', status: 'maybe', why: 'practice_later' });
  r.push(p.priority === 'business' ? { id: 'grant', status: 'yes', why: 'grant_yes' } : { id: 'grant', status: 'maybe', why: 'grant_maybe' });
  r.push(['med', 'edu'].includes(p.field) ? { id: 'village', status: 'maybe', why: 'village_maybe' } : { id: 'village', status: 'no', why: 'village_no' });
  r.push(p.ownHousing ? { id: 'housing', status: 'no', why: 'housing_no' } : { id: 'housing', status: 'maybe', why: 'housing_maybe' });
  r.push(['eng', 'med'].includes(p.field) ? { id: 'corporate', status: 'yes', why: 'corporate_yes' } : { id: 'corporate', status: 'no', why: 'corporate_no' });
  const order = { yes: 0, maybe: 1, no: 2 };
  return r.sort((a, b) => order[a.status] - order[b.status]);
}

/* ---------- 6. Риски (правила, без ИИ) ---------- */
export function risks(p, ctx) {
  const { track, cf, juniorCount } = ctx;
  const out = [];
  if (track.employers <= 3) out.push({ key: 'dep', vars: { n: track.employers } });
  const gap = Math.round((1 - cf.krg.salary / cf.ast.salary) * 100);
  if (gap >= 15) out.push({ key: 'gap', vars: { pct: gap } });
  if (juniorCount < 3) out.push({ key: 'few', vars: { n: juniorCount } });
  const rentPct = Math.round((cf.krg.costs.rent / cf.krg.salary) * 100);
  if (rentPct >= 35) out.push({ key: 'rent', vars: { pct: rentPct } });
  if (p.priority === 'business') out.push({ key: 'biz', vars: {} });
  if (!out.length) out.push({ key: 'none', vars: {} });
  return out;
}

/* ---------- 7. Пошаговый план на 12 месяцев (запасной вариант без ИИ) ---------- */
// tr(key, vars) — функция перевода, чтобы логика не зависела от интерфейса.
export function localPlan(p, ctx, tr) {
  const { opps, vacs, amb, track, cf, topSkill } = ctx;
  const o = opps[0];
  const intern = vacs.find((v) => v.vac.level === 'intern') || vacs[0];
  const apply = vacs.slice(0, 3).map((v) => `«${tr.L(v.vac.title)}»`).join(', ');
  const m1 = [];
  if (o) m1.push(tr.t('pi_try', { opp: tr.L(o.opp.title), org: tr.L(o.opp.org) }));
  if (amb) m1.push(tr.t('pi_amb', { name: tr.L(amb.name) }));
  if (topSkill) m1.push(tr.t('pi_skill', { skill: tr.skill(topSkill.skill), n: topSkill.n }));
  if (p.course >= 4 && intern) m1.push(tr.t('pi_grad', { org: tr.L(intern.vac.company) }));

  const m2 = [];
  if (intern) m2.push(tr.t('pi_intern', { vac: tr.L(intern.vac.title), org: tr.L(intern.vac.company) }));
  m2.push(tr.t(p.priority === 'business' ? 'pi_biz' : 'pi_portfolio'));

  const m3 = [];
  if (apply) m3.push(tr.t('pi_apply', { list: apply }));
  if (p.priority === 'money') m3.push(tr.t('pi_money'));
  if (p.priority === 'growth') m3.push(tr.t('pi_lead'));
  if (p.priority === 'business') m3.push(tr.t('pi_bizmvp'));

  const m4 = [tr.t('pi_goal', { salary: Math.round(cf.krg.salary * (1 + (ctx.growth ?? 0))), years: track.leadYearsKrg })];

  return {
    source: 'rules',
    months: [
      { title: tr.t('p_m1'), items: m1 }, { title: tr.t('p_m2'), items: m2 },
      { title: tr.t('p_m3'), items: m3 }, { title: tr.t('p_m4'), items: m4 },
    ],
    risks: risks(p, ctx).map((r) => ({ risk: tr.t('rk_' + r.key, r.vars), fix: tr.t('rf_' + r.key, r.vars) })),
    vacancyIds: vacs.slice(0, 3).map((v) => v.vac.id),
  };
}

/** Самый востребованный в вакансиях направления навык, которого у студента нет. */
export function missingSkill(vacs, field, have = []) {
  const cnt = {};
  for (const v of vacs) if (v.field === field) for (const s of v.skills) if (!have.includes(s)) cnt[s] = (cnt[s] || 0) + 1;
  const best = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  return best ? { skill: best[0], n: best[1] } : null;
}

/** Проверка ответа ИИ: структура и только известные id вакансий. Иначе — null (берём план по правилам). */
export function validateAiPlan(x, knownVacIds) {
  if (!x || !Array.isArray(x.months) || x.months.length < 3 || !Array.isArray(x.risks)) return null;
  const ok = (s) => typeof s === 'string' && s.trim().length > 0 && s.length < 400;
  if (!x.months.every((m) => ok(m.title) && Array.isArray(m.items) && m.items.length && m.items.every(ok))) return null;
  if (!x.risks.every((r) => ok(r.risk) && ok(r.fix))) return null;
  const ids = (x.vacancy_ids || []).filter((id) => knownVacIds.includes(id)).slice(0, 3);
  return { source: 'ai', months: x.months.slice(0, 4), risks: x.risks.slice(0, 4), vacancyIds: ids };
}

/** System Usability Scale: 10 ответов 1..5 → 0..100. */
export function susScore(answers) {
  if (answers.length !== 10 || answers.some((a) => !(a >= 1 && a <= 5))) return null;
  const sum = answers.reduce((s, a, i) => s + (i % 2 === 0 ? a - 1 : 5 - a), 0);
  return sum * 2.5;
}

/** Анонимный код заявки — вместо имени и телефона. */
export function requestCode(rand = Math.random) {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = 'KRG-';
  for (let i = 0; i < 5; i++) s += abc[Math.floor(rand() * abc.length)];
  return s;
}
