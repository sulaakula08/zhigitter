import test from 'node:test';
import assert from 'node:assert/strict';
import { STATIONS, TXT, LINES, GUESS_IDS } from '../src/game/content.js';
import { newRun, choose, topLine, topStat, stageOf, form, topStation, astSalary, yearLeft, guessHits, route } from '../src/game/logic.js';

test('выбор меняет статы, тягу и открывает станцию один раз', () => {
  let r = choose(newRun(), 'mine', 0);
  assert.deepEqual(r.stats, { mind: 1, hands: 2, people: 0 });
  assert.equal(r.fit.eng, 3);
  assert.deepEqual(r.found, ['mine']);
  const again = choose(r, 'mine', 1);
  assert.equal(again, r);
});

test('эволюция: 0 → 1 → 2 по числу станций', () => {
  let r = newRun();
  assert.equal(stageOf(r), 0);
  r = choose(r, 'dev', 0);
  assert.equal(stageOf(r), 1);
  r = choose(choose(r, 'data', 0), 'teacher', 1);
  assert.equal(stageOf(r), 2);
  assert.equal(form(r).line, 'it');
  assert.equal(form(r).stat, 'mind');
});

test('линия определяется тягой выборов, а не порядком', () => {
  let r = choose(newRun(), 'design', 1); // creative +2
  r = choose(r, 'doctor', 0); // med +3
  assert.equal(topLine(r), 'med');
});

test('topStat при равенстве берёт первый', () => {
  assert.equal(topStat({ mind: 1, hands: 1, people: 0 }), 'mind');
  assert.equal(topStat({ mind: 0, hands: 1, people: 3 }), 'people');
});

test('главная профессия — из лучшей линии', () => {
  let r = choose(newRun(), 'power', 1); // eng +2
  r = choose(r, 'mine', 0); // eng +3
  assert.equal(topStation(r).id, 'mine');
});

test('деньги: Астана по соотношению рынка, остаток считается', () => {
  const dev = STATIONS.find((s) => s.id === 'dev');
  assert.equal(astSalary(dev), 450);
  const y = yearLeft(dev);
  assert.equal(y.krg, (330 - 268) * 12);
  assert.equal(y.ast, (450 - 422) * 12);
  assert.equal(y.diff, y.krg - y.ast);
});

test('интуиция: попадания в ±20%', () => {
  assert.equal(guessHits(null), null);
  assert.equal(guessHits({ mine: 500, dev: 100, teacher: 330 }), 2);
});

test('маршрут: 5 шагов, цель — главная профессия', () => {
  assert.deepEqual(route(newRun()), []);
  const r = choose(choose(choose(newRun(), 'teacher', 0), 'doctor', 1), 'finance', 1);
  const steps = route(r);
  assert.equal(steps.length, 5);
  assert.equal(steps[0].id, 'quest');
  assert.equal(steps[4].vars.job.ru, 'Учитель');
});

test('данные: тексты RU/KZ совпадают по ключам, у станций всё заполнено', () => {
  assert.deepEqual(Object.keys(TXT.ru).sort(), Object.keys(TXT.kz).sort());
  for (const s of STATIONS) {
    assert.ok(LINES[s.line]);
    for (const k of ['name', 'place', 'day', 'q', 'first']) assert.ok(s[k].ru && s[k].kz, `${s.id}.${k}`);
    assert.equal(s.a.length, 2);
  }
  for (const id of GUESS_IDS) assert.ok(STATIONS.some((s) => s.id === id));
});
