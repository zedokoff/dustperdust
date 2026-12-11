// Проверка уровней: печать карты + достижимость. Запуск: node tools/check.mjs [номер уровня] [--map]
import { LEVELS } from '../src/levels/index.js';
import { WARN, Ctx } from '../src/levels/util.js';

const args = process.argv.slice(2);
const showMap = args.includes('--map');
const only = args.filter(a => /^\d+$/.test(a)).map(Number);
const WALLS = '#%TANCRIHEOG';
const SOLID = new Set([...WALLS, 'S', 'X', 'V', 'l']);
const ENEMY = new Set('rgfjMqu'), ITEM = new Set('haisco234wytxmdezbkF');

LEVELS.forEach((info, idx) => {
  if (only.length && !only.includes(idx)) return;
  WARN.length = 0;
  const L = info.build();
  const { w, h } = L;
  let starts = 0, exits = 0, sx = 0, sy = 0;
  const cnt = { enemies: 0, items: 0, secrets: 0, doors: 0, tele: L.tele.length };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = L.m[y][x];
    if (c === 'p') { starts++; sx = x; sy = y; }
    if (c === 'X') exits++;
    if (ENEMY.has(c)) cnt.enemies++;
    if (ITEM.has(c)) cnt.items++;
    if (c === 'Z' || c === 'W' || c === 'V') cnt.secrets++;
  }
  // достижимость (двери, трещины, секретные двери — проходимы; телепорты — рёбра)
  const seen = new Uint8Array(w * h), q = [[sx, sy]];
  seen[sy * w + sx] = 1;
  const tel = new Map(L.tele.map(t => [t.y * w + t.x, t]));
  while (q.length) {
    const [x, y] = q.pop();
    const t = tel.get(y * w + x);
    if (t && !seen[t.ty * w + t.tx]) { seen[t.ty * w + t.tx] = 1; q.push([t.tx, t.ty]); }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen[ny * w + nx]) continue;
      const c = L.m[ny][nx];
      if (SOLID.has(c)) continue;
      seen[ny * w + nx] = 1; q.push([nx, ny]);
    }
  }
  const lost = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = L.m[y][x];
    if (c === '.' && !seen[y * w + x] && !L.fl[y * w + x] === false && false) lost.push(c);
    if ((ENEMY.has(c) || ITEM.has(c) || c === 'p') && !seen[y * w + x]) lost.push(`${c}(${x},${y})`);
    if (c === '.' && !seen[y * w + x]) lost.push(`.(${x},${y})`);
    if (c === 'X' || c === 'V' || c === 'S') {
      let ok = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < h && seen[ny * w + nx]) ok = true; }
      if (!ok) lost.push(`${c}(${x},${y})`);
    }
  }
  // лишние/пропущенные «пустые» клетки: проверяем замкнутость (пол на краю карты)
  const edge = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (L.m[y][x] === '.' && (x === 0 || y === 0 || x === w - 1 || y === h - 1)) edge.push([x, y]);
  console.log(`\n=== #${idx} ${L.name} ${w}x${h} | старт:${starts} выход:${exits} | врагов ${cnt.enemies}, предметов ${cnt.items}, секр.дверей ${cnt.secrets}, телепортов ${cnt.tele}`);
  if (starts !== 1) console.log('  !! стартов', starts);
  if (!exits && !info.final && !L.m.some(r => r.includes('X'))) console.log('  !! нет выхода');
  if (edge.length) console.log('  !! пол на краю карты', edge.slice(0, 5));
  if (WARN.length) console.log('  !! предупреждения:\n   ', WARN.slice(0, 20).join('\n    '));
  if (lost.length) console.log('  !! недостижимо:', lost.slice(0, 25).join(' '), lost.length > 25 ? `…(${lost.length})` : '');
  if (showMap || only.length) {
    const lines = [];
    for (let y = 0; y < h; y++) {
      let s = String(y).padStart(2) + ' ';
      for (let x = 0; x < w; x++) {
        const c = L.m[y][x], f = L.fl[y * w + x];
        if (WALLS.includes(c)) s += '#';
        else if (c === '.') s += f === 9 ? '~' : f === 10 ? '^' : f === 11 ? '@' : '.';
        else s += c;
      }
      lines.push(s);
    }
    console.log('   ' + Array.from({ length: w }, (_, i) => i % 10).join(''));
    console.log(lines.join('\n'));
  }
});
