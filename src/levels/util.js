/* ---------- конструктор уровней (комнаты + проходы) ----------
   Стены: # ржавая плита | % песчаник | T бирюзовая панель | A полосы | N скала | C бетон
          R магма-базальт | I кристалл | H тёмная сталь | E старый кирпич | O реактор | G золото-хранилище
   S рычаг | X выход | V СЕКРЕТНЫЙ ВЫХОД | D дверь | Y/B/K жёлтая/бирюзовая/красная дверь | L дверь на рычаге
   Z секретная дверь (толкай E) | W трещина в стене (подрывай: бочка / ракета / граната / молот)
   p старт | r бегун | g стрелок | f дрон | j тяжёлый | q снайпер | u диспетчер | M босс
   h аптека | a броня | i s c o F — патроны (пульс / картечь / ячейки / ракеты / топливо) | 2 3 4 w оружие | y t x карты
   m СУПЕР-СФЕРА | d КВАД-УРОН | e НЕУЯЗВИМОСТЬ | z ТУРБО | b РЮКЗАК | k КАРТА УРОВНЯ | n бочка | l пилон
   Полы: 0 песок | 1 решётка | 2 бетон | 3 ржавчина | 4 техно | 5 разметка | 6 плита | 7 конвейер | 8 терминал
         9 КИСЛОТА | 10 ЛАВА | 11 ТЕЛЕПОРТ | 12 чёрная плитка | 13 кристалл | 14 золото | 15 решётка реактора | 16 брусчатка */
export const Ctx = { P: { keys: {} }, bossDead: () => false };
export const WARN = [];

export function mkL(w, h, base, name) {
  const m = [];
  for (let y = 0; y < h; y++) m.push(new Array(w).fill(base));
  return {
    w, h, base, m, nm: name || '?',
    fl: new Uint8Array(w * h), cl: new Uint8Array(w * h).fill(255), lt: new Float32Array(w * h).fill(.6),
    sec: {}, switches: [], triggers: [], bossDoors: [], tele: [], extra: [],
  };
}
export function room(L, x1, y1, x2, y2, wall, fl, cl, lt) {
  for (let y = y1 - 1; y <= y2 + 1; y++) for (let x = x1 - 1; x <= x2 + 1; x++) {
    if (x < 0 || y < 0 || x >= L.w || y >= L.h) continue;
    const inside = x >= x1 && x <= x2 && y >= y1 && y <= y2, i = y * L.w + x;
    if (inside) { L.m[y][x] = '.'; L.fl[i] = fl; L.cl[i] = cl; L.lt[i] = lt; }
    else if (L.m[y][x] === L.base) L.m[y][x] = wall;
  }
}
export function put(L, x, y, ch) { L.m[y][x] = ch; }
export function ents(L, ch, list) {
  for (const p of list) {
    if (L.m[p[1]] === undefined || L.m[p[1]][p[0]] !== '.') WARN.push(`${L.nm}: '${ch}' на (${p[0]},${p[1]}) — клетка '${L.m[p[1]] && L.m[p[1]][p[0]]}'`);
    L.m[p[1]][p[0]] = ch;
  }
}
export function fillW(L, x1, y1, x2, y2, ch) { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) L.m[y][x] = ch; }
/* сменить тип пола (и, по желанию, освещение) в прямоугольнике — только на проходимых клетках */
export function flr(L, x1, y1, x2, y2, fl, lt) {
  for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) {
    if (L.m[y][x] !== '.') continue;
    L.fl[y * L.w + x] = fl; if (lt !== undefined) L.lt[y * L.w + x] = lt;
  }
}
export function lit(L, x1, y1, x2, y2, lt) { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) L.lt[y * L.w + x] = lt; }
export function ceil(L, x1, y1, x2, y2, cl) { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) L.cl[y * L.w + x] = cl; }
/* секретная дверь: выглядит как стена base */
export function sdoor(L, x, y, base) { L.m[y][x] = 'Z'; L.sec[x + ',' + y] = base; }
/* трещина: выглядит как потрескавшаяся стена base; рушится от взрыва/молота */
export function crack(L, x, y, base) { L.m[y][x] = 'W'; L.sec[x + ',' + y] = base; }
/* телепорт-площадка (x,y) → цель (tx,ty) */
export function pad(L, x, y, tx, ty, a) {
  if (L.m[y][x] !== '.') WARN.push(`${L.nm}: pad на (${x},${y}) — клетка '${L.m[y][x]}'`);
  L.fl[y * L.w + x] = 11; L.lt[y * L.w + x] = 1; L.tele.push({ x, y, tx, ty, a });
}
export function padArea(L, x1, y1, x2, y2, tx, ty, a) { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) pad(L, x, y, tx, ty, a); }
export function extra(L, list) { for (const e of list) L.extra.push(e); }
export function lo(w, ammo) { const a = new Array(15).fill(0); for (const k of w) a[k] = 1; return { w: a, ammo: ammo || [0, 0, 0, 0, 0] }; }
export const K = { // оружие по слотам
  pist: 0, shot: 1, rif: 2, rock: 3, knife: 4, ham: 5, rev: 6, dbl: 7, mini: 8, gren: 9, plas: 10, rail: 11, flame: 12, tesla: 13, saw: 14,
};
