// Чистая логика игры: статы, эволюция, деньги, маршрут. Без DOM — покрыта тестами.
import { STATIONS, STATS } from './content.js';
import { MARKET, CITY } from '../data.js';

export const NEED_FOR_TERMINAL = 3;

export const newRun = () => ({
  who: null, // 'school' | 'local' | 'away'
  guesses: null, // { stationId: тыс. ₸ } или null, если пропустил
  stats: { mind: 0, hands: 0, people: 0 },
  fit: {}, // line → сумма «тяги»
  found: [], // id станций по порядку открытия
  choices: {}, // stationId → индекс ответа
  at: null, // станция, где стоит поезд
  plan: {}, // шаг → отмечен
  questSent: false,
});

/** Применить выбор на станции: статы и «тяга» к линии растут, станция открыта. Повтор не засчитывается. */
export function choose(run, stationId, idx) {
  const st = STATIONS.find((s) => s.id === stationId);
  if (!st || run.choices[stationId] !== undefined) return run;
  const opt = st.a[idx];
  const stats = { ...run.stats };
  for (const [k, v] of Object.entries(opt.d)) stats[k] += v;
  const fit = { ...run.fit, [st.line]: (run.fit[st.line] || 0) + 1 + opt.fit };
  return { ...run, stats, fit, choices: { ...run.choices, [stationId]: idx }, found: [...run.found, stationId], at: stationId };
}

/** Линия с наибольшей «тягой»; при равенстве — та, что открыта раньше. */
export function topLine(run) {
  let best = null;
  for (const id of run.found) {
    const l = STATIONS.find((s) => s.id === id).line;
    if (best === null || run.fit[l] > run.fit[best]) best = l;
  }
  return best;
}

/** Лучший стат; при равенстве порядок mind → hands → people. */
export function topStat(stats) {
  return Object.keys(STATS).reduce((a, b) => (stats[b] > stats[a] ? b : a));
}

/** Стадия эволюции: 0 — пассажир, 1 — форма линии (1+ станция), 2 — финальная (3+ станции). */
export const stageOf = (run) => (run.found.length >= NEED_FOR_TERMINAL ? 2 : run.found.length >= 1 ? 1 : 0);

export function form(run) {
  return { stage: stageOf(run), line: topLine(run), stat: topStat(run.stats) };
}

/** Главная профессия маршрута: открытая станция лучшей линии с максимальной «тягой» выбора. */
export function topStation(run) {
  const line = topLine(run);
  const mine = run.found.map((id) => STATIONS.find((s) => s.id === id)).filter((s) => s.line === line);
  return mine.sort((a, b) => b.a[run.choices[b.id]].fit - a.a[run.choices[a.id]].fit)[0] || null;
}

/** Зарплата в Астане: та же профессия, пересчитанная по соотношению рынков направления. */
export const astSalary = (st) => Math.round((st.salary * MARKET[st.line].ast.salary) / MARKET[st.line].krg.salary);

const spend = (c) => c.rent + c.utilities + c.transport + c.food;
/** Остаток за год (тыс. ₸) в Караганде и Астане. */
export function yearLeft(st) {
  const krg = (st.salary - spend(CITY.krg)) * 12;
  const ast = (astSalary(st) - spend(CITY.ast)) * 12;
  return { krg, ast, diff: krg - ast };
}

/** Сколько догадок попало в ±20% от тестовой зарплаты. */
export function guessHits(guesses) {
  if (!guesses) return null;
  return Object.entries(guesses).filter(([id, g]) => {
    const real = STATIONS.find((s) => s.id === id).salary;
    return Math.abs(g - real) / real <= 0.2;
  }).length;
}

/** Маршрут на год: 5 станций от «этот месяц» до «2031». Зависит от профессии и лучшего стата. */
export function route(run) {
  const st = topStation(run);
  if (!st) return [];
  const stat = topStat(run.stats);
  return [
    { id: 'quest', when: 'p_now', key: 's_quest', vars: {} },
    { id: 'first', when: 'p_1', text: st.first },
    { id: 'skill', when: 'p_2', key: 's_skill', vars: { stat } },
    { id: 'trial', when: 'p_3', key: 's_trial', vars: { place: st.place } },
    { id: 'goal', when: 'p_goal', key: 's_goal', vars: { job: st.name, pay: st.salary } },
  ];
}
