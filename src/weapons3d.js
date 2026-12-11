/* =====================================================================
   Модели оружия от первого лица — настоящая перспектива.
   Каждая деталь собирается из 3D-примитивов (бруски, цилиндры), камера стоит в глазу игрока и смотрит вперёд (ось +Z),
   поэтому стволы уходят к точке прицеливания (центр экрана), ближние части крупнее, видны верхние и боковые грани.
   Единицы — сантиметры: x вправо, y вверх, z вперёд. Спрайты кадра 112×96 (как раньше), поэтому анимации не меняются.
   ===================================================================== */
const TAU = Math.PI * 2;
const F = 88, VX = 56, VY = -6, NEAR = 5;            // фокус, точка схода в кадре, ближняя плоскость
const DY = -6;                                         // оружие опущено относительно глаза (вид чуть сверху)
export const proj = (x, y, z) => [VX + F * x / z, VY - F * (y + DY) / z];
const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const LD = (() => { const v = [-.4, .8, -.45], l = Math.hypot(v[0], v[1], v[2]); return v.map(a => a / l); })();
const rot = (p, o) => {
  let x = p[0], y = p[1], z = p[2], c, s, t;
  if (o.rz) { c = Math.cos(o.rz); s = Math.sin(o.rz); t = x * c - y * s; y = x * s + y * c; x = t; }
  if (o.rx) { c = Math.cos(o.rx); s = Math.sin(o.rx); t = y * c - z * s; z = y * s + z * c; y = t; }
  if (o.ry) { c = Math.cos(o.ry); s = Math.sin(o.ry); t = x * c + z * s; z = -x * s + z * c; x = t; }
  return [x, y, z];
};
const tr = (p, o) => { const q = rot(p, o), t = o.t || [0, 0, 0]; return [q[0] + t[0], q[1] + t[1], q[2] + t[2]]; };
const orient = (pts, c) => {
  const a = pts[0], b = pts[1], d = pts[2];
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map(q => q / l);
  let mx = 0, my = 0, mz = 0; for (const p of pts) { mx += p[0]; my += p[1]; mz += p[2]; }
  mx /= pts.length; my /= pts.length; mz /= pts.length;
  if (n[0] * (mx - c[0]) + n[1] * (my - c[1]) + n[2] * (mz - c[2]) < 0) n = n.map(q => -q);
  return n;
};
function clipNear(p) {
  const out = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], ia = a[2] >= NEAR, ib = b[2] >= NEAR;
    if (ia) out.push(a);
    if (ia !== ib) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); }
  }
  return out;
}
const OLC = [10, 13, 18];

class Scene {
  constructor(tint) { this.fs = []; this.m = null; this.tint = tint; }
  at(o, fn) { const prev = this.m; this.m = { o, p: prev }; fn(); this.m = prev; }
  W(p) { let m = this.m; while (m) { p = tr(p, m.o); m = m.p; } return p; }
  WN(n) { let m = this.m; while (m) { n = rot(n, m.o); m = m.p; } return n; }
  face(pts, n, col, o) {
    const w = pts.map(p => this.W(p)), nn = this.WN(n);
    let cx = 0, cy = 0, cz = 0;
    for (const p of w) { cx += p[0]; cy += p[1]; cz += p[2]; }
    cx /= w.length; cy /= w.length; cz /= w.length;
    if (nn[0] * cx + nn[1] * cy + nn[2] * cz >= 0) return;
    this.fs.push({ w, n: nn, col, o, key: Math.hypot(cx, cy, cz) - (o.p || 0) * 60 });
  }
  box(x, y, z, w, h, l, col, o) {
    o = o || {};
    const w1 = o.w1 === undefined ? w : o.w1, h1 = o.h1 === undefined ? h : o.h1;
    const a = w / 2, b = h / 2, c = l / 2, A = w1 / 2, B = h1 / 2;
    const v = [[-a, -b, -c], [a, -b, -c], [a, b, -c], [-a, b, -c], [-A, -B, c], [A, -B, c], [A, B, c], [-A, B, c]].map(p => [p[0] + x, p[1] + y, p[2] + z]);
    const FS = [[3, 7, 6, 2, o.top], [0, 1, 5, 4, o.bot], [1, 2, 6, 5, o.rt], [0, 4, 7, 3, o.lf], [0, 3, 2, 1, o.bk], [4, 5, 6, 7, o.fr]];
    for (const f of FS) { const pts = [v[f[0]], v[f[1]], v[f[2]], v[f[3]]]; this.face(pts, orient(pts, [x, y, z]), f[4] || col, o); }
  }
  cyl(x, y, z0, z1, r0, r1, col, o) {
    o = Object.assign({ ln: false }, o || {});
    const n = o.n || 10, sx = o.sx || 1, sy = o.sy || 1, ph = o.ph || 0;
    const ring = (z, r) => { const a = []; for (let i = 0; i < n; i++) { const t = ph + i / n * TAU; a.push([x + Math.cos(t) * r * sx, y + Math.sin(t) * r * sy, z]); } return a; };
    const R0 = ring(z0, r0), R1 = ring(z1, r1), cz = (z0 + z1) / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, pts = [R0[i], R0[j], R1[j], R1[i]];
      const alt = o.alt && ((i + (o.alt[2] || 0)) % o.alt[0]) < o.alt[1];
      this.face(pts, orient(pts, [x, y, cz]), alt ? o.altc : col, o);
    }
    if (o.c0) this.face(R0, [0, 0, -1], o.c0, o);
    if (o.c1) this.face(R1, [0, 0, 1], o.c1, o);
  }
  disc(x, y, z, r, col, o) {
    o = Object.assign({ ln: false }, o || {});
    const n = o.n || 14, a = [];
    for (let i = 0; i < n; i++) { const t = i / n * TAU; a.push([x + Math.cos(t) * r * (o.sx || 1), y + Math.sin(t) * r, z]); }
    this.face(a, [0, 0, -1], col, o);
  }
  flush(g) {
    this.fs.sort((a, b) => b.key - a.key);
    for (const f of this.fs) {
      const pts = clipNear(f.w); if (pts.length < 3) continue;
      const lam = Math.max(0, f.n[0] * LD[0] + f.n[1] * LD[1] + f.n[2] * LD[2]);
      let rgb = hx(this.tint || f.col);
      const em = f.o.em && !this.tint;
      const k = em ? 1 : .32 + .86 * lam;
      rgb = rgb.map(v => v * k);
      if (f.o.m && lam > .72 && !em) { const sp = (lam - .72) / .28 * 78; rgb = rgb.map(v => v + sp); }
      const cl = 'rgb(' + rgb.map(v => Math.max(0, Math.min(255, v | 0))).join(',') + ')';
      g.beginPath();
      for (let i = 0; i < pts.length; i++) { const q = proj(pts[i][0], pts[i][1], pts[i][2]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }
      g.closePath(); g.fillStyle = cl; g.fill();
      if (f.o.ln === false || em) { g.strokeStyle = cl; g.lineWidth = .7; } else { g.strokeStyle = 'rgb(' + rgb.map(v => (v * .5) | 0).join(',') + ')'; g.lineWidth = .8; }
      g.stroke();
    }
  }
}
function outline(g, w, h) {
  const id = g.getImageData(0, 0, w, h), d = id.data, m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = d[i * 4 + 3] > 100 ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (m[i]) { d[i * 4 + 3] = 255; continue; }
    if ((x > 0 && m[i - 1]) || (x < w - 1 && m[i + 1]) || (y > 0 && m[i - w]) || (y < h - 1 && m[i + w])) { d[i * 4] = OLC[0]; d[i * 4 + 1] = OLC[1]; d[i * 4 + 2] = OLC[2]; d[i * 4 + 3] = 255; } else d[i * 4 + 3] = 0;
  }
  g.putImageData(id, 0, 0);
}

