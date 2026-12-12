// Серверная функция: ИИ-план на 12 месяцев и анализ рисков через Gemini API.
// Ключ хранится только на сервере: переменная окружения GEMINI_API_KEY
// (локально — файл .env.local в корне проекта, на хостинге — настройки Environment Variables).
// Персональных данных сюда не приходит: только направление, навыки, курс,
// есть ли жильё, приоритет и уже посчитанные на клиенте цифры.
// Если ИИ недоступен или ответ не прошёл проверку — сайт показывает план по правилам.
import { GoogleGenAI } from '@google/genai';

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

const SCHEMA = {
  type: 'object',
  properties: {
    months: {
      type: 'array',
      items: {
        type: 'object',
        properties: { title: { type: 'string' }, items: { type: 'array', items: { type: 'string' } } },
        required: ['title', 'items'],
      },
    },
    risks: {
      type: 'array',
      items: { type: 'object', properties: { risk: { type: 'string' }, fix: { type: 'string' } }, required: ['risk', 'fix'] },
    },
    vacancy_ids: { type: 'array', items: { type: 'string' } },
  },
  required: ['months', 'risks', 'vacancy_ids'],
};

const SYSTEM = `Ты карьерный консультант для студентов колледжей и вузов Караганды (Казахстан).
Составь честный пошаговый план на 12 месяцев и разбор рисков для одного студента.
Правила:
- Пиши на языке из поля lang (ru — русский, kz — казахский). Коротко, конкретно, на «ты».
- Ровно 4 периода: «Месяцы 1–3», «Месяцы 4–6», «Месяцы 7–9», «Месяцы 10–12» (на нужном языке). В каждом 2–4 действия.
- Если студент на 4 курсе, в первый период добавь, что сделать за 3 месяца до выпуска.
- Опирайся ТОЛЬКО на переданные данные: организации, вакансии, амбассадора, цифры. Не выдумывай компании, программы и цифры.
- В vacancy_ids верни до 3 id из списка vacancies, которые подходят прямо сейчас. Других id не придумывай.
- 2–4 риска, у каждого конкретный способ снизить его (например, гибрид или удалёнка при малом числе работодателей).
- Не дави на студента: уехать — тоже нормальный выбор. Задача — показать реальные возможности Караганды.
- Данные тестовые; не называй их официальной статистикой.`;

/** Общая логика: принимает тело запроса, возвращает [status, json]. Используется и на хостинге, и в dev-сервере Vite. */
export async function makePlan(body, env = process.env) {
  if (!env.GEMINI_API_KEY) return [503, { error: 'no_key' }];
  // Белый список полей: всё лишнее отбрасываем
  const input = {
    lang: body?.lang === 'kz' ? 'kz' : 'ru',
    profile: body?.profile,
    numbers: body?.numbers,
    programs: body?.programs,
    opportunities: body?.opportunities?.slice(0, 4),
    vacancies: body?.vacancies?.slice(0, 8),
    ambassador: body?.ambassador,
  };
  if (JSON.stringify(input).length > 12000) return [413, { error: 'too_large' }];
  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  const ask = () => ai.models.generateContent({
    model: env.GEMINI_MODEL || MODEL,
    contents: JSON.stringify(input),
    config: {
      systemInstruction: SYSTEM, responseMimeType: 'application/json', responseJsonSchema: SCHEMA, temperature: 0.4,
      // Короткое «обдумывание» — план нужен быстро (медленный интернет у пользователей)
      thinkingConfig: { thinkingLevel: 'LOW' },
    },
  });
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const text = (await ask()).text;
      if (!text) return [502, { error: 'empty' }];
      return [200, JSON.parse(text)];
    } catch (err) {
      lastErr = err;
      // Повторяем один раз только при сетевом сбое; ошибки API (ключ, лимит) не повторяем
      if (!/fetch failed|ECONNRESET|ETIMEDOUT|network/i.test(String(err?.message))) break;
    }
  }
  return [502, { error: 'ai', message: String(lastErr?.message || lastErr).slice(0, 200) }];
}

// Формат серверной функции Vercel: файл api/plan.js → POST /api/plan
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const [status, json] = await makePlan(body);
  return res.status(status).json(json);
}
