// Данные мира игры: карта, наставники, тексты RU/KZ.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STATIONS, LINES, TXT } from '../src/game/content.js';
import { STOPS, ORDER, DISTRICTS, LINE_PATH } from '../src/game/karaganda.js';
import { MENTORS, offlineAnswer } from '../src/game/mentors.js';
import { AMBASSADORS, OPPS } from '../src/data.js';

test('каждая станция стоит на карте, в своём районе, и линия проходит через все', () => {
  const ids = new Set(DISTRICTS.map((d) => d.id));
  for (const s of STATIONS) {
    assert.ok(STOPS[s.id], `нет точки для ${s.id}`);
    assert.ok(ids.has(STOPS[s.id].d), `нет района ${STOPS[s.id].d}`);
    assert.ok(ORDER.includes(s.id));
  }
  assert.equal(ORDER[0], 'start');
  assert.equal(ORDER.at(-1), 'end');
  assert.match(LINE_PATH, /^M[\d.]+ [\d.]+( C[\d. ,-]+)+$/);
});

test('у каждой линии есть наставник-амбассадор, 4 вопроса, задача на RU и KZ', () => {
  for (const line of Object.keys(LINES)) {
    const m = MENTORS[line];
    assert.ok(m, `нет наставника для ${line}`);
    assert.ok(AMBASSADORS.some((a) => a.id === m.amb && a.field === line), `амбассадор ${m.amb} не из ${line}`);
    assert.equal(m.qa.length, 4);
    for (const x of [m.hello, m.task, m.role, ...m.qa.flatMap((y) => [y.q, y.a])]) { assert.ok(x.ru); assert.ok(x.kz); }
  }
});

test('без интернета наставник отвечает готовым ответом или честной заглушкой', () => {
  const q = MENTORS.it.qa[0];
  assert.equal(offlineAnswer('it', q.q.ru, 'ru'), q.a.ru);
  assert.equal(offlineAnswer('it', q.q.kz, 'kz'), q.a.kz);
  assert.match(offlineAnswer('it', 'что-то своё', 'ru'), /вживую/);
});

test('для проездного находятся проба и задача', () => {
  assert.ok(OPPS.some((o) => o.type === 'trial'));
  assert.ok(OPPS.some((o) => o.type === 'task'));
});

test('тексты RU и KZ: одинаковые ключи и одинаковые {подстановки}', () => {
  const vars = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  assert.deepEqual(Object.keys(TXT.ru).sort(), Object.keys(TXT.kz).sort());
  for (const k of Object.keys(TXT.ru)) assert.equal(vars(TXT.ru[k]), vars(TXT.kz[k]), k);
});