export default function makeArt(mkSpr) {
  const sp = (w, h, fn, tint) => mkSpr(w, h, g => { const s = new Scene(tint); fn(s); s.flush(g); if (!tint) outline(g, w, h); });
  const K = { st: '#8b95a5', sd: '#3b434f', bk: '#20252c', sand: '#c9a468', sandL: '#e6cc92', yel: '#ffd23a', teal: '#32f0e0', tealD: '#0e5a5e',
    wood: '#a8602a', woodL: '#d08040', olive: '#5d6b3a', oliveL: '#8a9a56', red: '#d8452a', cu: '#c8702e', pur: '#7a2ad0', purL: '#e0b0ff',
    gl: '#a84a1c', glL: '#e07a38', slv: '#2d3d48', brass: '#d8a830' };

  /* ---- конечности ---- */
  function limb(s, a, b, w0, h0, w1, h1, col, stripe) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]);
    const ps = Math.atan2(d[0], d[2]), th = Math.atan2(d[1], Math.hypot(d[0], d[2]));
    s.at({ rx: -th, ry: ps, t: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] }, () => {
      s.box(0, 0, 0, w0, h0, L, col, { w1, h1, top: '#3f5864' });
      if (stripe) s.box(0, 0, L / 2 - 2.2, w1 + .5, h1 + .5, 1, K.teal, { em: 1 });
    });
  }
  // правая рука (m=1) или левая (m=-1), кулак сверху на рукояти; предплечье уходит вниз к краю кадра
  // HS — масштаб рук: кисти и рукава уменьшены, чтобы в кадре доминировало оружие, а не перчатки
  const HS = .78;
  function fist(s, x, y, z, m, k) {
    k = (k || 1) * .86 * HS; m = m || 1;
    limb(s, [x + m * 16, y - 18, z - 26], [x + m * 2.2, y - 1.5, z - 5], 7.6 * HS, 6.2 * HS, 4.8 * HS, 4.2 * HS, K.slv, true);
    s.box(x, y, z, 6.8 * k, 4.4 * k, 8 * k, K.gl, { top: K.glL });
    s.box(x - m * 3.7 * k, y - .5 * HS, z + 1.6 * HS, 2.3 * HS, 3 * HS, 6.5 * HS, K.gl, { top: K.glL });
    for (let i = 0; i < 4; i++) s.box(x + m * 3.7 * k, y - (.7 + i * 1.25) * HS * (k / (.86 * HS)), z + 1.2 * HS, 1.9 * HS, 1.4 * HS, (6.2 - i * .5) * HS, K.gl, { top: K.glL });
    s.box(x, y + 2.3 * k, z + 2.5 * HS, 5.4 * k, .5, 1, K.glL, { ln: false });
  }
  const RH = (s, x, y, z, k) => fist(s, x, y, z, 1, k);
  // левая рука снизу: ладонь под предметом, большой палец слева, пальцы загнуты справа
  function LH(s, x, y, z) {
    const h = HS;
    limb(s, [x - 16, y - 19, z - 24], [x - 2.4 * h, y - 3.6 * h, z - 3 * h], 7.6 * h, 6.2 * h, 4.8 * h, 4.2 * h, K.slv, true);
    s.box(x, y - 2.6 * h, z, 6.8 * h, 3.2 * h, 8.4 * h, K.gl, { top: K.glL });
    s.box(x - 3.7 * h, y - .2 * h, z + 1.5 * h, 2.2 * h, 3.6 * h, 6.4 * h, K.gl, { top: K.glL });
    for (let i = 0; i < 4; i++) s.box(x + 3.7 * h, y - .3 * h, z + (-3 + i * 2.2) * h, 1.9 * h, 3.4 * h, 1.9 * h, K.gl, { top: K.glL });
  }
  const grip = (s, x, y, z, rake, w, h, l, col) => s.at({ rx: rake || .25, t: [x, y, z] }, () => s.box(0, 0, 0, w || 5, h || 13, l || 7, col || K.bk, { top: '#2e343e' }));

  /* ================= ПИСТОЛЕТ «КОЛИБРИ» ================= */
  const px = 9;
  const pstHand = s => { grip(s, px, -26, 33, .25, 5.2, 14, 8); RH(s, px + .2, -22.6, 33.2); };
  const pstFrame = s => {
    s.box(px, -17.6, 45, 5.4, 4, 26, K.sand, { top: K.sandL });
    s.box(px - 2.8, -17.6, 47, .3, 1, 16, K.teal, { em: 1 });
    s.box(px, -21.6, 43, .9, 3.4, 8, K.bk);
  };
  const pstCell = lv => s => {
    s.box(px, -14, 29.5, 4.8, 6.2, 5, '#22303a', { top: '#3a5260' });
    s.box(px, -14, 26.95, 4.2, 5.4, .2, '#06141a', { em: 1 });
    for (let i = 0; i < 4; i++) s.box(px, -16.2 + i * 1.5, 26.8, 3.4, 1.0, .2, i < lv ? K.teal : '#0a3a40', { em: 1 });
  };
  const pstSlide = s => {
    s.box(px, -13.5, 46, 5.4, 4.6, 28, K.st, { top: '#b4bfcf', m: 1 });
    for (let i = 0; i < 4; i++) s.box(px - 2.75, -13.5, 33.5 + i * 1.6, .3, 3.4, .7, K.bk);
    s.box(px, -11.1, 46, 1.4, .45, 22, K.yel, { em: 1 });
    s.box(px - 1.8, -10.8, 33.5, 1, 1.2, 1.2, K.bk); s.box(px + 1.8, -10.8, 33.5, 1, 1.2, 1.2, K.bk);
    s.box(px, -11, 59, 1.1, 1.4, 1, K.teal, { em: 1 });
    s.cyl(px, -13.5, 59.5, 62.5, 1.3, 1.3, K.bk, { c0: '#05070a' });
  };
  const sideHandCell = (s, lv) => { fist(s, px - 1.5, -13.5, 29.5, -1, .95); if (lv) pstCell(lv)(s); };   // подаёт патрон левая рука — правая держит рукоять

  /* ================= ЭНЕРГО-ВИНТОВКА «ЗАРЯ» ================= */
  const rx0 = 8;
  const rifHand = s => {
    s.box(rx0, -17, 27, 4.6, 7, 9, K.sd, { w1: 5.4, h1: 6.4, top: '#566070' });
    grip(s, rx0, -24, 34, .25, 4.6, 11, 6); RH(s, rx0 + .2, -19.8, 34.2);
  };
  const rifBarrelParts = s => {
    s.cyl(rx0, -12.5, 58, 106, 2.2, 1.7, '#37424f', { m: 1 });
    s.cyl(rx0, -12.5, 102, 106, 3, 3, K.sd, { c0: K.sd, m: 1 });
    for (const sg of [-1, 1]) {
      s.box(rx0 + sg * 3.6, -12.8, 80, 2.4, 5, 36, K.sd, { m: 1, top: '#566070' });
      for (let i = 0; i < 7; i++) s.box(rx0 + sg * 4.85, -12.8, 66 + i * 4.8, .3, 1.6, 2.2, K.teal, { em: 1 });
    }
  };
  const rifBody = s => {
    s.box(rx0, -14, 45, 6.6, 7.4, 26, K.sand, { top: K.sandL });
    s.box(rx0, -10.2, 45, 3, .5, 20, K.yel, { em: 1 });
    s.box(rx0 - 3.4, -14, 46, .3, 3.2, 12, '#0b1418', { em: 1 });
    s.box(rx0, -9.8, 33, 3.4, 1.6, 1.2, K.bk);
  };
  const rifCell = lv => s => {
    s.box(rx0, -9.1, 50, 4.6, 2.2, 11, '#10242c', { top: '#24505c' });
    for (let i = 0; i < 3; i++) s.box(rx0, -7.9, 46 + i * 4, 3.4, .3, 2.6, i < lv ? K.teal : '#0a3a40', { em: 1 });
  };
  const rifBolt = s => s.box(rx0 + 4, -13, 38, 1.8, 2.4, 4.4, K.st, { m: 1, top: '#c4ceda' });

  /* ================= ДРОБОВИК «ШРАПНЕЛЬ» ================= */
  const sx0 = 8;
  const shHand = s => {
    s.box(sx0, -18, 27, 5, 7.5, 9, K.wood, { w1: 5.6, h1: 6.4, top: K.woodL });
    s.box(sx0, -21.6, 32, 4.4, 8, 6, K.wood, { top: K.woodL });
    RH(s, sx0 + .2, -19.6, 32.4);
  };
  const shBar = s => {
    s.cyl(sx0, -12.5, 52, 98, 1.9, 1.9, '#2e3640', { m: 1 });
    s.cyl(sx0, -16.6, 52, 92, 1.4, 1.4, '#3a4452', { m: 1 });
    s.box(sx0, -10.3, 75, 1, .5, 46, '#aab8ca', { m: 1 });
    s.box(sx0, -14.6, 80, 3.6, 7, 1.6, K.sd, { m: 1 });
    s.box(sx0, -10.2, 97.2, .8, 1, .8, '#ffd870', { em: 1 });
  };
  const shRecv = s => {
    s.box(sx0, -14, 43, 6, 6.8, 16, K.sd, { m: 1, top: '#5a6678' });
    s.box(sx0 + 3.05, -13, 44, .2, 2.4, 6, K.bk);
    s.box(sx0, -10.5, 36, 1.4, .6, 1.4, K.red, { em: 1 });
    s.box(sx0 - 3.05, -14, 46, .2, 3, 7, '#8d9cb0');
  };
  const shPump = s => {
    s.box(sx0, -15.5, 64, 5, 4.6, 16, K.wood, { top: K.woodL });
    for (let i = 0; i < 5; i++) s.box(sx0 - 2.55, -15.5, 58 + i * 3, .3, 3.6, .8, '#24110a');
    LH(s, sx0, -17.6, 64);
  };

  /* ================= РАКЕТНИЦА «ГРОМ» ================= */
  const rkx = 6, rky = -11;
  const rkTube = s => {
    s.cyl(rkx, rky, 22, 84, 7, 6.3, K.olive, { n: 16, m: 1 });
    for (const z of [26, 60]) s.cyl(rkx, rky, z, z + 3.2, 7.5, 7.5, K.st, { n: 16, m: 1 });
    for (let i = 0; i < 4; i++) s.box(rkx, rky + 6.9, 36 + i * 6, 5.6, .35, 3.2, K.yel, { top: K.yel });
    s.box(rkx + 8.6, rky - 1, 50, 2.6, 6, 9, K.sd, { m: 1 });
    s.box(rkx + 8.6, rky + 1.6, 50, 2.7, 1.6, 6, K.teal, { em: 1, top: K.teal });
    s.cyl(rkx, rky, 82, 85, 7.4, 7.4, K.st, { n: 16, m: 1 });
  };
  const rkInner = s => {
    s.disc(rkx, rky, 21.9, 6.4, '#0a0c08', { em: 1, n: 18 });
    s.disc(rkx - .3, rky + .3, 21.8, 4.8, '#030403', { em: 1, n: 18 });
  };
  const rkTip = s => {
    s.cyl(rkx, rky, 26, 38, 3.6, 3.6, K.red, { n: 10, c0: '#3a1a10' });
    for (let a = 0; a < 4; a++) s.at({ rz: a * Math.PI / 2, t: [rkx, rky, 0] }, () => s.box(0, 4.3, 31, .6, 2.8, 8, '#9aa4b2', { m: 1 }));
    s.disc(rkx, rky, 25.9, 1.8, '#ffb02e', { em: 1, n: 8 });
  };
  const rkHands = s => {
    grip(s, rkx + 6, -23.6, 34, .2, 4.4, 9, 5.4); RH(s, rkx + 6.2, -19.6, 34.2);
    s.box(rkx, -21, 54, 3.4, 6, 4, K.bk, { top: '#2e343e' }); LH(s, rkx, -18.6, 54);
  };

  /* ================= ШОК-НОЖ «ЖАЛО» ================= */
  const knX = 10.5, knY = -20.5, knZ = 27;
  const knifeBlade = s => s.at({ rx: -.34, ry: -.15, t: [knX, knY, knZ] }, () => {
    s.box(0, 0, 13, 1.3, 5.2, 24, K.st, { w1: .5, h1: 2.4, m: 1, top: '#d8e2f0' });
    s.box(0, 2.1, 12, .5, .5, 20, K.teal, { em: 1, top: K.teal });
    s.box(-.7, 0, 12, .2, 1.3, 16, K.teal, { em: 1 });
  });
  const knifeArm = s => {
    RH(s, knX + .6, knY - 1.2, knZ - 3.8, .95);
    s.at({ rx: -.34, ry: -.15, t: [knX, knY, knZ] }, () => {
      s.box(0, 0, -4, 2.6, 3, 8, K.bk, { top: '#3a414c' });
      s.box(0, 0, .6, 1.8, 8, 1.4, K.yel, { top: '#fff2a0' });
    });
    knifeBlade(s);
  };

  /* ================= ГИДРО-МОЛОТ «ТИТАН» ================= */
  const hmHead = s => {
    s.box(9, -5.5, 61, 23, 9, 11, K.st, { m: 1, top: '#c4ceda' });
    s.box(9, -0.9, 61, 15, .4, 7, K.yel, { top: K.yel });
    s.box(9, -5.5, 55.3, 17, 6, .4, K.tealD, { em: 1 });
    s.box(9, -5.5, 55.2, 3, 4, .3, K.teal, { em: 1 });
    for (const sg of [-1, 1]) s.box(9 + sg * 12.6, -5.5, 61, 3, 7, 7, K.sd, { m: 1, top: '#566070' });
  };
  const hammerArm = s => {
    s.at({ rx: -.42, t: [9, -21, 27] }, () => {
      s.box(0, 0, 17, 3.2, 3.2, 36, K.sd, { m: 1, top: '#6a7484' });
      for (let i = 0; i < 4; i++) s.box(0, 0, 8 + i * 8, 3.6, 3.6, 1.4, K.yel);
    });
    hmHead(s);
    RH(s, 9.3, -21.4, 26.4, 1);
  };

  /* ================= РЕВОЛЬВЕР «ШЕРИФ» ================= */
  const rvx = 9;
  const rvHand = s => { grip(s, rvx, -26, 32.5, .35, 5, 13, 7, K.wood); RH(s, rvx + .2, -21.6, 33); };
  const rvFrame = s => {
    s.box(rvx, -16.5, 35, 5.6, 5.6, 12, K.st, { m: 1, top: '#b4bfcf' });
    s.box(rvx, -10.4, 50, 4.2, 1.6, 26, K.st, { m: 1, top: '#c4ceda' });
    s.cyl(rvx, -13.2, 60, 90, 1.8, 1.7, '#3a4452', { m: 1 });
    s.box(rvx, -11.2, 76, 1, .5, 28, '#c4ceda', { m: 1 });
    s.box(rvx, -15.4, 72, 2.4, 2, 22, K.sd, { m: 1 });
    s.box(rvx, -10.6, 89.3, .8, 1.4, .8, K.yel, { em: 1 });
    s.box(rvx, -22, 40, .8, .8, 9, K.sd);
  };
  const rvHam = s => s.at({ rx: -.3, t: [rvx, -12.4, 30] }, () => { s.box(0, 0, 0, 1.6, 3.4, 2.4, K.st, { m: 1, top: '#c4ceda' }); s.box(0, 1.5, -1.3, 1.6, .5, 1.4, K.bk); });
  const rvCyl = ph => s => {
    s.cyl(rvx, -15.8, 40, 58, 4.5, 4.5, '#7a8494', { n: 24, m: 1, alt: [4, 2, ph], altc: '#2c333c' });
    s.cyl(rvx, -15.8, 39.6, 40.6, 4.7, 4.7, K.sd, { n: 24, m: 1, c0: K.sd });
  };
  const rvLoader = s => { s.cyl(rvx, -17.5, 26, 33, 3.4, 3.4, '#5a6068', { n: 10, m: 1, c0: '#2a2f38' }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; s.disc(rvx + Math.cos(a) * 1.9, -17.5 + Math.sin(a) * 1.9, 25.9, .8, K.brass, { em: 1, n: 6 }); } };

  /* ================= ДВУСТВОЛКА «ДУПЛЕТ» ================= */
  const dbx = 8;
  const dbBar = s => {
    for (const sg of [-1, 1]) {
      s.cyl(dbx + sg * 2.3, -12.6, 52, 97, 2.15, 2.15, '#2e3640', { m: 1 });
      s.box(dbx + sg * 2.3, -10.2, 97, .7, .9, .7, '#ffd870', { em: 1 });
    }
    s.box(dbx, -10.2, 75, 2.6, .5, 44, '#aab8ca', { m: 1 });
    s.box(dbx, -16, 64, 6.8, 3.6, 16, K.wood, { top: K.woodL });
    s.box(dbx, -13, 82, 9, 6, 1.6, K.sd, { m: 1 });
  };
  // ствольный блок на шарнире (ось X у казённика): a — угол откидывания вниз
  const DB_STEPS = 9, DB_MAX = .7;
  const DB_ROLL = -1.5;   // стволы падают вниз и чуть влево — так откинутый блок не прячется за ресивером
  const dbBarA = a => s => {
    const pv = [dbx, -12.6, 52], b = a * DB_ROLL, r1 = rot(pv, { rx: a }), r2 = rot(pv, { rz: b });
    s.at({ rz: b, t: [pv[0] - r2[0], pv[1] - r2[1], pv[2] - r2[2]] }, () =>
      s.at({ rx: a, t: [pv[0] - r1[0], pv[1] - r1[1], pv[2] - r1[2]] }, () => dbBar(s)));
  };
  const dbRecv = s => {
    s.box(dbx, -14.5, 42, 8.8, 6.4, 16, K.sd, { m: 1, top: '#5a6678' });
    s.box(dbx, -11.2, 38, 1.2, .6, 6, K.brass, { em: 1 });
    for (let i = 0; i < 3; i++) s.box(dbx - 4.45, -14.5, 36 + i * 3, .2, 3, 1, '#8d9cb0');
  };
  const dbHL = s => LH(s, dbx, -18.4, 62);
  const dbHs = s => { fist(s, dbx - 1.5, -16, 32, -1, .95); for (const sg of [-1, 1]) s.cyl(dbx + sg * 1.6, -17.2, 30, 36, 1.5, 1.5, K.red, { n: 8, c0: K.brass }); };

  /* ================= МИНИГАН «УРАГАН» ================= */
  const mgx = 5, mgy = -14;
  const mgBody = s => {
    s.box(mgx, -15.5, 40, 11, 8.4, 18, K.sd, { m: 1, top: '#5a6678' });
    for (let i = 0; i < 5; i++) s.box(mgx - 2 + i * 1.2, -11.2, 44, .7, .3, 12, i & 1 ? K.bk : K.yel, { top: i & 1 ? K.bk : K.yel });
    s.box(mgx + 11.6, -12.6, 37, 9.4, 10, 14, K.olive, { top: K.oliveL });
    s.box(mgx + 11.6, -7.5, 37, 6, .3, 7, K.yel, { top: K.yel });
    s.box(mgx + 7, -12.4, 40, 3.2, 2, 6, K.bk, { top: '#2e343e' });
    s.cyl(mgx, mgy, 50, 54, 8.2, 8.2, K.sd, { n: 16, m: 1, c0: K.bk });
  };
  const mgHands = s => {
    grip(s, mgx + 3.4, -24, 33, .2, 3.8, 10, 4.6); RH(s, mgx + 3.6, -19.6, 33.4);
    s.box(mgx - 6, -21, 42, 3.2, 8, 3.8, K.bk, { top: '#2e343e' }); fist(s, mgx - 6, -16.2, 42, -1, .95);
  };

  /* ================= ГРАНАТОМЁТ «БАРАБАН» ================= */
  const glx = 8;
  const glFrame = s => {
    s.box(glx, -16, 38, 8, 6.4, 18, K.sd, { m: 1, top: '#566070' });
    s.cyl(glx, -13, 66, 90, 3.7, 3.3, K.st, { n: 14, m: 1 });
    s.cyl(glx, -13, 78, 81, 3.9, 3.9, K.yel, { n: 14 });
    s.cyl(glx, -13, 89, 92, 4, 4, K.sd, { n: 14, m: 1 });
    s.box(glx, -9, 40, 2.2, .8, 16, K.st, { m: 1 }); s.box(glx, -8.7, 88, .8, 1.6, .8, K.teal, { em: 1 });
  };
  const glCyl = ph => s => {
    s.cyl(glx, -13.6, 46, 64, 6.6, 6.6, '#8a929e', { n: 24, m: 1, alt: [4, 2, ph], altc: '#3a4048' });
    s.cyl(glx, -13.6, 45.6, 46.6, 6.9, 6.9, K.sd, { n: 24, m: 1, c0: K.sd });
    s.cyl(glx, -13.6, 63, 64.5, 6.9, 6.9, K.sd, { n: 24, m: 1 });
  };
  const glHands = s => {
    grip(s, glx, -24, 33, .25, 4.6, 11, 6); RH(s, glx + .2, -20, 33.4);
    s.box(glx, -19.5, 72, 3.6, 7, 4.2, K.bk, { top: '#2e343e' }); LH(s, glx, -16.4, 72);
  };

  /* ================= ПЛАЗМАГАН «НОВА» ================= */
  const plx = 8;
  const plProngs = s => {
    for (const sg of [-1, 1]) {
      s.box(plx + sg * 5.2, -12, 74, 2.8, 4.2, 34, K.pur, { m: 1, top: '#b070ff' });
      s.box(plx + sg * 5.2, -9.85, 74, 1.2, .3, 30, K.purL, { em: 1 });
      s.box(plx + sg * 5.2, -12, 91.3, 2.6, 3.6, .8, K.purL, { em: 1 });
    }
    s.box(plx, -12, 60, 13, 3, 3, K.sd, { m: 1 });
  };
  const plBody = s => {
    s.box(plx, -14.6, 42, 10, 7.6, 22, K.sd, { m: 1, top: '#566070' });
    s.box(plx, -10.7, 42, 6.4, .3, 11, '#08031a', { em: 1, top: '#08031a' });
    for (const sg of [-1, 1]) for (let i = 0; i < 4; i++) s.box(plx + sg * 5.6, -14.6, 34 + i * 4.4, 2.2, 5, 2.6, K.sd, { m: 1, top: '#6a7484' });
  };
  const plVent = s => { for (const sg of [-1, 1]) for (let i = 0; i < 4; i++) s.box(plx + sg * 6.75, -14.6, 34 + i * 4.4, .3, 3.2, 1.8, '#ff7a1a', { em: 1 }); };
  const plHands = s => {
    grip(s, plx, -24, 34, .25, 4.6, 11, 6); RH(s, plx + .2, -19.8, 34.2);
    s.box(plx, -19.5, 56, 3.4, 6, 4, K.bk, { top: '#2e343e' }); LH(s, plx, -16.6, 56);
  };

  /* ================= РЕЛЬСОТРОН «ЛОНГИНУС» ================= */
  const rlx = 8, RLZ = [52, 64, 76, 88];
  const rlRailsG = s => {
    s.box(rlx, -12.8, 72, 4.4, 3, 64, '#06101a', { em: 1, top: '#0c2a3a' });
    for (const sg of [-1, 1]) s.box(rlx + sg * 3.3, -12.3, 72, 2.4, 4.6, 64, K.st, { m: 1, top: '#c4ceda' });
    for (const z of RLZ) s.box(rlx, -12.3, z, 12.8, 6.8, 4.6, K.cu, { m: 1, top: '#f0a060', fr: '#7a3a14' });
    s.box(rlx, -12.4, 104.5, 8, 4.6, 1.4, K.st, { m: 1 });
  };
  const rlPlate = sg => s => s.box(rlx + sg * 9.6, -13, 46, 1.6, 7.4, 14, K.st, { m: 1, top: '#c4ceda' });
  const rlBody = s => {
    s.box(rlx, -14.2, 40, 14, 8, 18, K.sd, { m: 1, top: '#566070' });
    for (const sg of [-1, 1]) s.box(rlx + sg * 7.1, -13, 36, .3, 2, 2, K.teal, { em: 1 });
    s.box(rlx, -9.9, 38, 8, .4, 3, K.yel, { top: K.yel });
  };
  const rlHands = s => {
    grip(s, rlx, -23.6, 34, .25, 4.6, 11, 6); RH(s, rlx + .2, -19.4, 34.2);
    s.box(rlx, -19, 54, 3.4, 6, 4, K.bk, { top: '#2e343e' }); LH(s, rlx, -16, 54);
  };

  /* ================= ОГНЕМЁТ «ВУЛКАН» ================= */
  const fnx = 8;
  const fnNoz = s => {
    s.cyl(fnx, -12.6, 50, 88, 2.6, 2.2, '#5a5f68', { m: 1 });
    for (const z of [58, 68, 78]) s.cyl(fnx, -12.6, z, z + 3, 3.1, 3.1, K.yel, { n: 10 });
    s.cyl(fnx, -12.6, 86, 89, 3, 3, K.sd, { m: 1 });
    s.cyl(fnx + 4.2, -13.6, 52, 88, .5, .5, '#8a929c', { n: 6, m: 1 });
  };
  const fnBody = s => {
    s.box(fnx, -14.4, 44, 7, 7.2, 18, K.sd, { m: 1, top: '#566070' });
    s.box(fnx, -10.5, 40, 3, 1.2, 4, K.yel, { top: K.yel });
    s.cyl(fnx - 11.5, -12.4, 28, 62, 6, 6, '#c8451a', { n: 14, m: 1, c0: '#8a2a10' });
    for (const z of [34, 56]) s.cyl(fnx - 11.5, -12.4, z, z + 2, 6.3, 6.3, K.sd, { n: 14, m: 1 });
    s.disc(fnx - 11.5, -12.4, 27.9, 3.4, '#1a0a06', { em: 1, n: 12 });
    limb(s, [fnx - 8, -14, 54], [fnx - 2.6, -14.6, 47], 1.8, 1.8, 1.8, 1.8, '#3a4048');
  };
  const fnHands = s => {
    grip(s, fnx, -24, 34, .25, 4.6, 11, 6); RH(s, fnx + .2, -19.8, 34.2);
    s.box(fnx, -19.2, 60, 3.4, 6, 4, K.bk, { top: '#2e343e' }); LH(s, fnx, -16.2, 60);
  };

  /* ================= ТЕСЛА-ПУШКА «ГРОЗА» ================= */
  const tsx = 8;
  const tsRod = s => {
    s.cyl(tsx, -11.5, 50, 101, 1, .9, K.st, { n: 8, m: 1 });
    s.cyl(tsx, -11.5, 100, 104, 2.4, 2.4, '#e8ffff', { n: 10, em: 1, c0: '#ffffff' });
  };
  const tsCoils = s => {
    for (let i = 0; i < 3; i++) { const z = 60 + i * 12, r = 4.8 - i * .5; s.cyl(tsx, -11.5, z, z + 4, r, r, K.cu, { n: 14, m: 1, c0: '#6a3010' }); s.cyl(tsx, -11.5, z + 1.2, z + 2.6, r + .35, r + .35, K.teal, { n: 14, em: 1 }); }
  };
  const tsBody = s => {
    s.box(tsx, -14, 42, 9, 7.4, 20, K.sd, { m: 1, top: '#566070' });
    for (const sg of [-1, 1]) s.box(tsx + sg * 5, -12, 46, 1.6, 5, 4, K.tealD, { top: K.teal, em: 1 });
    s.box(tsx, -10.1, 48, 4, .4, 12, K.teal, { em: 1 });
  };
  const tsHands = s => {
    grip(s, tsx, -23.6, 34, .25, 4.6, 11, 6); RH(s, tsx + .2, -19.4, 34.2);
    s.box(tsx, -19, 54, 3.4, 6, 4, K.bk, { top: '#2e343e' }); LH(s, tsx, -16, 54);
  };

  /* ================= БЕНЗОПИЛА «ДРУЖБА» ================= */
  const swx = 8;
  const sawBar = s => {
    s.box(swx, -12.2, 83, 3.2, 7.6, 56, '#8f99a8', { m: 1, top: '#c4ceda' });
    s.box(swx, -12.2, 55.5, 4, 8.4, 4, K.sd, { m: 1, top: '#566070' });
    for (const sg of [-1, 1]) s.box(swx + sg * 1.65, -12.2, 83, .3, 5.4, 52, '#101318');
  };
  const sawBody = s => {
    s.box(swx - 8, -16, 40, 3.6, 7, 14, '#6a727e', { m: 1, top: '#9aa4b2' });
    s.box(swx, -16, 41, 13, 11.6, 26, '#e8681e', { top: '#ff9a48', lf: '#c8501a', rt: '#a8400f' });
    s.box(swx, -10, 41, 12.6, .4, 25, K.yel, { top: K.yel });
    s.cyl(swx - 3, -9.7, 36, 36.5, 2.2, 2.2, '#4a525e', { n: 8, c0: '#59606c' });
    s.cyl(swx + 3.5, -9.7, 46, 46.5, 2.6, 2.6, '#8f99a8', { n: 8, c0: '#c4ceda' });
    s.box(swx + 7.6, -14, 36, 3, 7, 7, '#3a3f48', { m: 1, top: '#6a727e' });
  };
  const sawLeft = s => {
    s.box(swx - 4.5, -7.8, 30, 2, 2, 20, K.bk, { top: '#3a414c' });
    s.box(swx - 4.5, -11.2, 21, 2, 7, 2, K.bk); s.box(swx - 4.5, -10.5, 40, 2, 5, 2, K.bk);
    fist(s, swx - 4.5, -5.2, 30, -1, .95);
  };
  const sawRear = s => s.box(swx + 2.4, -19.5, 28, 2.4, 9, 3, K.bk, { top: '#3a414c' });
  const sawGlove = s => RH(s, swx + 2.6, -14.5, 28.5, .95);

  // Кадр оружия — 112×96, но модель (рукава, предплечья, корпус) рисуется целиком: холст расширен влево, вправо и вниз.
  // Логический левый верхний угол кадра сохранён в spr.ox (отступ слева) — движок рисует слой со сдвигом -ox,
  // поэтому позиции слоёв в игре не меняются, а у краёв кадра нет обрезанных срезов.
  const PAD_L = 56, PAD_R = 64, PAD_B = 48;
  const W112 = (fn, w, tint) => {
    const W = (w || 112) + PAD_L + PAD_R, H = 96 + PAD_B;
    const spr = mkSpr(W, H, g => {
      g.translate(PAD_L, 0);
      const sc = new Scene(tint); fn(sc); sc.flush(g);
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (!tint) outline(g, W, H);
    });
    spr.ox = PAD_L;
    return spr;
  };
  const cell = (fn, n) => { const a = []; for (let i = 0; i <= n; i++) a.push(W112(fn(i))); return a; };

  const WP = {
    kn: { arm: W112(knifeArm), blade: W112(knifeBlade, 112, '#bffff8'), piv: [100, 88] },
    hm: { arm: W112(hammerArm), blade: W112(hmHead, 112, '#ffd070'), piv: [96, 88] },
    pst: { hand: W112(pstHand), frame: W112(pstFrame), cell: cell(pstCell, 4), slide: W112(pstSlide),
      hc: W112(s => sideHandCell(s, 4), 180), he: W112(s => sideHandCell(s, 0), 180) },
    sh: { hand: W112(shHand), bar: W112(shBar), recv: W112(shRecv), pump: W112(shPump) },
    rif: { hand: W112(rifHand), barrel: W112(rifBarrelParts), heat: W112(rifBarrelParts, 112, '#ff8a1a'), body: W112(rifBody), cell: cell(rifCell, 3), bolt: W112(rifBolt),
      hc: W112(s => { fist(s, rx0 - 1.5, -9.5, 44, -1, .95); rifCell(3)(s); }, 180), he: W112(s => fist(s, rx0 - 1.5, -9.5, 44, -1, .95), 180) },
    rk: { inner: W112(rkInner), tip: W112(rkTip), tube: W112(rkTube), hands: W112(rkHands) }
  };
  const WG = {
    rv: { hand: W112(rvHand), frame: W112(rvFrame), ham: W112(rvHam), cyl: [0, 1, 2, 3].map(p => W112(rvCyl(p))),
      hc: W112(s => { fist(s, rvx - 1.5, -17.5, 32, -1, .95); rvLoader(s); }, 180), he: W112(s => fist(s, rvx - 1.5, -17.5, 32, -1, .95), 180) },
    db: { hand: W112(shHand), bar: W112(dbBar), barA: Array.from({ length: DB_STEPS + 1 }, (_, i) => W112(dbBarA(i / DB_STEPS * DB_MAX))), recv: W112(dbRecv), hl: W112(dbHL), hs: W112(dbHs, 180) },
    mg: { body: W112(mgBody), hands: W112(mgHands) },
    gl: { frame: W112(glFrame), cyl: [0, 1, 2, 3].map(p => W112(glCyl(p))), hands: W112(glHands) },
    pl: { prongs: W112(plProngs), body: W112(plBody), vent: W112(plVent, 112, '#ff7a1a'), hands: W112(plHands) },
    rl: { rails: W112(rlRailsG), glow: W112(rlRailsG, 112, '#aaf8ff'), heat: W112(rlRailsG, 112, '#ff7a1a'), body: W112(rlBody), pl: W112(rlPlate(-1)), pr: W112(rlPlate(1)), hands: W112(rlHands) },
    fn: { noz: W112(fnNoz), body: W112(fnBody), hands: W112(fnHands) },
    ts: { rod: W112(tsRod), coils: W112(tsCoils), body: W112(tsBody), hands: W112(tsHands) }
  };
  const WS = { bar: W112(sawBar), body: W112(sawBody), left: W112(sawLeft), rear: W112(sawRear), glove: W112(sawGlove) };

  // дульные срезы (координаты кадра) — считаются из той же проекции, что и модели
  const MZ = {
    0: proj(px, -13.5, 62.5), 1: proj(sx0, -12.5, 99), 2: proj(rx0, -12.5, 107), 3: proj(rkx, rky, 85),
    6: proj(rvx, -13.2, 91), 7: proj(dbx, -12.6, 99), 8: proj(mgx, mgy, 93), 9: proj(glx, -13, 93), 10: proj(plx, -11, 92),
    11: proj(rlx, -12.4, 106), 12: proj(fnx, -12.6, 90), 13: proj(tsx, -11.5, 105), 14: proj(swx, -11, 111)
  };
  return { WP, WG, WS, MZ, proj, K };
}
