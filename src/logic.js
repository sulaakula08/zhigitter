// Собственная логика продукта: подбор возможностей, калькулятор, SUS.
// Чистые функции без DOM — их легко объяснить жюри и проверить тестами (npm test).

/**
 * Подбор возможностей под профиль студента.
 * Балл (макс. 100) складывается из понятных правил, каждое даёт причину,
 * которую мы показываем пользователю («почему подходит»).
 */
export function rankOpps(opps, profile) {
  if (!profile) return opps.map((o) => ({ opp: o, score: 0, reasons: [] }));
  const res = [];
  for (const o of opps) {
    if (profile.course < o.minCourse) continue; // жёсткое ограничение: курс
    let score = 0;
    const reasons = [];
    if (o.field === profile.field) { score += 45; reasons.push('field'); }
    if (o.hours <= profile.hours) { score += 20; reasons.push('hours'); }
    else if (o.hours <= profile.hours * 2) { score += 8; }
    if (profile.format === 'any' || o.format === profile.format) { score += 15; reasons.push('format'); }
    if (profile.types?.includes(o.type)) { score += 15; reasons.push('type'); }
    if (o.stipend > 0) { score += 5; reasons.push('stipend'); }
    res.push({ opp: o, score: Math.min(100, score), reasons });
  }
  return res.sort((a, b) => b.score - a.score || a.opp.hours - b.opp.hours);
}

/** Месячный остаток в каждом городе, тыс. ₸. */
export function calcCities(cities, salary, { withParents = false, shareRent = false } = {}) {
  const out = {};
  for (const [key, c] of Object.entries(cities)) {
    let rent = c.rent;
    if (key === 'krg' && withParents) rent = 0;
    else if (shareRent) rent = Math.round(rent / 2);
    const spend = rent + c.food + c.transport + c.other;
    out[key] = { salary: salary[key], rent, spend, left: salary[key] - spend };
  }
  return out;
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
