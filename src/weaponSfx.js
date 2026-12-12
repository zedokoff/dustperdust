/* =====================================================================
   Звуки оружия — процедурный синтез «по слоям», как собирают выстрелы в звуковом дизайне:
     • транзиент (щелчок затвора/капсюля, 5–10 мс)         • «треск» (пороховой хлопок, полосовой шум)
     • тело (розовый шум через ФНЧ с огибающей частоты)       • удар (синус с падением высоты + мягкое насыщение)
     • подземный гул (коричневый шум)                         • хвост — реверберация движка (RVT / RVT2)
   Металл — модальный синтез: набор негармоничных синусов с разным затуханием (как у настоящих гильз, затворов, лезвий).
   Вся механика (магазин, затвор, цевьё, барабан) собрана из тех же деталей, поэтому звучит цельно.
   ===================================================================== */
export function installWeaponSfx(SFX, X, T) {
  let pink = null, brown = null, soft = null, hard = null;
  const A = () => X.AC();
  function prep() {
    if (pink || !A()) return;
    const ac = A(), sr = ac.sampleRate, n = sr * 2;
    pink = ac.createBuffer(1, n, sr); brown = ac.createBuffer(1, n, sr);
    const p = pink.getChannelData(0), b = brown.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852;
      b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898;
      p[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926;
      last = (last + .02 * w) / 1.02; b[i] = last * 3.5;
    }
    const mk = k => { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } return c; };
    soft = mk(2.2); hard = mk(5);
  }
  const rnd = Math.random;
  const ok = () => { const a = A(); if (!a || X.muted()) return false; prep(); return true; };
  // шумовой импульс: b — тип шума (w/p/b), t — фильтр, f — [от, до] Гц, a — атака, d — затухание, v — громкость, at — задержка
  function N(o) {
    if (!ok()) return; const ac = A(), t0 = ac.currentTime + (o.at || 0), a = o.a || .0015, d = o.d;
    const s = ac.createBufferSource(), buf = o.b === 'p' ? pink : o.b === 'b' ? brown : X.nb();
    s.buffer = buf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = { hp: 'highpass', lp: 'lowpass', bp: 'bandpass' }[o.t || 'bp']; if (o.q) f.Q.value = o.q;
    const pm = X.pm(), f0 = o.f[0] * pm, f1 = (o.f[1] || o.f[0]) * pm;
    f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + a + d);
    const g = ac.createGain(), v = Math.max(.0003, o.v * X.vm());
    g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + a); g.gain.exponentialRampToValueAtTime(.0004, t0 + a + d);
    s.connect(f); f.connect(g); X.out(g);
    s.start(t0, rnd() * (buf.duration - .5)); s.stop(t0 + a + d + .04); X.end(t0 + a + d + .08);
  }
  // тон: w — форма, f — [от, до], sat — насыщение (1 мягкое, 2 жёсткое), fm — [отношение частоты, глубина в долях]
  function Tn(o) {
    if (!ok()) return; const ac = A(), t0 = ac.currentTime + (o.at || 0), a = o.a || .002, d = o.d, pm = X.pm();
    const os = ac.createOscillator(); os.type = o.w || 'sine';
    const f0 = o.f[0] * pm, f1 = Math.max(20, (o.f[1] || o.f[0]) * pm);
    os.frequency.setValueAtTime(f0, t0); os.frequency.exponentialRampToValueAtTime(f1, t0 + a + d);
    let src = os; const nodes = [os];
    if (o.fm) {
      const m = ac.createOscillator(), mg = ac.createGain(); m.frequency.setValueAtTime(f0 * o.fm[0], t0); m.frequency.exponentialRampToValueAtTime(f1 * o.fm[0], t0 + a + d);
      mg.gain.setValueAtTime(f0 * o.fm[1], t0); mg.gain.exponentialRampToValueAtTime(Math.max(1, f1 * o.fm[1] * .3), t0 + a + d); m.connect(mg); mg.connect(os.frequency); m.start(t0); m.stop(t0 + a + d + .05);
    }
    if (o.sat) { const sh = ac.createWaveShaper(); sh.curve = o.sat > 1 ? hard : soft; sh.oversample = '2x'; os.connect(sh); src = sh; }
    if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; src.connect(f); src = f; }
    const g = ac.createGain(), v = Math.max(.0003, o.v * X.vm());
    g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + a); g.gain.exponentialRampToValueAtTime(.0004, t0 + a + d);
    src.connect(g); X.out(g); os.start(t0); os.stop(t0 + a + d + .05); X.end(t0 + a + d + .08);
  }
  // металлический звон: модальные частоты с разным временем затухания; r — набор отношений (по умолчанию: пластина/гильза)
  const MET = [1, 2.76, 5.4, 8.93], MAMP = [1, .62, .36, .2], BELL = [1, 2.4, 4.1], BAR = [1, 2.57, 4.95, 7.8];
  function Ring(f, d, v, at, r, rr) {
    r = r || MET; const jit = 1 + (rr === undefined ? .03 : rr) * (rnd() * 2 - 1);
    for (let i = 0; i < r.length; i++) Tn({ w: 'sine', f: [f * r[i] * jit], a: .0008, d: d / (1 + i * .55), v: v * MAMP[i] * (r === BELL ? 1 : 1), at: at || 0 });
  }
  const tick = (f, v, at, d) => { Ring(f, d || .02, v, at, [1, 2.3]); };
  const G = .85;
  // «шлейф» выстрела: общий каркас — транзиент + треск + тело + удар + гул
  function shot(c) {
    const s = c.s || 1;
    N({ b: 'w', t: 'hp', f: [9000, 4200], d: c.td || .007, v: (c.tr || .5) * G * s });
    N({ b: 'w', t: 'bp', f: c.cr, q: c.cq || .8, d: c.cd, v: c.cv * G * s });
    N({ b: 'p', t: 'lp', f: c.bf, d: c.bd, v: c.bv * G * s });
    Tn({ w: 'sine', f: c.kf, d: c.kd, v: c.kv * G * s, sat: c.sat || 1, a: .003 });
    if (c.k2) Tn({ w: 'triangle', f: c.k2, d: c.kd * .5, v: c.kv * .3 * G * s, at: .001 });
    if (c.rv) N({ b: 'b', t: 'lp', f: [c.rf || 320, 90], d: c.rd, v: c.rv * G * s, a: .004 });
  }
  const rustle = (v, d, f) => { N({ b: 'p', t: 'bp', f: f || [2600, 900], q: .7, a: .02, d: d || .1, v }); N({ b: 'p', t: 'bp', f: [1200, 500], q: .6, a: .03, d: (d || .1) * 1.3, v: v * .6, at: .02 }); };

  const S = {
    // ================= выстрелы =================
    pistol() {   // компактный сухой хлопок среднего калибра, лёгкий лязг затвора
      shot({ cr: [3400, 1600], cd: .05, cv: .5, bf: [2400, 500], bd: .1, bv: .45, kf: [200, 70], kd: .14, kv: .5, k2: [420, 150], rv: .12, rd: .22 });
      Ring(1750, .05, .06, .075, BAR); N({ b: 'w', t: 'hp', f: [6000, 3000], d: .02, v: .05, at: .07 });
    },
    revolver() {   // тяжёлый хлопок, долгий низ
      shot({ cr: [2600, 1300], cd: .09, cv: .72, bf: [2000, 260], bd: .24, bv: .65, kf: [125, 38], kd: .4, kv: .95, sat: 2, k2: [280, 90], rv: .45, rd: .55, tr: .7 });
      Ring(880, .14, .05, .03, BAR);
    },
    shotgun() {   // широкий удар, веер картечи, длинный хвост
      shot({ cr: [4200, 1200], cd: .1, cv: .62, bf: [3400, 200], bd: .36, bv: .85, kf: [100, 28], kd: .5, kv: 1, sat: 2, k2: [200, 60], rv: .6, rd: .75, tr: .8 });
      Tn({ w: 'sawtooth', f: [150, 45], d: .2, v: .22 * G, lp: 900 });
      for (let i = 0; i < 6; i++) N({ b: 'w', t: 'hp', f: [7000, 3500], d: .012, v: .1 * rnd(), at: .018 + rnd() * .1 });
    },
    double() {   // два ствола подряд с долей миллисекунды — «шлёп» вдвое тяжелее
      for (const at of [0, .013]) {
        shot({ cr: [4000, 1100], cd: .11, cv: .6, bf: [3200, 170], bd: .4, bv: .8, kf: [92, 24], kd: .6, kv: 1, sat: 2, k2: [180, 55], rv: .7, rd: .9, tr: .8, s: at ? .75 : 1 });
        break;
      }
      N({ b: 'p', t: 'lp', f: [2200, 160], d: .3, v: .5, at: .012 }); Tn({ w: 'sine', f: [80, 26], d: .5, v: .7, at: .012, sat: 2 });
      for (let i = 0; i < 7; i++) N({ b: 'w', t: 'hp', f: [7000, 3500], d: .012, v: .1 * rnd(), at: .02 + rnd() * .12 });
    },
    rifle() {   // короткий звонкий треск — не превращается в гул при очереди
      const alt = X.shotN() & 1;
      shot({ cr: [4800, 2400], cd: .035, cv: .55, bf: [1900, 650], bd: .05, bv: .28, kf: [alt ? 230 : 200, 100], kd: .055, kv: .32, tr: .6 });
      tick(3300, .03, .035);
    },
    miniShot() {
      shot({ cr: [3200, 1500], cd: .03, cv: .3, bf: [1600, 500], bd: .04, bv: .2, kf: [150, 70], kd: .05, kv: .24, tr: .3 });
    },
    rocket() {   // хлопок пуска, затем нарастающий рёв реактивной струи
      N({ b: 'w', t: 'hp', f: [8000, 3000], d: .012, v: .4 * G });
      Tn({ w: 'sine', f: [115, 38], d: .32, v: .8 * G, sat: 2 }); N({ b: 'p', t: 'lp', f: [1100, 180], d: .12, v: .7 * G });
      N({ b: 'p', t: 'bp', f: [420, 2400], q: 1.1, a: .12, d: 1, v: .36 * G, at: .02 }); N({ b: 'b', t: 'lp', f: [420, 80], a: .06, d: 1.3, v: .5 * G });
      N({ b: 'w', t: 'hp', f: [5000, 2000], a: .15, d: .8, v: .06 * G, at: .1 });
    },
    gren() {   // «тунк»: глухой хлопок + резонанс трубы
      Tn({ w: 'sine', f: [240, 68], d: .22, v: .85 * G, sat: 2 }); Tn({ w: 'triangle', f: [480, 130], d: .12, v: .22 * G });
      N({ b: 'p', t: 'bp', f: [560, 300], q: 6, d: .22, v: .5 * G }); N({ b: 'w', t: 'hp', f: [6000, 2500], d: .01, v: .3 * G });
      N({ b: 'b', t: 'lp', f: [300, 80], d: .4, v: .4 * G }); Ring(420, .22, .1, .015, BELL);
    },
    plasma() {   // фм-«пью»: падающий свип + искрящийся верх и мягкий удар
      Tn({ w: 'sine', f: [1900, 260], d: .2, v: .32 * G, fm: [2.01, 1.1] });
      Tn({ w: 'sawtooth', f: [900, 140], d: .22, v: .13 * G, lp: 2400 });
      Tn({ w: 'sine', f: [4400, 2300], d: .1, v: .07 * G, at: .003 });
      Tn({ w: 'sine', f: [160, 55], d: .13, v: .45 * G, sat: 1 });
      N({ b: 'w', t: 'bp', f: [5200, 900], q: 2.5, d: .15, v: .17 * G });
    },
    railFire() {   // разряд конденсаторов: резкий треск, звон направляющих и тянущийся гул
      N({ b: 'w', t: 'hp', f: [12000, 4500], d: .015, v: .75 * G }); Tn({ w: 'sine', f: [58, 17], d: 1.05, v: 1 * G, sat: 2, a: .004 });
      N({ b: 'w', t: 'bp', f: [7500, 320], q: .9, d: .7, v: .45 * G }); Tn({ w: 'sine', f: [300, 2600], d: .1, v: .12 * G });
      Tn({ w: 'sawtooth', f: [2800, 95], d: .5, v: .22 * G, lp: 3200 }); N({ b: 'b', t: 'lp', f: [380, 60], d: 1.5, v: .5 * G, a: .01 });
      Ring(520, .9, .12, .02, BAR); Ring(1480, .6, .07, .025, BELL); Ring(2400, .35, .04, .03, BAR);
    },
    flameStart() {   // «вумф» поджига
      N({ b: 'w', t: 'hp', f: [6000, 2000], d: .012, v: .22 * G }); Tn({ w: 'sine', f: [78, 36], d: .36, v: .5 * G, sat: 1 });
      N({ b: 'p', t: 'lp', f: [260, 2400], a: .06, d: .4, v: .5 * G }); N({ b: 'b', t: 'lp', f: [260, 70], d: .5, v: .35 * G });
    },
    flameEnd() { N({ b: 'p', t: 'lp', f: [1900, 200], d: .3, v: .3 }); Tn({ w: 'sine', f: [95, 42], d: .22, v: .22 }); },
    teslaStart() {   // электрический «зззап»
      N({ b: 'w', t: 'hp', f: [9000, 3000], d: .13, v: .34 * G }); Tn({ w: 'sawtooth', f: [110, 1300], d: .14, v: .15 * G, lp: 4000 });
      Tn({ w: 'square', f: [3400, 1100], d: .045, v: .07 * G }); Tn({ w: 'sine', f: [60, 40], d: .2, v: .3 * G });
      for (let i = 0; i < 7; i++) N({ b: 'w', t: 'hp', f: [6000 + rnd() * 3000, 3000], d: .008, v: .22 * rnd(), at: .02 + rnd() * .16 });
    },
    teslaEnd() { N({ b: 'w', t: 'hp', f: [6000, 1000], d: .2, v: .16 }); Tn({ w: 'sawtooth', f: [600, 70], d: .22, v: .09, lp: 2000 }); },
    plasmaHit() { N({ b: 'p', t: 'bp', f: [4200, 320], q: 1.2, d: .2, v: .4 }); Tn({ w: 'sine', f: [320, 60], d: .2, v: .38, sat: 1 }); Tn({ w: 'sawtooth', f: [1500, 220], d: .12, v: .12, lp: 2600 }); },
    boom() { N({ b: 'p', t: 'lp', f: [2200, 70], d: 1, v: .75 }); Tn({ w: 'sine', f: [95, 22], d: .75, v: .6, sat: 2 }); N({ b: 'w', t: 'hp', f: [9000, 2500], d: .02, v: .5 }); N({ b: 'b', t: 'lp', f: [400, 50], d: 1.2, v: .5 }); },

    // ================= сухие щелчки =================
    empty() { Ring(2400, .035, .1, 0, BAR); N({ b: 'w', t: 'hp', f: [7000, 4000], d: .006, v: .18 }); tick(1500, .05, .045); },
    empty1() { Ring(1200, .07, .13, 0, BAR); Tn({ w: 'sine', f: [150, 80], d: .045, v: .22 }); N({ b: 'w', t: 'hp', f: [5000, 2500], d: .01, v: .18 }); },
    empty2() { Ring(3000, .03, .08, 0, BAR); N({ b: 'w', t: 'hp', f: [8000, 4000], d: .006, v: .16 }); tick(2100, .04, .05); },
    empty3() { Tn({ w: 'sine', f: [125, 70], d: .06, v: .28 }); Ring(820, .09, .09, 0, BAR); N({ b: 'p', t: 'bp', f: [1500, 600], d: .04, v: .12 }); },

    // ================= механика =================
    cellOut() { Ring(2100, .035, .1, 0, BAR); N({ b: 'p', t: 'bp', f: [1900, 800], q: .8, a: .01, d: .1, v: .13, at: .02 }); Tn({ w: 'sine', f: [135, 62], d: .08, v: .22, at: .15 }); N({ b: 'p', t: 'lp', f: [1600, 400], d: .05, v: .1, at: .15 }); },
    cellIn() { N({ b: 'p', t: 'bp', f: [800, 1900], q: .8, a: .03, d: .08, v: .13 }); Tn({ w: 'sine', f: [155, 72], d: .09, v: .42, at: .08, sat: 1 }); Ring(1700, .05, .1, .085, BAR); N({ b: 'w', t: 'hp', f: [6000, 3000], d: .01, v: .2, at: .08 }); },
    rackBack() { N({ b: 'p', t: 'bp', f: [2200, 1200], q: .7, a: .015, d: .1, v: .16 }); Ring(1500, .045, .07, .09, BAR); tick(2600, .04, .02); },
    rackFwd() { N({ b: 'w', t: 'hp', f: [7000, 2500], d: .012, v: .3 }); Tn({ w: 'sine', f: [175, 80], d: .07, v: .32 }); Ring(2000, .11, .12, .003, BAR); Ring(950, .08, .06, .004, BAR); },
    pumpBack() { N({ b: 'p', t: 'bp', f: [1500, 700], q: .7, a: .02, d: .14, v: .2 }); Ring(720, .07, .07, .13, BAR); Tn({ w: 'triangle', f: [210, 140], d: .05, v: .09, at: .13 }); },
    pumpFwd() { Ring(900, .15, .15, 0, BAR); Tn({ w: 'sine', f: [125, 52], d: .11, v: .45, sat: 1 }); N({ b: 'w', t: 'hp', f: [6500, 2500], d: .012, v: .3 }); Tn({ w: 'triangle', f: [320, 150], d: .04, v: .12 }); N({ b: 'p', t: 'bp', f: [1800, 800], d: .05, v: .15 }); },
    rocketLoad() { N({ b: 'p', t: 'bp', f: [520, 300], q: 1.5, a: .05, d: .3, v: .16 }); Tn({ w: 'triangle', f: [165, 115], d: .25, v: .06 }); Ring(1100, .06, .05, .26, BAR); },
    rocketLatch() { Ring(1300, .11, .13, 0, BAR); Tn({ w: 'sine', f: [98, 45], d: .1, v: .36, sat: 1 }); N({ b: 'w', t: 'hp', f: [5000, 2200], d: .012, v: .26 }); },
    revOpen() { Ring(2600, .045, .09, 0, BAR); N({ b: 'p', t: 'bp', f: [1500, 900], a: .02, d: .1, v: .1, at: .04 }); Tn({ w: 'triangle', f: [260, 180], d: .04, v: .06, at: .09 }); },
    revEject() { N({ b: 'p', t: 'hp', f: [3500, 1500], d: .05, v: .15 }); for (let i = 0; i < 6; i++) Ring(4300 + rnd() * 1500, .07, .035, .08 + i * .05 + rnd() * .02, [1, 1.9]); Tn({ w: 'sine', f: [380, 210], d: .05, v: .05, at: .35 }); },
    revLoad() { N({ b: 'p', t: 'bp', f: [1700, 800], d: .06, v: .12 }); Tn({ w: 'sine', f: [150, 72], d: .09, v: .22, at: .04 }); Ring(2050, .05, .07, .03, BAR); Ring(4000, .04, .03, .045, [1, 2.1]); },
    revClose() { N({ b: 'w', t: 'hp', f: [6000, 2500], d: .012, v: .3 }); Tn({ w: 'sine', f: [135, 55], d: .11, v: .42, sat: 1 }); Ring(1850, .1, .12, .002, BAR); Ring(700, .08, .05, 0, BAR); },
    revSpin() { for (let i = 0; i < 9; i++) Ring(2300 - i * 90, .014, .045 - i * .002, i * (.02 + i * .0065), [1, 2.2]); },
    dblOpen() { Tn({ w: 'sine', f: [135, 82], d: .11, v: .28 }); Ring(800, .17, .1, .005, BAR); N({ b: 'p', t: 'bp', f: [1800, 700], a: .02, d: .12, v: .14, at: .02 }); N({ b: 'w', t: 'hp', f: [5500, 2000], d: .02, v: .12, at: .1 }); },
    dblEject() { Tn({ w: 'sine', f: [420, 210], d: .06, v: .1 }); N({ b: 'p', t: 'lp', f: [2600, 800], d: .06, v: .14 }); Tn({ w: 'sine', f: [480, 220], d: .05, v: .07, at: .11 }); Tn({ w: 'sine', f: [320, 160], d: .07, v: .06, at: .21 }); },
    dblLoad() { for (const at of [0, .15]) { N({ b: 'p', t: 'bp', f: [1900, 700], d: .06, v: .12, at }); Tn({ w: 'sine', f: [165, 85], d: .09, v: .3, at: at + .015 }); Ring(1400, .04, .05, at + .01, BAR); } },
    dblClose() { N({ b: 'w', t: 'hp', f: [6000, 2000], d: .014, v: .4 }); Tn({ w: 'sine', f: [100, 42], d: .22, v: .55, sat: 1 }); Ring(950, .22, .15, .002, BAR); N({ b: 'p', t: 'bp', f: [1300, 300], d: .12, v: .22 }); },
    miniClick() { Tn({ w: 'sine', f: [210, 120], d: .03, v: .1 }); N({ b: 'p', t: 'hp', f: [3500, 1200], d: .03, v: .13 }); },
    miniWind() { Tn({ w: 'sine', f: [32, 96], d: .7, v: .09 }); N({ b: 'p', t: 'bp', f: [260, 800], q: 1.1, a: .15, d: .5, v: .06 }); tick(900, .03, 0); },
    drumTick() { Ring(1900, .03, .07, 0, BAR); N({ b: 'w', t: 'hp', f: [6000, 2500], d: .01, v: .1 }); Ring(1500, .03, .05, .07, BAR); },
    gclink() { Ring(1700, .09, .1, 0, BELL); Tn({ w: 'sine', f: [210, 120], d: .06, v: .1 }); N({ b: 'p', t: 'bp', f: [3000, 1500], d: .04, v: .08 }); },
    casing() { const f = 5100 + rnd() * 900; Ring(f, .055, .06, 0, [1, 2.3]); Ring(f * .9, .04, .04, .07, [1, 2.3]); Ring(f * 1.1, .03, .025, .115, [1, 2.3]); Ring(f, .02, .012, .145, [1]); },
    shellDrop() { Tn({ w: 'sine', f: [270, 135], d: .06, v: .14 }); N({ b: 'p', t: 'bp', f: [950, 500], d: .05, v: .1 }); Tn({ w: 'sine', f: [310, 150], d: .05, v: .06, at: .1 }); Ring(2300, .04, .02, .002, [1]); },

    // ================= смена оружия =================
    wswitch() { rustle(.1, .08); Ring(1500, .04, .04, .05, BAR); },
    holster() { rustle(.12, .1, [2200, 800]); Tn({ w: 'sine', f: [150, 90], d: .07, v: .08, at: .05 }); },
    draw0() { rustle(.12, .09); Ring(1900, .04, .06, .08, BAR); Tn({ w: 'sine', f: [140, 80], d: .06, v: .1, at: .06 }); },
    draw1() { rustle(.16, .13, [1800, 600]); Tn({ w: 'triangle', f: [200, 130], d: .06, v: .1, at: .1 }); Ring(680, .08, .07, .1, BAR); },
    draw2() { rustle(.12, .1); Ring(2300, .04, .06, .08, BAR); Tn({ w: 'sine', f: [120, 75], d: .08, v: .12, at: .05 }); },
    draw3() { rustle(.18, .15, [1500, 500]); Tn({ w: 'sine', f: [90, 55], d: .14, v: .2, at: .04 }); Ring(560, .1, .07, .16, BAR); },
    draw4() { N({ b: 'w', t: 'bp', f: [2600, 7500], q: 1.4, a: .02, d: .17, v: .1 }); Ring(3300, .35, .05, .04, BELL); Ring(1200, .15, .04, .02, BAR); },
    draw5() { rustle(.16, .14, [1500, 500]); Tn({ w: 'sine', f: [80, 52], d: .15, v: .22, at: .08 }); N({ b: 'p', t: 'bp', f: [600, 300], d: .08, v: .12, at: .1 }); Ring(780, .2, .05, .17, BELL); },
    ready0() { Ring(1900, .05, .08, 0, BAR); tick(2800, .04, .03); },
    ready1() { Tn({ w: 'sine', f: [130, 62], d: .09, v: .22 }); Ring(850, .1, .08, 0, BAR); },
    ready2() { Ring(2500, .045, .07, 0, BAR); Tn({ w: 'sine', f: [800, 1500], d: .07, v: .03 }); },
    ready3() { Ring(1250, .1, .11, 0, BAR); Tn({ w: 'sine', f: [100, 50], d: .12, v: .26 }); },
    ready4() { Ring(3600, .18, .06, 0, BELL); },
    ready5() { Tn({ w: 'sine', f: [105, 55], d: .14, v: .2 }); Ring(620, .15, .05, 0, BELL); },
    swingK() { N({ b: 'p', t: 'bp', f: [1100, 4300], q: 1.2, a: .025, d: .15, v: .3 }); Ring(2800, .2, .045, .025, BELL); N({ b: 'w', t: 'hp', f: [5000, 9000], a: .03, d: .1, v: .05 }); },
    knifeWind() { N({ b: 'p', t: 'bp', f: [800, 2400], q: .9, a: .03, d: .1, v: .1 }); Ring(2100, .1, .015, .03, BELL); },
    hitK() { Tn({ w: 'sine', f: [165, 58], d: .1, v: .5, sat: 1 }); N({ b: 'p', t: 'lp', f: [1900, 380], d: .08, v: .5 }); Ring(3100, .09, .1, .002, BELL); N({ b: 'w', t: 'hp', f: [7000, 3000], d: .015, v: .25 }); N({ b: 'p', t: 'bp', f: [900, 400], d: .14, v: .22, at: .03 }); },
    wallK() { Ring(2450, .26, .2, 0, BAR); N({ b: 'w', t: 'hp', f: [7000, 3000], d: .012, v: .3 }); Tn({ w: 'sine', f: [330, 160], d: .04, v: .12 }); for (let i = 0; i < 3; i++) N({ b: 'w', t: 'hp', f: [8000, 4000], d: .008, v: .08, at: .02 + i * .03 }); },
    hammerWind() { N({ b: 'p', t: 'bp', f: [260, 900], q: 1, a: .18, d: .28, v: .11 }); Tn({ w: 'sine', f: [85, 150], d: .35, v: .07, a: .1 }); N({ b: 'p', t: 'bp', f: [2000, 3200], a: .25, d: .15, v: .03 }); },
    swingH() { N({ b: 'p', t: 'bp', f: [240, 1700], q: .8, a: .07, d: .3, v: .45 }); N({ b: 'b', t: 'lp', f: [500, 100], a: .05, d: .28, v: .25 }); Tn({ w: 'sine', f: [115, 48], d: .26, v: .26 }); },
    hitH() { Tn({ w: 'sine', f: [88, 28], d: .38, v: .95, sat: 2 }); N({ b: 'p', t: 'lp', f: [2600, 200], d: .22, v: .7 }); N({ b: 'w', t: 'bp', f: [1300, 600], q: .8, d: .05, v: .4 }); Ring(690, .4, .09, .002, BELL); N({ b: 'b', t: 'lp', f: [420, 70], d: .45, v: .5 }); N({ b: 'w', t: 'hp', f: [8000, 3000], d: .01, v: .35 }); },
    wallH() { Ring(540, .55, .22, 0, BAR); Tn({ w: 'sine', f: [95, 40], d: .28, v: .6, sat: 1 }); N({ b: 'w', t: 'hp', f: [6000, 2500], d: .02, v: .4 }); N({ b: 'p', t: 'lp', f: [2000, 250], d: .16, v: .4 }); Ring(1330, .3, .08, .003, BAR); }
  };
  // оставшиеся «новые» слоты (6–13): общее доставание и готовность в тон оружию
  const gen = (low, hi, tech) => () => { rustle(.12, .1, [2400, 900]); Tn({ w: 'sine', f: [low, low * .6], d: .1, v: .16, at: .04 }); if (tech) Tn({ w: 'sine', f: [hi * .5, hi], d: .2, v: .05, at: .05 }); else Ring(hi, .05, .06, .09, BAR); };
  const rd = (f, tech) => () => { if (tech) { Tn({ w: 'sine', f: [f, f * 1.8], d: .09, v: .06 }); N({ b: 'w', t: 'hp', f: [7000, 3000], d: .015, v: .08 }); } else { Ring(f, .08, .1, 0, BAR); Tn({ w: 'sine', f: [110, 60], d: .09, v: .18 }); } };
  [[135, 1900, 0], [95, 800, 0], [100, 1200, 0], [90, 1000, 0], [120, 900, 1], [100, 1100, 1], [100, 1300, 0], [120, 1400, 1]].forEach((a, i) => { S['draw' + (6 + i)] = gen(a[0], a[1], a[2]); S['ready' + (6 + i)] = rd(a[1], a[2]); });
  S.draw14 = () => { rustle(.14, .12, [1500, 500]); Tn({ w: 'sine', f: [72, 44], d: .16, v: .24, at: .03 }); Ring(900, .08, .05, .1, BAR); };
  S.ready14 = () => { Tn({ w: 'sine', f: [95, 55], d: .1, v: .2 }); Ring(1300, .06, .06, 0, BAR); };

  Object.assign(SFX, S);
  // вариативность [громкость, высота], минимальные интервалы, приоритеты, реверберация
  Object.assign(T.SFXV, { pistol: [.07, .04], revolver: [.06, .03], shotgun: [.06, .03], double: [.05, .03], rifle: [.07, .045], miniShot: [.12, .08], rocket: [.05, .03], gren: [.05, .03],
    plasma: [.08, .06], railFire: [.04, .02], casing: [.2, .12], shellDrop: [.18, .1], hitK: [.1, .06], hitH: [.06, .04], swingK: [.08, .06], swingH: [.06, .05], wallK: [.1, .06], wallH: [.06, .04], revEject: [.05, .03], gclink: [.2, .1], plasmaHit: [.15, .08], flameStart: [.06, .04], teslaStart: [.1, .06] });
  Object.assign(T.RVT, { pistol: .22, revolver: .32, shotgun: .38, double: .42, rifle: .1, rocket: .3, gren: .3, plasma: .18, railFire: .45, hitH: .14, wallH: .16, wallK: .08, boom: .25, teslaStart: .12, flameStart: .1 });
  Object.assign(T.RVT2, { pistol: .08, revolver: .32, shotgun: .32, double: .42, rifle: .04, rocket: .4, gren: .35, plasma: .12, railFire: .55, wallH: .1 });
  Object.assign(T.SFXMIN, { miniShot: .045, casing: .07, shellDrop: .08, hitK: .06, hitH: .1, swingK: .1, empty: .08, empty1: .08, empty2: .08, empty3: .08 });
  Object.assign(T.PRI, { pistol: 3, revolver: 3, shotgun: 3, double: 3, rifle: 3, rocket: 3, gren: 3, plasma: 3, railFire: 3, hitH: 3, flameStart: 3 });
}
