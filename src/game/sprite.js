// Пиксельный персонаж 16×16 в SVG: база + слой линии (стадия 1) + предмет лучшего стата (стадия 2).
import { LINES } from './content.js';

const BASE = [
  '................',
  '.....HHHHHH.....',
  '....HHHHHHHH....',
  '....HSSSSSSH....',
  '....SSESSESS....',
  '....SSSSSSSS....',
  '.....SSMMSS.....',
  '......SSSS......',
  '....BBBBBBBB....',
  '...BBBBBBBBBB...',
  '...SBBBBBBBBS...',
  '...SBBBBBBBBS...',
  '....PPPPPPPP....',
  '....PPP..PPP....',
  '....PPP..PPP....',
  '....KKK..KKK....',
];

const PAL = { H: '#2b2233', S: '#f2c29b', E: '#1a1420', M: '#c0605a', B: '#6b6f8a', P: '#2c2f48', K: '#121320', W: '#f4f4f8', D: '#1d1f2b', R: '#ff4d5e', Y: '#ffc83d', L: '#fffbd0', G: '#1d1f2b', V: '#ff5d5d', N: '#c8f03c', T: '#cfd3e0' };

// Пиксели поверх базы: [x, y, цвет]
const row = (y, x0, x1, c) => Array.from({ length: x1 - x0 + 1 }, (_, i) => [x0 + i, y, c]);

const LINE_LAYER = {
  eng: { body: '#3b4a6b', px: [...row(0, 5, 10, 'Y'), ...row(1, 4, 11, 'Y'), ...row(2, 3, 12, 'Y'), [7, 1, 'L'], [8, 1, 'L'], ...row(10, 4, 11, 'Y')] },
  it: { body: '#1f8fc0', px: [...row(1, 4, 11, 'D'), [3, 2, 'D'], [12, 2, 'D'], [3, 3, 'D'], [12, 3, 'D'], [3, 4, 'R'], [12, 4, 'R'], [3, 5, 'R'], [12, 5, 'R']] },
  med: { body: '#f4f4f8', px: [[7, 9, 'R'], [8, 9, 'R'], [7, 10, 'R'], [8, 10, 'R'], [6, 10, 'R'], [9, 10, 'R'], [7, 11, 'R'], [8, 11, 'R'], [5, 8, 'D'], [10, 8, 'D'], [5, 9, 'D'], [10, 9, 'D']] },
  edu: { body: '#7a62e8', px: [[4, 4, 'G'], [7, 4, 'G'], [8, 4, 'G'], [11, 4, 'G'], ...row(3, 5, 6, 'G'), ...row(3, 9, 10, 'G'), ...row(8, 6, 9, 'W')] },
  biz: { body: '#1f2a44', px: [[6, 8, 'W'], [9, 8, 'W'], [7, 8, 'R'], [8, 8, 'R'], [7, 9, 'R'], [8, 9, 'R'], [7, 10, 'R'], [8, 10, 'R'], [7, 11, 'R']] },
  creative: { body: '#ff8a3d', px: [...row(0, 5, 10, 'V'), ...row(1, 4, 11, 'V'), [11, 0, 'V'], [12, 0, 'V'], [6, 9, 'N'], [9, 10, 'Y'], [5, 11, 'W']] },
};

const STAT_ITEM = {
  mind: [...row(9, 13, 15, 'N'), ...row(10, 13, 15, 'W'), ...row(11, 13, 15, 'N'), [12, 10, 'S']],
  hands: [[13, 8, 'T'], [15, 8, 'T'], [13, 9, 'T'], [14, 9, 'T'], [15, 9, 'T'], [14, 10, 'T'], [14, 11, 'T'], [14, 12, 'T'], [12, 11, 'S']],
  people: [...row(0, 12, 15, 'W'), ...row(1, 12, 15, 'W'), [13, 1, 'E'], [14, 1, 'E'], [12, 2, 'W']],
};

/** SVG-строка персонажа. form = { stage, line, stat } */
export function sprite(form, cls = '') {
  const grid = BASE.map((r) => r.split(''));
  const colors = { ...PAL };
  const extra = [];
  if (form.stage >= 1 && form.line) {
    const layer = LINE_LAYER[form.line];
    colors.B = layer.body;
    extra.push(...layer.px);
  }
  if (form.stage >= 2 && form.stat) extra.push(...STAT_ITEM[form.stat]);
  const rects = [];
  grid.forEach((r, y) => r.forEach((c, x) => { if (c !== '.') rects.push(`<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${colors[c]}"/>`); }));
  for (const [x, y, c] of extra) rects.push(`<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${colors[c] || c}"/>`);
  const glow = form.stage >= 2 && form.line ? LINES[form.line].color : form.stage === 1 && form.line ? LINES[form.line].color : '#ffffff';
  return `<svg class="sprite ${cls} st${form.stage}" style="--glow:${glow}" viewBox="0 -1 16 17" shape-rendering="crispEdges" aria-hidden="true">${rects.join('')}</svg>`;
}

/** Пиксельный поезд для анимаций отправления. */
export const TRAIN = `<svg class="train-svg" viewBox="0 0 48 16" shape-rendering="crispEdges" aria-hidden="true">
  <rect x="2" y="3" width="44" height="9" fill="#c8f03c"/><rect x="40" y="2" width="6" height="10" fill="#c8f03c"/>
  <rect x="44" y="4" width="2" height="4" fill="#fffbd0"/>
  ${[5, 13, 21, 29].map((x) => `<rect x="${x}" y="5" width="5" height="3" fill="#0b0d1a"/>`).join('')}
  <rect x="2" y="9" width="44" height="1" fill="#6e4cff"/>
  ${[6, 14, 30, 38].map((x) => `<rect x="${x}" y="12" width="3" height="3" fill="#121320"/>`).join('')}
  <rect x="0" y="15" width="48" height="1" fill="#3a3f5c"/>
</svg>`;
