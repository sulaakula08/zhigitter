// Серверная функция: «звонок наставнику» в игре — ИИ-репетиция разговора через Gemini.
// Ключ только на сервере (GEMINI_API_KEY). Персональных данных не приходит: только линия, язык
// и последние реплики. Если ИИ недоступен — клиент отвечает готовыми ответами наставника.
import { GoogleGenAI } from '@google/genai';
import { MENTORS } from '../src/game/mentors.js';
import { AMBASSADORS } from '../src/data.js';

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

function system(line, lang) {
  const m = MENTORS[line];
  const a = AMBASSADORS.find((x) => x.id === m.amb);
  const facts = m.qa.map((x) => `— ${x.q.ru}: ${x.a.ru}`).join('\n');
  return `Ты играешь наставника в учебной игре про профессии Караганды (Казахстан). Это репетиция разговора для школьника или студента.
Кто ты: ${a.name.ru}. ${a.story.ru} Роль: ${m.role.ru}.
Твои факты (тестовые, придерживайся их, цифры не выдумывай):
${facts}
Ты уже поздоровался и представился в начале звонка — не здоровайся снова, сразу отвечай на последний вопрос по сути.
Правила:
- Отвечай на языке: ${lang === 'kz' ? 'казахский' : 'русский'}. На «ты», живо, как в мессенджере.
- 1–3 коротких предложения, до 45 слов. Без списков, без эмодзи, без «отличный вопрос».
- Честно: если чего-то не знаешь — скажи и предложи спросить на живой встрече.
- Не дави остаться: уехать тоже нормально. Покажи, что можно сделать в Караганде.
- Не проси и не обсуждай личные данные (телефон, адрес, фамилия). Не давай медицинских и юридических советов.
- Если вопрос не про работу, учёбу или город — мягко верни разговор к профессии.`;
}

export async function mentorReply(body, env = process.env) {
  if (!env.GEMINI_API_KEY) return [503, { error: 'no_key' }];
  const line = Object.hasOwn(MENTORS, body?.line) ? body.line : null;
  if (!line) return [400, { error: 'line' }];
  const lang = body?.lang === 'kz' ? 'kz' : 'ru';
  const history = (Array.isArray(body?.history) ? body.history : []).slice(-8)
    .filter((h) => (h?.role === 'user' || h?.role === 'model') && typeof h.text === 'string')
    .map((h) => ({ role: h.role, parts: [{ text: h.text.slice(0, 400) }] }));
  if (!history.length || history.at(-1).role !== 'user') return [400, { error: 'history' }];
  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  try {
    const r = await ai.models.generateContent({
      model: env.GEMINI_MODEL || MODEL,
      contents: history,
      config: { systemInstruction: system(line, lang), temperature: 0.7, maxOutputTokens: 400, thinkingConfig: { thinkingLevel: 'LOW' } },
    });
    const text = (r.text || '').trim();
    if (!text) return [502, { error: 'empty' }];
    return [200, { text: text.slice(0, 600) }];
  } catch (err) {
    return [502, { error: 'ai', message: String(err?.message || err).slice(0, 200) }];
  }
}

// Vercel: файл api/mentor.js → POST /api/mentor
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const [status, json] = await mentorReply(body);
  return res.status(status).json(json);
}
