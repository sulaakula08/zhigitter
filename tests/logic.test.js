import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  rankOpps, rankVacancies, cashflow, careerTrack, checkPrograms, risks, localPlan, missingSkill,
  validateAiPlan, susScore, requestCode,
} from '../src/logic.js';
import { OPPS, VACANCIES, MARKET, CITY, PATHS, FIELDS, AMBASSADORS, SKILLS } from '../src/data.js';

const p = { field: 'it', skills: ['QA'], course: 2, ownHousing: true, priority: 'money' };
const tr = { t: (k, v) => k + JSON.stringify(v || {}), L: (o) => o.ru, skill: (s) => s };

test('вакансии: своё направление, совпавший навык и уровень по курсу — выше', () => {
  const r = rankVacancies(VACANCIES, p);
  assert.equal(r[0].vac.field, 'it');
  assert.equal(r[0].vac.level, 'intern'); // 2 курс — стажировка
  assert.ok(r[0].reasons.includes('skills'));
});

test('вакансии: 4 курс получает junior-позиции', () => {
  const r = rankVacancies(VACANCIES, { ...p, course: 4, skills: ['JavaScript'] });
  assert.equal(r[0].vac.level, 'junior');
});

test('возможности: курс ниже минимального отсекается, приоритет «деньги» поднимает оплачиваемые', () => {
  const r = rankOpps(OPPS, { ...p, field: 'eng', course: 1 });
  assert.ok(!r.some((x) => x.opp.minCourse > 1));
  assert.ok(rankOpps(OPPS, p)[0].opp.stipend > 0);
});

test('остаток: своё жильё обнуляет аренду только в Караганде, коммуналка остаётся', () => {
  const cf = cashflow(MARKET.it, CITY, p);
  assert.equal(cf.krg.costs.rent, 0);
  assert.equal(cf.krg.costs.utilities, CITY.krg.utilities);
  assert.equal(cf.ast.costs.rent, CITY.ast.rent);
  assert.equal(cf.krg.y1, cf.krg.monthly * 12);
});

test('остаток: 3 года больше года и учитывает рост зарплаты', () => {
  const cf = cashflow(MARKET.it, CITY, { ...p, ownHousing: false });
  assert.ok(cf.krg.y3 > cf.krg.y1 * 3);
  assert.equal(cf.diff3, cf.krg.y3 - cf.ast.y3);
});

test('трек: конкуренция на руководящие роли считается как отношение', () => {
  const t = careerTrack(MARKET.it);
  assert.equal(t.leadCompetitionX, Math.round((17 / 4) * 10) / 10);
});

test('льготы: грант «подходит» при приоритете бизнес, жильё «нет» при своём жилье', () => {
  const r = checkPrograms({ ...p, priority: 'business' });
  assert.equal(r.find((x) => x.id === 'grant').status, 'yes');
  assert.equal(r.find((x) => x.id === 'housing').status, 'no');
  assert.equal(r[0].status, 'yes'); // сначала подходящие
});

test('риски: мало крупных работодателей → риск зависимости', () => {
  const cf = cashflow(MARKET.creative, CITY, p);
  const r = risks(p, { track: careerTrack(MARKET.creative), cf, juniorCount: 1 });
  assert.ok(r.some((x) => x.key === 'dep'));
  assert.ok(r.some((x) => x.key === 'few'));
});

test('план по правилам: 4 периода, есть риски и 3 вакансии', () => {
  const vacs = rankVacancies(VACANCIES, p);
  const ctx = {
    opps: rankOpps(OPPS, p), vacs, amb: AMBASSADORS[0], track: careerTrack(MARKET.it),
    cf: cashflow(MARKET.it, CITY, p), juniorCount: 3, topSkill: missingSkill(VACANCIES, 'it', p.skills), growth: 0.18,
  };
  const plan = localPlan(p, ctx, tr);
  assert.equal(plan.months.length, 4);
  assert.ok(plan.months.every((m) => m.items.length > 0));
  assert.equal(plan.vacancyIds.length, 3);
});

test('ответ ИИ: выдуманные id вакансий отбрасываются, кривая структура → null', () => {
  const good = { months: [1, 2, 3, 4].map((i) => ({ title: 'M' + i, items: ['x'] })), risks: [{ risk: 'r', fix: 'f' }], vacancy_ids: ['v-it-1', 'fake'] };
  assert.deepEqual(validateAiPlan(good, ['v-it-1']).vacancyIds, ['v-it-1']);
  assert.equal(validateAiPlan({ months: [] }, []), null);
  assert.equal(validateAiPlan({ ...good, risks: [{ risk: '' }] }, []), null);
});

test('недостающий навык берётся из вакансий направления', () => {
  const s = missingSkill(VACANCIES, 'it', ['QA']);
  assert.ok(s && !['QA'].includes(s.skill) && s.n >= 1);
});

test('SUS: эталонные значения', () => {
  assert.equal(susScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]), 100);
  assert.equal(susScore([3, 3, 3, 3, 3, 3, 3, 3, 3, 3]), 50);
  assert.equal(susScore([3, 3]), null);
});

test('код заявки без персональных данных', () => assert.match(requestCode(), /^KRG-[A-Z0-9]{5}$/));

test('данные: пути ссылаются на существующие возможности, у каждого направления есть рынок, навыки и амбассадор', () => {
  for (const f of Object.keys(FIELDS)) {
    assert.equal(PATHS[f].length, 3);
    for (const x of PATHS[f]) assert.ok(OPPS.find((o) => o.id === x.opp), x.opp);
    assert.ok(MARKET[f] && SKILLS[f]?.length && AMBASSADORS.find((a) => a.field === f));
    for (const v of VACANCIES.filter((v) => v.field === f)) for (const s of v.skills) assert.ok(SKILLS[f].includes(s), `${v.id}:${s}`);
  }
});
