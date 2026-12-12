import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rankOpps, calcCities, susScore, requestCode } from '../src/logic.js';
import { OPPS, CITY, FIELD_SALARY, PATHS, FIELDS } from '../src/data.js';

const profile = { field: 'it', course: 1, hours: 6, format: 'any', types: ['trial'] };

test('подбор: первым идёт возможность своего направления и типа', () => {
  const r = rankOpps(OPPS, profile);
  assert.equal(r[0].opp.field, 'it');
  assert.equal(r[0].opp.type, 'trial');
  assert.ok(r[0].reasons.includes('field'));
});

test('подбор: курс ниже минимального отсекает возможность', () => {
  const r = rankOpps(OPPS, { ...profile, field: 'eng', course: 1 });
  assert.ok(!r.some((x) => x.opp.minCourse > 1));
});

test('подбор: балл не больше 100 и отсортирован', () => {
  const r = rankOpps(OPPS, { ...profile, types: ['trial', 'task', 'meeting', 'mentor'] });
  for (let i = 1; i < r.length; i++) assert.ok(r[i - 1].score >= r[i].score);
  assert.ok(r.every((x) => x.score <= 100));
});

test('калькулятор: жизнь с родителями обнуляет аренду только в Караганде', () => {
  const c = calcCities(CITY, FIELD_SALARY.it, { withParents: true });
  assert.equal(c.krg.rent, 0);
  assert.equal(c.ast.rent, CITY.ast.rent);
  assert.equal(c.krg.left, FIELD_SALARY.it.krg - (CITY.krg.food + CITY.krg.transport + CITY.krg.other));
});

test('калькулятор: соседи делят аренду пополам', () => {
  const c = calcCities(CITY, FIELD_SALARY.it, { shareRent: true });
  assert.equal(c.alm.rent, CITY.alm.rent / 2);
});

test('SUS: эталонные значения', () => {
  assert.equal(susScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]), 100);
  assert.equal(susScore([1, 5, 1, 5, 1, 5, 1, 5, 1, 5]), 0);
  assert.equal(susScore([3, 3, 3, 3, 3, 3, 3, 3, 3, 3]), 50);
  assert.equal(susScore([3, 3]), null);
});

test('код заявки не содержит персональных данных и имеет формат', () => {
  assert.match(requestCode(), /^KRG-[A-Z0-9]{5}$/);
});

test('данные: у каждого направления 3 пути и ссылки на существующие возможности', () => {
  for (const f of Object.keys(FIELDS)) {
    assert.equal(PATHS[f].length, 3);
    for (const p of PATHS[f]) assert.ok(OPPS.find((o) => o.id === p.opp), p.opp);
  }
});
