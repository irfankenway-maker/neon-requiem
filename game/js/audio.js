'use strict';
/* Audio. Everything tonal is synthesised once at load into buffers, so playback is cheap on phones.
   Impacts come from sfx/*.mp3. The score is three looping tracks from music/*.mp3. */
const AU = (() => {
  const SR = 44100, B = {}; let ctx = null, G = null, ready = false, live = 0, timer = 0, muff = false, failed = false;
  const m2f = m => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------- offline synthesis ---------- */
  async function bake(dur, fn, ch = 1) { const o = new OfflineAudioContext(ch, Math.ceil(dur * SR), SR); fn(o, o.destination); return o.startRendering(); }
  let nz = null; const noiseBuf = o => { if (!nz) { nz = o.createBuffer(1, SR * 2, SR); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return nz; };
  function env(o, g, t, a, d, k = .0008) { const p = o.createGain(); p.gain.setValueAtTime(0, t); p.gain.linearRampToValueAtTime(g, t + a); p.gain.exponentialRampToValueAtTime(Math.max(k * g, 1e-5), t + a + d); return p; }
  function tone(o, dst, { t = 0, ty = 'sine', f = 440, f1, d = .2, g = .5, a = .002, lp, lp1, q = 1, det = 0, vib }) {
    const s = o.createOscillator(); s.type = ty; s.frequency.setValueAtTime(f, t); if (f1) s.frequency.exponentialRampToValueAtTime(f1, t + d); s.detune.value = det;
    if (vib) { const l = o.createOscillator(), lg = o.createGain(); l.frequency.value = vib[0]; lg.gain.value = vib[1]; l.connect(lg).connect(s.detune); l.start(t); }
    const e = env(o, g, t, a, d); let n = s; if (lp) { const l = o.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = q; l.frequency.setValueAtTime(lp, t); if (lp1) l.frequency.exponentialRampToValueAtTime(lp1, t + d); n.connect(l); n = l; }
    n.connect(e).connect(dst); s.start(t); s.stop(t + a + d + .02);
  }
  function hiss(o, dst, { t = 0, ty = 'bandpass', f = 1000, f1, d = .2, g = .5, a = .001, q = 1 }) {
    const s = o.createBufferSource(); s.buffer = noiseBuf(o); s.loop = true; const l = o.createBiquadFilter(); l.type = ty; l.Q.value = q; l.frequency.setValueAtTime(f, t); if (f1) l.frequency.exponentialRampToValueAtTime(f1, t + d);
    s.connect(l).connect(env(o, g, t, a, d)).connect(dst); s.start(t, Math.random()); s.stop(t + a + d + .02);
  }
  const drive = (o, dst, k = 3) => { const w = o.createWaveShaper(), c = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * k); } w.curve = c; w.connect(dst); return w; };
  const chordHit = (o, d, notes, t, len, g, ty = 'sawtooth', lp = 3200) => notes.forEach((n, i) => { tone(o, d, { t: t + i * .012, ty, f: m2f(n), d: len, g, lp, lp1: 500, det: -7 }); tone(o, d, { t: t + i * .012, ty, f: m2f(n), d: len, g, lp, lp1: 500, det: 7 }); });

  const SFX = {
    shoot: [.14, (o, d) => { tone(o, d, { ty: 'square', f: 1500, f1: 340, d: .08, g: .22, lp: 4200, lp1: 900 }); tone(o, d, { ty: 'sine', f: 700, f1: 160, d: .09, g: .3 }); }],
    drone: [.1, (o, d) => { tone(o, d, { ty: 'triangle', f: 1100, f1: 1900, d: .05, g: .3 }); }],
    turret: [.1, (o, d) => { tone(o, d, { ty: 'square', f: 820, f1: 260, d: .06, g: .22, lp: 2600 }); hiss(o, d, { f: 3000, d: .02, g: .2 }); }],
    railc: [.32, (o, d) => { tone(o, d, { ty: 'sawtooth', f: 160, f1: 1500, d: .26, g: .14, a: .04, lp: 600, lp1: 5000 }); }],
    rail: [.7, (o, d) => { const s = drive(o, d, 2); tone(o, s, { ty: 'sawtooth', f: 2400, f1: 70, d: .4, g: .35, lp: 6000, lp1: 200 }); tone(o, s, { f: 150, f1: 34, d: .55, g: .6 }); hiss(o, s, { ty: 'highpass', f: 2500, d: .16, g: .35 }); }],
    missile: [.4, (o, d) => { hiss(o, d, { f: 500, f1: 3200, d: .3, g: .35, q: 2, a: .03 }); tone(o, d, { ty: 'triangle', f: 240, f1: 620, d: .22, g: .16 }); }],
    disc: [.3, (o, d) => { tone(o, d, { ty: 'triangle', f: 940, f1: 1240, d: .2, g: .16 }); tone(o, d, { ty: 'sine', f: 1477, f1: 1900, d: .24, g: .12 }); hiss(o, d, { f: 5000, f1: 2200, d: .16, g: .16, q: 3 }); }],
    hit1: [.07, (o, d) => { hiss(o, d, { ty: 'highpass', f: 3600, d: .02, g: .3 }); tone(o, d, { f: 300, f1: 130, d: .045, g: .4 }); }],
    hit2: [.07, (o, d) => { hiss(o, d, { f: 2600, d: .024, g: .4 }); tone(o, d, { f: 380, f1: 150, d: .04, g: .35 }); }],
    crit: [.24, (o, d) => { hiss(o, d, { ty: 'highpass', f: 5000, d: .04, g: .3 }); tone(o, d, { ty: 'triangle', f: 1760, f1: 1400, d: .16, g: .22 }); tone(o, d, { f: 2640, d: .12, g: .1 }); tone(o, d, { f: 260, f1: 80, d: .09, g: .4 }); }],
    pop1: [.18, (o, d) => { tone(o, d, { ty: 'triangle', f: 620, f1: 90, d: .11, g: .5 }); hiss(o, d, { f: 1800, f1: 500, d: .08, g: .3 }); }],
    pop2: [.2, (o, d) => { tone(o, d, { ty: 'square', f: 480, f1: 70, d: .12, g: .22, lp: 2400, lp1: 400 }); tone(o, d, { f: 300, f1: 60, d: .13, g: .4 }); hiss(o, d, { f: 2600, f1: 700, d: .07, g: .25 }); }],
    gem: [.16, (o, d) => { tone(o, d, { f: 1318, d: .1, g: .3 }); tone(o, d, { ty: 'triangle', f: 2637, d: .06, g: .1 }); }],
    lumen: [.3, (o, d) => { tone(o, d, { ty: 'triangle', f: 1568, d: .07, g: .25 }); tone(o, d, { ty: 'triangle', t: .06, f: 2093, d: .2, g: .25 }); }],
    level: [1.3, (o, d) => { [69, 72, 76, 81, 84, 88].forEach((n, i) => { tone(o, d, { t: i * .055, ty: 'sawtooth', f: m2f(n), d: .5, g: .13, lp: 5200, lp1: 700, det: -6 }); tone(o, d, { t: i * .055, ty: 'triangle', f: m2f(n), d: .7, g: .16, det: 6 }); }); hiss(o, d, { ty: 'highpass', f: 5000, d: .8, g: .05, a: .1 }); }],
    card: [.5, (o, d) => { tone(o, d, { ty: 'triangle', f: 659, d: .1, g: .3 }); tone(o, d, { ty: 'triangle', t: .07, f: 988, d: .35, g: .3 }); tone(o, d, { t: .07, ty: 'sawtooth', f: 494, d: .2, g: .08, lp: 2500 }); }],
    tap: [.06, (o, d) => { tone(o, d, { f: 1900, f1: 1300, d: .03, g: .3 }); hiss(o, d, { ty: 'highpass', f: 6000, d: .012, g: .15 }); }],
    deny: [.26, (o, d) => { [0, .11].forEach(t => tone(o, d, { t, ty: 'square', f: 165, d: .07, g: .22, lp: 900 })); }],
    buy: [.9, (o, d) => { [[81, 0], [88, .07], [93, .14]].forEach(([n, t]) => { tone(o, d, { t, ty: 'triangle', f: m2f(n), d: .5, g: .22 }); tone(o, d, { t, ty: 'sawtooth', f: m2f(n - 12), d: .25, g: .07, lp: 4000 }); }); }],
    evolve: [3, (o, d) => { const s = drive(o, d, 1.4); tone(o, s, { f: 110, f1: 32, d: 1.8, g: .6 }); chordHit(o, s, [57, 64, 69, 72, 76, 83], .02, 2.4, .07, 'sawtooth', 6500); for (let i = 0; i < 14; i++) tone(o, s, { t: .15 + i * .07, ty: 'triangle', f: m2f([81, 84, 88, 91, 93, 96, 100][i % 7] + (i > 6 ? 5 : 0)), d: .35, g: .1 }); hiss(o, s, { ty: 'highpass', f: 3000, f1: 9000, d: 1.6, g: .14 }); }],
    reveal: [1.4, (o, d) => { chordHit(o, d, [60, 67, 72, 76, 79, 84], 0, 1, .07, 'sawtooth', 6000); tone(o, d, { f: 130, f1: 60, d: .4, g: .5 }); }],
    dash: [.24, (o, d) => { tone(o, d, { ty: 'sawtooth', f: 900, f1: 180, d: .16, g: .12, lp: 3500, lp1: 400 }); hiss(o, d, { f: 1200, f1: 4800, d: .16, g: .3, q: 1.4 }); }],
    graze: [.4, (o, d) => { tone(o, d, { ty: 'triangle', f: 1976, f1: 2637, d: .22, g: .18 }); tone(o, d, { t: .04, f: 3136, d: .26, g: .1 }); }],
    hurt: [.45, (o, d) => { const s = drive(o, d, 4); tone(o, s, { ty: 'sawtooth', f: 260, f1: 48, d: .3, g: .4, lp: 1800, lp1: 200 }); hiss(o, s, { f: 900, f1: 200, d: .2, g: .3 }); }],
    shield: [.6, (o, d) => { [1200, 1810, 2420, 3370].forEach((f, i) => tone(o, d, { f, f1: f * .9, d: .4 - i * .06, g: .14 })); hiss(o, d, { ty: 'highpass', f: 4000, d: .12, g: .3 }); }],
    heal: [.6, (o, d) => { tone(o, d, { ty: 'triangle', f: 523, f1: 784, d: .2, g: .25 }); tone(o, d, { t: .12, ty: 'triangle', f: 784, f1: 1047, d: .35, g: .25 }); }],
    magnet: [.8, (o, d) => { tone(o, d, { ty: 'sawtooth', f: 180, f1: 1400, d: .6, g: .14, a: .05, lp: 800, lp1: 6000 }); tone(o, d, { f: 360, f1: 2800, d: .6, g: .12, a: .05 }); }],
    warn: [2.7, (o, d) => { for (let i = 0; i < 3; i++) { tone(o, d, { t: i * .85, ty: 'sawtooth', f: 233, f1: 349, d: .6, g: .16, a: .12, lp: 1600 }); tone(o, d, { t: i * .85, ty: 'sawtooth', f: 235, f1: 352, d: .6, g: .16, a: .12, lp: 1600 }); tone(o, d, { t: i * .85, f: 58, d: .7, g: .5 }); } }],
    ready: [1, (o, d) => { [76, 81, 88].forEach((n, i) => tone(o, d, { t: i * .06, ty: 'triangle', f: m2f(n), d: .7, g: .16, vib: [6, 12] })); }],
    ult: [2, (o, d) => { const s = drive(o, d, 2); tone(o, s, { f: 190, f1: 26, d: 1.5, g: .8 }); tone(o, s, { ty: 'sawtooth', f: 1200, f1: 50, d: .9, g: .25, lp: 7000, lp1: 150 }); hiss(o, s, { f: 3000, f1: 200, d: .9, g: .4, q: .6 }); }],
    nova: [.7, (o, d) => { tone(o, d, { f: 170, f1: 38, d: .5, g: .65 }); hiss(o, d, { f: 500, f1: 2600, d: .3, g: .2, a: .02 }); }],
    hole: [1.8, (o, d) => { tone(o, d, { ty: 'sawtooth', f: 62, f1: 38, d: 1.6, g: .3, a: .2, lp: 420, vib: [9, 90] }); hiss(o, d, { f: 300, f1: 90, d: 1.6, g: .35, a: .3, q: 2 }); }],
    strike: [.8, (o, d) => { tone(o, d, { ty: 'sawtooth', f: 2600, f1: 110, d: .22, g: .2, lp: 7000, lp1: 500 }); tone(o, d, { t: .08, f: 140, f1: 34, d: .5, g: .7 }); hiss(o, d, { t: .08, f: 1600, f1: 300, d: .3, g: .35 }); }],
    arm: [.12, (o, d) => { tone(o, d, { ty: 'square', f: 1240, d: .03, g: .12 }); tone(o, d, { t: .05, ty: 'square', f: 1660, d: .03, g: .12 }); }],
    ebul: [.12, (o, d) => { tone(o, d, { ty: 'triangle', f: 520, f1: 210, d: .08, g: .3 }); }],
    blink: [.3, (o, d) => { tone(o, d, { f: 300, f1: 1800, d: .12, g: .16 }); tone(o, d, { t: .1, f: 1800, f1: 500, d: .14, g: .14 }); }],
    tick: [.05, (o, d) => { tone(o, d, { ty: 'square', f: 1320, d: .025, g: .16, lp: 5000 }); }],
    beacon: [.5, (o, d) => { tone(o, d, { ty: 'triangle', f: 440, f1: 880, d: .4, g: .2 }); }],
    win: [5, (o, d) => { [[57, 64, 69, 73, 76], [62, 66, 69, 74, 78], [64, 68, 71, 76, 80], [57, 64, 69, 73, 76, 81, 88]].forEach((c, i) => chordHit(o, d, c, i * .62, i === 3 ? 2.8 : .8, .06, 'sawtooth', 5200)); [81, 85, 88, 93, 97, 100].forEach((n, i) => tone(o, d, { t: 1.9 + i * .09, ty: 'triangle', f: m2f(n), d: 1.4, g: .1 })); }],
    lose: [3.2, (o, d) => { [[57, 60, 64], [53, 57, 60], [50, 53, 57], [45, 52, 57, 60]].forEach((c, i) => chordHit(o, d, c, i * .5, i === 3 ? 1.6 : .7, .08, 'sawtooth', 1500 - i * 250)); tone(o, d, { f: 90, f1: 28, d: 2.4, g: .5 }); }]
  };
  const FILES = ['boom1', 'boom2', 'boomL', 'thunder', 'glass', 'metal', 'thud', 'riser', 'slash1', 'slash2', 'slash3', 'whoosh1', 'whoosh2', 'shine'];
  const GAP = { shoot: .07, drone: .08, turret: .07, hit: .04, crit: .07, pop: .035, gem: .035, boom: .07, zap: .09, slash: .1, missile: .12, ebul: .08, disc: .1, strike: .09, mine: .08, thud: .08, lumen: .06, arm: .15, nova: .15 }, LAST = {}, MULTI = { hit: ['hit1', 'hit2'], pop: ['pop1', 'pop2'], boom: ['boom1', 'boom2'], slash: ['slash1', 'slash2', 'slash3'], whoosh: ['whoosh1', 'whoosh2'], zap: ['zap1', 'zap2', 'zap3'] };
  const zap = () => [.24, (o, d) => { let t = 0; const s = drive(o, d, 2); while (t < .15) { const L = rnd(.006, .02); tone(o, s, { t, ty: 'square', f: rnd(300, 3400), f1: rnd(200, 2000), d: L, g: .2 * (1 - t / .2) }); hiss(o, s, { t, f: rnd(2000, 7000), d: L * 1.5, g: .35 * (1 - t / .2), q: 2 }); t += L; } }];

  /* ---------- score ---------- */
  /* Finished tracks. a..b is the loop in seconds, from is where a first play starts, v the level,
     bpm and ph place the beat for the visual pulse; a track whose tempo drifts has bt instead, the time of every 16th beat. Audio just after b repeats what follows a, so the seam is exact. */
  const TRK = {
    menu: { a: 26.425, b: 79.758345, from: 0, v: .9, bpm: 90, ph: .268 },
    /* the two gameplay tracks each play once to the end, then hand over: run2 is Neon Protocol, run is Neon Noir */
    run: { a: 0, b: 261.9, from: 0, v: 1.22, play: 259.6, bt: [.128,8.191,16.068,23.98,32.061,40.112,48.164,56.21,63.977,72.005,80.016,87.951,95.788,103.753,111.711,119.652,127.588,135.517,143.499,151.417,159.324,167.178,175.067,182.915,190.7,198.583,206.425,214.251,222.07,230.121,237.935,245.905,253.846,261.683] },
    run2: { a: 0, b: 287.4, from: 0, v: 1.13, play: 284.6, bt: [.023,8.098,16.237,24.462,32.839,41.268,49.673,58.067,66.426,74.78,83.127,91.475,99.799,108.089,116.378,124.674,132.917,141.189,149.374,157.559,165.756,173.952,182.143,190.328,198.49,206.692,214.912,223.068,231.248,239.421,247.583,255.756,263.935,272.155,280.259,288.4] },
    boss: { a: 3.626, b: 187.02102, from: 21.523, v: 1.4, bpm: 136.1, ph: .373 }
  };
  /* gameplay rotates through LIST; add a finished track to TRK and LIST to extend the rotation */
  const LIST = ['run2', 'run'], isRun = k => LIST.includes(k); let li = 0;
  const want = () => mode === 'run' ? LIST[li] : mode === 'boss' || mode === 'final' ? 'boss' : 'menu';
  const nextUp = k => k === 'menu' ? ['menu', LIST[li]] : k === 'boss' ? ['boss', LIST[li]] : cur && isRun(cur.k) && played() > TRK[cur.k].play - 25 ? [k, LIST[(li + 1) % LIST.length], 'boss'] : [k, 'boss'];
  const T = {}; let mode = 'menu', cur = null, runPos = 0, lastBeat = -1;
  const played = () => cur.off + ctx.currentTime - cur.t0;
  function fetchTrack(k) {
    if (T[k]) return; const t = T[k] = { buf: null };
    fetch('music/' + k + '.mp3').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(d => new OfflineAudioContext(2, 1, k !== 'menu' ? 32000 : SR).decodeAudioData(d)).then(b => { t.buf = b; }).catch(() => setTimeout(() => { if (T[k] === t) delete T[k]; }, 3000));
  }
  function pos() { const t = TRK[cur.k]; let p = cur.off + ctx.currentTime - cur.t0; if (p > t.b) p = t.a + (p - t.a) % (t.b - t.a); return Math.max(0, p); }
  function startTrack(k) {
    const t = TRK[k], now = ctx.currentTime, had = !!cur, fade = k === 'boss' ? .25 : had ? .9 : .05;
    if (cur) { if (isRun(cur.k) && cur.k === LIST[li] && mode !== 'menu' && mode !== 'end') runPos = played(); const c = cur; c.g.gain.cancelScheduledValues(now); c.g.gain.setTargetAtTime(0, now, k === 'boss' ? .12 : .35); c.s.stop(now + 2.5); }
    const s = ctx.createBufferSource(), g = ctx.createGain(), off = isRun(k) && runPos ? runPos : t.from; s.buffer = T[k].buf; s.loop = true; s.loopStart = t.a; s.loopEnd = t.b;
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(t.v, now + fade); s.connect(g).connect(G.filt); s.start(now, off > t.b ? t.a + (off - t.a) % (t.b - t.a) : off); cur = { k, s, g, off, t0: now }; lastBeat = -1;
  }
  function beatAt(t, p) { if (!t.bt) return Math.floor((p - t.ph) * t.bpm / 60); const b = t.bt; let i = 0; while (i < b.length - 2 && b[i + 1] <= p) i++; return Math.floor(16 * (i + (p - b[i]) / (b[i + 1] - b[i]))); }
  function pump() {
    if (!ctx || ctx.state !== 'running') return; if (cur && mode === 'run' && cur.k === LIST[li] && played() > TRK[cur.k].play) { const n = (li + 1) % LIST.length; if (T[LIST[n]] && T[LIST[n]].buf) { li = n; runPos = 0; } }
    const k = want(), nx = nextUp(k); nx.forEach(fetchTrack);
    if (T[k] && T[k].buf && (!cur || cur.k !== k)) startTrack(k);
    /* a decoded track is large, so only the current one and the likely next one stay in memory */
    if (cur && cur.k === k) for (const x in T) if (!nx.includes(x)) delete T[x];
  }
  function graph(c) {
    const g = { c }, N = (v, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .14; lim.knee.value = 6; g.out = N(.86, c.destination); lim.connect(g.out);
    g.music = N(.6, lim); g.sfx = N(.8, lim); g.filt = c.createBiquadFilter(); g.filt.type = 'lowpass'; g.filt.frequency.value = 20000; g.filt.connect(g.music);
    const ir = c.createBuffer(2, SR * 1.7, SR); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.6); }
    const rv = c.createConvolver(); rv.buffer = ir; g.rev = N(1, rv); rv.connect(N(.5, g.filt)); const rvs = N(.16, rv); g.sfx.connect(N(.10, rvs));
    return g;
  }

  /* ---------- public ---------- */
  async function load() {
    fetchTrack('menu');
    try {
      SFX.zap1 = zap(); SFX.zap2 = zap(); SFX.zap3 = zap();
      const dec = new OfflineAudioContext(1, 1, SR);
      FILES.forEach(async f => { try { const r = await fetch('sfx/' + f + '.mp3'); if (r.ok) B[f] = await dec.decodeAudioData(await r.arrayBuffer()); } catch (e) { } });
      for (const k of ['tap', 'card', 'buy', 'deny']) B[k] = await bake(...SFX[k]);
      ready = true; for (const k in SFX) if (!B[k]) B[k] = await bake(...SFX[k]);
    } catch (e) { failed = true; }
  }
  function unlock() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive', sampleRate: SR }); } catch (e) { return; } G = graph(ctx); vol(); timer = setInterval(pump, 45); }
    if (ctx.state !== 'running') ctx.resume().catch(() => { });
  }
  function vol() { if (!G) return; const s = Save.d.set; G.music.gain.setTargetAtTime(s.music * s.music * .95, ctx.currentTime, .05); G.sfx.gain.setTargetAtTime(s.sfx * s.sfx * 1.05, ctx.currentTime, .05); }
  function play(name, v = 1, rate = 1, pan = 0) {
    if (!ctx || ctx.state !== 'running' || Save.d.set.sfx <= 0) return; const now = ctx.currentTime, gap = GAP[name] || .02; if (now - (LAST[name] || 0) < gap || live > 26) return;
    const b = B[MULTI[name] ? pick(MULTI[name]) : name]; if (!b) return; LAST[name] = now;
    const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * rnd(.96, 1.04); const g = ctx.createGain(); g.gain.value = v; s.connect(g);
    if (pan) { const p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -.8, .8); g.connect(p).connect(G.sfx); } else g.connect(G.sfx); live++; s.onended = () => live--; s.start();
  }
  function tuned(name, v, rate) { const r = Math.random; if (!ctx) return; const b = B[name]; if (!b || ctx.state !== 'running' || live > 30) return; const now = ctx.currentTime; if (now - (LAST[name] || 0) < (GAP[name] || .02)) return; LAST[name] = now; const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; const g = ctx.createGain(); g.gain.value = v; s.connect(g).connect(G.sfx); live++; s.onended = () => live--; s.start(); }
  return {
    load, unlock, vol, play, tuned, music(m) { if (m === 'menu' || m === 'end') { if (isRun(mode) || mode === 'boss' || mode === 'final') li = 0; runPos = 0; } mode = m; pump(); }, get mode() { return mode; }, get track() { return cur && { k: cur.k, pos: pos(), kept: Object.keys(T) }; }, get ready() { return ready; }, get ctx() { return ctx; }, B,
    muffle(on) { if (!G || muff === on) return; muff = on; G.filt.frequency.cancelScheduledValues(ctx.currentTime); G.filt.frequency.setTargetAtTime(on ? 1150 : 20000, ctx.currentTime, on ? .08 : .2); },
    duck(d = .5) { if (!G) return; const p = G.music.gain, t = ctx.currentTime, s = Save.d.set.music, v = s * s * .95; p.cancelScheduledValues(t); p.setTargetAtTime(v * .25, t, .02); p.setTargetAtTime(v, t + d, .25); },
    beat() { if (!ctx || !cur || ctx.state !== 'running') return false; const t = TRK[cur.k], n = beatAt(t, pos()); if (n === lastBeat) return false; const first = lastBeat < 0; lastBeat = n; return !first; },
    sleep() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => { }); }, wake() { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => { }); }
  };
})();
