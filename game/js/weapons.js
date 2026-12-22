'use strict';
/* Every weapon has a small state object in run.weps: {id, lv, evo, cd, s: computed stats}. */
const Weapons = (() => {
  const TR = new Pool(() => ({}), 24), MN = new Pool(() => ({}), 60), HL = new Pool(() => ({}), 14), ST = new Pool(() => ({}), 60), UB = new Pool(() => ({}), 4);
  const col = id => colr(WEAPONS[id].col);
  function calc(w) {
    const W = WEAPONS[w.id], b = W.b, m = { d: 0, c: 0, n: 0, p: 0, a: 0, s: 0, t: 0, j: 0 }; for (let i = 0; i < w.lv - 1; i++) for (const k in W.lv[i]) m[k] += W.lv[i][k]; if (w.evo) for (const k in W.evo.m) m[k] += W.evo.m[k];
    w.s = { d: b.d * (1 + m.d) * S.dmg, c: (b.c || 1) * Math.max(.35, 1 + m.c) * S.cd, n: (b.n || 1) + m.n + Math.floor(S.multi + 1e-6), p: (b.p || 0) + m.p, a: (1 + m.a) * S.area, s: (b.s || 1) * (1 + m.s) * S.velo, t: (b.t || 1) * (1 + m.t) * S.dura, j: (b.j || 0) + m.j }; w.i = WI[w.id]; w.k = w.id;
  }
  function fire(f) { f(); if (has('echo') && Math.random() < .18) later(.11, () => P.dead || f()); }
  function pb(k, x, y, a, v, r, d, p, life, src, c) { const b = PB.get(); if (!b) return null; b.k = k; b.x = x; b.y = y; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.v = v; b.r = r; b.d = d; b.p = p; b.t = b.life = life; b.src = src; b.c = c; b.a = a; b.last = 0; b.last2 = 0; b.ar = 0; b.tg = null; b.sm = 0; b.tc = 0; b.evo = false; return b; }
  const once = (e, w, t) => { if (e.icd[w.i] > simT) return false; e.icd[w.i] = simT + t; return true; };
  const dense = (r, tries = 7) => { let best = null, bs = -1; const v = onScreen(-10); if (!v.length) return null; for (let i = 0; i < tries; i++) { const e = pick(v); if (hyp(e.x - P.x, e.y - P.y) > r) continue; let n = 0; for (const o of near(e.x, e.y, 60, NS)) if (!o.prop) n += o.boss ? 6 : o.elite ? 3 : 1; if (n > bs) { bs = n; best = e; } } return best; };
  function chain(x, y, first, n, d, c, src, evo) {
    let px = x, py = y, e = first; const seen = new Set();
    for (let i = 0; i < n && e; i++) {
      const ex = e.x, ey = e.y; bolt(px, py, ex, ey, c, 3.4 - i * .12, .2); seen.add(e.id); hurt(e, d, src, 0, 0); part(4, ex, ey, 0, 0, 22, .14, c); burst(ex, ey, 3, 160, c, 5, .25);
      if (evo) { const f = nearest(ex, ey, 110, e); if (f && !seen.has(f.id)) { bolt(ex, ey, f.x, f.y, c, 1.8, .16); hurt(f, d * .5, src, 0, 0, true); } if (Math.random() < .22) pillar(ex, ey, 44, d * .9, src, c, .02); }
      d *= .93; px = ex; py = ey; let b = null, bd = 1e9; for (const o of near(px, py, 130, NS)) { if (o.prop || seen.has(o.id)) continue; const q = hyp(o.x - px, o.y - py); if (q < bd) { bd = q; b = o; } } e = b;
    }
    AU.play('zap', .34, rnd(.85, 1.2), pan(px));
  }
  function pillar(x, y, r, d, src, c, delay = .55, burn) { const s = ST.get(); if (!s) return; s.x = x; s.y = y; s.r = r; s.d = d; s.src = src; s.c = c; s.t = 0; s.w = delay; s.burn = burn; }

  /* ---------- per weapon logic ---------- */
  const U = {
    pulse(w, s, dt) {
      const c = col('pulse'); w.cd -= dt; if (w.cd <= 0) { const e = nearest(P.x, P.y, 400); if (e) { w.cd = s.c; fire(() => { const a = Math.atan2(e.y - P.y, e.x - P.x); for (let i = 0; i < s.n; i++) pb('bolt', P.x, P.y, a + (i - (s.n - 1) / 2) * .11, s.s, 6, s.d, s.p, 1, 'pulse', c); part(4, P.x + Math.cos(a) * 14, P.y + Math.sin(a) * 14, 0, 0, 20, .07, c); AU.play('shoot', .2, rnd(.9, 1.1)); }); } }
      if (w.evo) { w.sp = (w.sp || 0) + dt * 3.1; w.st = (w.st || 0) - dt; if (w.st <= 0) { w.st = .075 * S.cd; for (let k = 0; k < 3; k++) pb('bolt', P.x, P.y, w.sp + k * TAU / 3, s.s * .72, 5, s.d * .55, 3, .85, 'pulse', RB[(k + 3) % 6]); } }
    },
    arc(w, s, dt) { w.cd -= dt; if (w.cd <= 0) { const near1 = nearest(P.x, P.y, 230 * Math.sqrt(s.a)); if (near1) { w.cd = s.c; fire(() => { const v = near(P.x, P.y, 230 * Math.sqrt(s.a)).filter(e => !e.prop); for (let i = 0; i < s.n; i++) { const e = i ? pick(v) : near1.dead ? pick(v) : near1; if (e) later(i * .05, () => e.dead || chain(P.x, P.y, e, s.j, s.d, col('arc'), 'arc', w.evo)); } }); } } },
    prism(w, s, dt) {
      if (w.ang === undefined) { w.ang = P.face; w.on = 0; w.tk = 0; w.dir = 1; } if (w.evo) w.on = 1; else { w.cd -= dt; if (w.on > 0) { w.on -= dt; if (w.on <= 0) w.cd = s.c; } else if (w.cd <= 0 && nearest(P.x, P.y, 230)) { w.on = s.t; const e = nearest(P.x, P.y, 230); w.ang = Math.atan2(e.y - P.y, e.x - P.x) - .6; w.dir = Math.random() < .5 ? 1 : -1; AU.play('railc', .3, 1.2); } }
      if (w.on > 0) { w.L = lerp(w.L || 0, 200 * s.a, Math.min(1, dt * 9)); w.ang += (w.evo ? 1.25 : 1.9 * w.dir) * dt; w.tk -= dt; if (w.tk <= 0) { w.tk = .11; for (let i = 0; i < s.n; i++) { const a = w.ang + i / s.n * TAU, cx = Math.cos(a), cy = Math.sin(a); segHit(P.x + cx * 10, P.y + cy * 10, P.x + cx * w.L, P.y + cy * w.L, 7 * Math.sqrt(s.a), e => { hurt(e, s.d, 'prism', cx * 20, cy * 20); if (Math.random() < .3) burst(e.x, e.y, 2, 160, RB[i % 6], 4, .25); }); } } } else w.L = 0;
    },
    rail(w, s, dt) {
      const c = col('rail'); if (w.ch > 0) { w.ch -= dt; if (w.ch <= 0) { const n = w.evo ? Math.max(1, s.n - 1) : s.n; for (let i = 0; i < n; i++) later(i * .14, () => { if (P.dead) return; const a = w.aim + (i ? (i & 1 ? 1 : -1) * Math.ceil(i / 2) * .3 : 0), L = 700, x1 = P.x + Math.cos(a) * L, y1 = P.y + Math.sin(a) * L, W = 13 * s.a; segHit(P.x, P.y, x1, y1, W, e => { hurt(e, s.d, 'rail', Math.cos(a) * 200, Math.sin(a) * 200); burst(e.x, e.y, 4, 260, c, 6, .3); }); beamFx(P.x, P.y, x1, y1, w.evo ? C_MAG : c, W * 1.1, .32); beamFx(P.x, P.y, x1, y1, WHITE, W * .45, .2); if (w.evo) zone(P.x, P.y, W, 1.7, s.d * .5, 'rail', C_MAG, [x1, y1]); for (let k = 30; k < 420; k += 60) GFX.force(P.x + Math.cos(a) * k, P.y + Math.sin(a) * k, 62, 200); P.vx -= Math.cos(a) * 60; P.vy -= Math.sin(a) * 60; shake(w.evo ? .34 : .18); GFX.fx.ab = Math.max(GFX.fx.ab, .5); AU.play('rail', w.evo ? .6 : .42, w.evo ? .75 : 1); }); w.cd = s.c; } return; }
      w.cd -= dt; if (w.cd <= 0) { const v = onScreen(); if (!v.length) return; let b = 0, bs = -1; for (let i = 0; i < 9; i++) { const e = pick(v), a = Math.atan2(e.y - P.y, e.x - P.x); let n = 0; for (const o of v) { const d = hyp(o.x - P.x, o.y - P.y), q = Math.abs(angDiff(a, Math.atan2(o.y - P.y, o.x - P.x))) * d; if (q < 16 * s.a + o.r) n += o.boss ? 8 : o.elite ? 4 : 1; } if (n > bs) { bs = n; b = a; } } w.aim = b; w.ch = .28; AU.play('railc', .24); }
    },
    halo(w, s, dt) {
      w.a = (w.a || 0) + dt * 3.3 * s.s; if (w.evo) w.on = 1; else if (w.on > 0) { w.on -= dt; if (w.on <= 0) w.cd = s.c; } else { w.cd -= dt; if (w.cd <= 0) { w.on = s.t; AU.play('shine', .25); } } w.g = lerp(w.g || 0, w.on > 0 ? 1 : 0, Math.min(1, dt * 8)); if (w.g < .15) return; w.R = 64 * Math.sqrt(s.a) * w.g;
      const go = (n, R, sg, k) => { for (let i = 0; i < n; i++) { const a = w.a * sg + i / n * TAU, x = P.x + Math.cos(a) * R, y = P.y + Math.sin(a) * R; for (const e of near(x, y, 13 * s.a)) if (once(e, w, .32)) { const dx = e.x - P.x, dy = e.y - P.y, l = hyp(dx, dy) || 1; hurt(e, s.d * k, 'halo', dx / l * 130, dy / l * 130); burst(x, y, 3, 180, C_GO, 5, .25); } if (w.evo) for (let q = EB.a.length - 1; q >= 0; q--) { const b = EB.a[q]; if (hyp(b.x - x, b.y - y) < 20 * s.a) { burst(b.x, b.y, 4, 120, C_GO, 4, .25); EB.drop(q); } } } };
      const n = Math.min(s.n, 10); go(n, w.R, 1, 1); if (w.evo) go(n, w.R * 1.7, -.72, .9);
    },
    katana(w, s, dt) {
      w.cd -= dt; if (w.cd > 0) return; if (!nearest(P.x, P.y, 150 * s.a) && w.cd > -1.2) return; w.cd = s.c; const c = col('katana'); fire(() => {
        for (let i = 0; i < s.n; i++) later(i * .11, () => { if (P.dead) return; const t = nearest(P.x, P.y, 130 * s.a), base = i === 0 && t ? Math.atan2(t.y - P.y, t.x - P.x) : (w.la === undefined ? P.face : w.la) + (i & 1 ? PI : PI / 2 * (i >> 1)); if (i === 0) w.la = base; const R = 92 * s.a, H = 1.2, dir = i & 1 ? -1 : 1; slashFx(P.x, P.y, R, base, H, .42, c, .26, dir, P); let hit = 0;
          for (const e of near(P.x, P.y, R)) { const dx = e.x - P.x, dy = e.y - P.y, l = hyp(dx, dy) || 1; if (Math.abs(angDiff(base, Math.atan2(dy, dx))) < H || l < 24 + e.r) { hurt(e, s.d, 'katana', dx / l * 190, dy / l * 190); hit++; if (hit < 7) burst(e.x, e.y, 3, 230, c, 6, .28); } }
          if (hit > 2) hitStop(.018); AU.play('slash', .4, rnd(.92, 1.15)); GFX.force(P.x + Math.cos(base) * 50, P.y + Math.sin(base) * 50, 90, 150); if (w.evo) { if (hit) heal(.6, true); pb('moon', P.x, P.y, base, 400 * S.velo, 30 * s.a, s.d * .75, 99, .95, 'katana', c); } });
      });
    },
    disc(w, s, dt) { w.cd -= dt; if (w.cd <= 0) { const e = nearest(P.x, P.y, 340); if (!e) return; w.cd = w.evo ? Math.max(s.c, 3.4) : s.c; fire(() => { const a = Math.atan2(e.y - P.y, e.x - P.x); for (let i = 0; i < s.n; i++) { const b = pb('disc', P.x, P.y, a + (i - (s.n - 1) / 2) * .5, s.s, (w.evo ? 17 : 10) * Math.sqrt(s.a), s.d, s.p, w.evo ? 6.5 : 3.2, 'disc', col('disc')); if (b) { b.tg = i ? null : e; b.evo = w.evo; } } AU.play('disc', .3); }); } },
    comet(w, s, dt) {
      const n = w.evo ? 2 : 1, L = 74 * Math.sqrt(s.a); if (!w.b || w.b.length !== n) w.b = Array.from({ length: n }, (_, i) => ({ x: P.x + (i ? -L : L), y: P.y, vx: 0, vy: 0 })); w.tk = (w.tk || 0) - dt;
      w.b.forEach((b, i) => { if (hyp(b.x - P.x, b.y - P.y) > 500) { b.x = P.x + L; b.y = P.y; } let dx = b.x - P.x, dy = b.y - P.y, l = hyp(dx, dy) || 1; const nx = dx / l, ny = dy / l, tx = -ny, ty = nx, vt = (b.vx - P.vx) * tx + (b.vy - P.vy) * ty, want = 290 * S.velo * Math.sign(vt || 1); b.vx += tx * (want - vt) * 2.4 * dt; b.vy += ty * (want - vt) * 2.4 * dt; if (l > L * .5) { const f = (l - L) * 95 + ((b.vx - P.vx) * nx + (b.vy - P.vy) * ny) * 7 + vt * vt / l; b.vx -= nx * f * dt; b.vy -= ny * f * dt; } else { b.vx += nx * 900 * dt; b.vy += ny * 900 * dt; }
        if (n === 2 && i === 1) { const o = w.b[0], a = Math.atan2(o.y - P.y, o.x - P.x) + PI, k = 5 * dt; b.vx += (P.x + Math.cos(a) * L - b.x) * k * 4; b.vy += (P.y + Math.sin(a) * L - b.y) * k * 4; }
        const v0 = hyp(b.vx, b.vy); if (v0 > 760) { b.vx *= 760 / v0; b.vy *= 760 / v0; } b.x += b.vx * dt; b.y += b.vy * dt; const v = hyp(b.vx, b.vy); if (Math.random() < .8) part(2, b.x + rnd(-5, 5), b.y + rnd(-5, 5), -b.vx * .08, -b.vy * .08, 8 * s.a, .32, Math.random() < .5 ? colr('#ffb03d') : colr(COL.red), .7); GFX.force(b.x, b.y, 40, 16);
        for (const e of near(b.x, b.y, 16 * s.a)) if (once(e, w, .34)) { hurt(e, s.d * (.55 + v / 560), 'comet', b.vx * .75, b.vy * .75); burst(b.x, b.y, 7, 260, colr('#ffb03d'), 6, .35); AU.play('thud', .4, rnd(1, 1.3), pan(b.x)); if (w.evo) boom(b.x, b.y, 40, s.d * .35, 'comet', colr('#ffb03d')); } });
      if (n === 2 && w.tk <= 0) { w.tk = .16; const [a, b] = w.b; segHit(a.x, a.y, b.x, b.y, 7, e => { hurt(e, s.d * .3, 'comet', 0, 0, true); }); }
    },
    wasp(w, s, dt) {
      if (!w.dr) w.dr = []; while (w.dr.length < s.n) w.dr.push({ x: P.x, y: P.y, vx: 0, vy: 0, cd: rnd(s.c), a: 0, m: 0, tg: null }); w.dr.length = s.n; w.t = (w.t || 0) + dt; if (w.evo) { w.dv = (w.dv === undefined ? 3 : w.dv) - dt; if (w.dv <= 0) { w.dv = 4.6; w.dr.forEach(d => { d.m = 1.3; d.tg = null; }); AU.play('missile', .3, 1.5); } }
      w.dr.forEach((d, i) => {
        if (d.m > 0) { d.m -= dt; if (!d.tg || d.tg.dead || Math.random() < dt * 4) d.tg = pick(onScreen()) || null; if (d.tg) { const dx = d.tg.x - d.x, dy = d.tg.y - d.y, l = hyp(dx, dy) || 1, k = Math.min(1, dt * 9); d.vx += (dx / l * 620 - d.vx) * k; d.vy += (dy / l * 620 - d.vy) * k; } for (const e of near(d.x, d.y, 14)) if (once(e, w, .16)) { hurt(e, s.d * 1.7, 'wasp', d.vx * .2, d.vy * .2); } if (Math.random() < .6) part(2, d.x, d.y, 0, 0, 6, .3, C_LIME, .7); }
        else { const a = w.t * 1.3 + i / s.n * TAU, R = 40 + 12 * Math.sin(w.t * 2 + i * 2), tx = P.x + Math.cos(a) * R, ty = P.y + Math.sin(a) * R, k = Math.min(1, dt * 7); d.vx += ((tx - d.x) * 7 - d.vx) * k; d.vy += ((ty - d.y) * 7 - d.vy) * k; }
        d.x += d.vx * dt; d.y += d.vy * dt; d.cd -= dt; const e = d.cd <= .1 ? nearest(d.x, d.y, 235) : null; if (e) d.a = Math.atan2(e.y - d.y, e.x - d.x); else if (d.m > 0) d.a = Math.atan2(d.vy, d.vx);
        if (d.cd <= 0 && e && d.m <= 0) { d.cd = s.c * rnd(.9, 1.1); if (w.evo) { beamFx(d.x, d.y, e.x, e.y, C_LIME, 3, .14); hurt(e, s.d * 1.15, 'wasp', 0, 0); part(4, e.x, e.y, 0, 0, 20, .1, C_LIME); } else pb('dart', d.x, d.y, d.a, s.s, 4.5, s.d, 0, .8, 'wasp', C_LIME); AU.play('drone', .11, rnd(.8, 1.3), pan(d.x)); }
      });
    },
    sentry(w, s, dt) {
      w.cd -= dt; if (w.cd <= 0) { w.cd = s.c; for (let i = 0; i < s.n; i++) { const t = TR.get(); if (!t) break; const a = rnd(TAU) + i / s.n * TAU, R = s.n > 1 ? 58 : 18; t.x = P.x + Math.cos(a) * R; t.y = P.y + Math.sin(a) * R; t.t = t.life = s.t; t.cd = .3; t.a = a; t.w = w; t.age = 0; ringFx(t.x, t.y, 36, .3, col('sentry')); GFX.force(t.x, t.y, 70, 160); } AU.play('metal', .35, 1.1); }
      const c = col('sentry'); for (let i = TR.a.length - 1; i >= 0; i--) { const t = TR.a[i]; t.t -= dt; t.age += dt; t.cd -= dt; if (t.t <= 0) { if (w.evo) boom(t.x, t.y, 82 * s.a, s.d * 4.5, 'sentry', c); else burst(t.x, t.y, 10, 160, c); TR.drop(i); continue; } if (t.cd <= .08) { const e = nearest(t.x, t.y, 235 * Math.sqrt(s.a)); if (e) { t.a += angDiff(t.a, Math.atan2(e.y - t.y, e.x - t.x)) * .6; if (t.cd <= 0) { t.cd = .27 * S.cd; pb('dart', t.x + Math.cos(t.a) * 12, t.y + Math.sin(t.a) * 12, t.a, 560 * S.velo, 5, s.d, w.evo ? 2 : 1, .8, 'sentry', c); t.rc = 1; AU.play('turret', .13, rnd(.9, 1.1), pan(t.x)); } } } t.rc = (t.rc || 0) * Math.exp(-12 * dt); }
      if (w.evo) { w.tk = (w.tk || 0) - dt; if (w.tk <= 0) { w.tk = .18; const A = TR.a; for (let i = 0; i < A.length && i < 9; i++) { const a = A[i], b = A[(i + 1) % A.length]; if (a !== b && hyp(a.x - b.x, a.y - b.y) < 330) segHit(a.x, a.y, b.x, b.y, 7, e => { hurt(e, s.d * .6, 'sentry', 0, 0, true); e.sl = .3; }); } } }
    },
    missile(w, s, dt) { w.cd -= dt; if (w.cd <= 0 && nearest(P.x, P.y, 420)) { w.cd = s.c; const vol = () => { for (let i = 0; i < s.n; i++) later(i * .045, () => { if (P.dead) return; const b = pb('missile', P.x, P.y, P.rot + PI + rnd(-1.2, 1.2), rnd(120, 230), 6, s.d, 0, 3.2, 'missile', col('missile')); if (b) { b.ar = 40 * s.a; b.v = 430 * S.velo; } }); AU.play('missile', .3); }; fire(vol); if (w.evo) later(.35, vol); } },
    serpent(w, s, dt) {
      const n = w.evo ? 2 : 1, c = col('serpent'); if (!w.sn || w.sn.length !== n) w.sn = Array.from({ length: n }, (_, i) => ({ x: P.x, y: P.y, a: i * PI, h: [], tg: null, rt: 0 })); const segs = Math.floor(s.n / (w.evo ? 1.4 : 1)), gap = 12.5 * Math.sqrt(s.a);
      w.sn.forEach((q, i) => {
        q.rt -= dt; if (!q.tg || q.tg.dead || q.rt <= 0) { q.rt = rnd(.5, 1.1); q.tg = i ? pick(onScreen(-10)) : dense(300, 4); } let tx = P.x, ty = P.y; const far = hyp(q.x - P.x, q.y - P.y); if (q.tg && far < 420) { tx = q.tg.x; ty = q.tg.y; } if (far > 700) { q.x = P.x; q.y = P.y; q.h.length = 0; }
        q.a += clamp(angDiff(q.a, Math.atan2(ty - q.y, tx - q.x) + Math.sin(simT * 5 + i * 2) * .5), -6 * dt, 6 * dt); q.x += Math.cos(q.a) * s.s * dt; q.y += Math.sin(q.a) * s.s * dt; const h = q.h; if (!h.length || hyp(h[0] - q.x, h[1] - q.y) > 4) { h.unshift(q.x, q.y); const mx = Math.ceil((segs + 1) * gap / 4) * 2 + 4; if (h.length > mx) h.length = mx; }
        const R = 12 * s.a; for (let k = 0; k <= segs; k++) { const j = Math.min(h.length / 2 - 1, Math.round(k * gap / 4)) * 2; if (j < 0) break; const x = h[j], y = h[j + 1]; for (const e of near(x, y, R * (1 - k / segs * .4))) if (once(e, w, .36)) { hurt(e, s.d * (k ? .7 : 1.2), 'serpent', Math.cos(q.a) * 60, Math.sin(q.a) * 60); burst(e.x, e.y, 3, 170, c, 5, .3); } } GFX.force(q.x, q.y, 44, 22);
      });
    },
    mine(w, s, dt) { w.cd -= dt; if (w.cd <= 0) { w.cd = s.c; for (let i = 0; i < s.n; i++) { if (MN.a.length > 44) MN.drop(0); const m = MN.get(); if (!m) break; const a = rnd(TAU), R = i ? rnd(26, 60) : 6; m.x = P.x; m.y = P.y; m.tx = P.x + Math.cos(a) * R; m.ty = P.y + Math.sin(a) * R; m.t = 0; m.w = w; } } const c = col('mine'); for (let i = MN.a.length - 1; i >= 0; i--) { const m = MN.a[i]; m.t += dt; const k = Math.min(1, dt * 9); m.x += (m.tx - m.x) * k; m.y += (m.ty - m.y) * k; if (m.t > 16) { MN.drop(i); continue; } if (m.t > .45) { const e = nearest(m.x, m.y, 26 * Math.sqrt(s.a)); if (e) { const x = m.x, y = m.y; MN.drop(i); boom(x, y, 60 * s.a, s.d, 'mine', c); if (w.evo) for (let q = 0; q < 5; q++) later(.16 + q * .06, () => { const a = q / 5 * TAU, r = 66 * s.a; boom(x + Math.cos(a) * r, y + Math.sin(a) * r, 40 * s.a, s.d * .5, 'mine', RB[q % 6]); }); } } } },
    hole(w, s, dt) { w.cd -= dt; if (w.cd <= 0) { const e = dense(270, 9); if (!e) return; w.cd = s.c; const n = Math.max(1, Math.min(3, s.n)); for (let i = 0; i < n; i++) { const a = rnd(TAU), o = i ? 110 : 0; openHole(e.x + Math.cos(a) * o, e.y + Math.sin(a) * o, 80 * s.a, s.t, s.d, w.evo); } } },
    nova(w, s, dt) { w.cd -= dt; if (w.cd <= 0) { if (!nearest(P.x, P.y, 170 * s.a)) return; w.cd = s.c; fire(() => { for (let i = 0; i < s.n; i++) later(i * .24, () => { if (P.dead) return; wave(P.x, P.y, 122 * s.a, 420, s.d, 'nova', w.evo ? [colr(COL.org), C_GO, C_MAG][i % 3] : col('nova'), 230, true, w.evo ? s.d * .5 : 0); ringFx(P.x, P.y, 30, .2, WHITE); AU.play('nova', .4, 1 + i * .12); }); }); } },
    strike(w, s, dt) { w.cd -= dt; if (w.cd <= 0) { const v = onScreen(-14); if (!v.length) return; w.cd = s.c; const c = col('strike'), b = run.boss; for (let i = 0; i < s.n; i++) { const e = i === 0 ? dense(500, 6) || pick(v) : b && i % 2 && Math.abs(b.x - cam.x) < cam.w / 2 ? b : pick(v); later(i * .07, () => pillar(e.x + e.vx * .3 + rnd(-8, 8), e.y + e.vy * .3 + rnd(-8, 8), 46 * s.a, s.d, 'strike', c, .5, w.evo ? s.d * .5 : 0)); } } }
  };
  function openHole(x, y, r, t, d, evo, ult) { const h = HL.get(); if (!h) return; h.x = x; h.y = y; h.R = r; h.r = 4; h.t = h.life = t; h.d = d; h.k = 0; h.evo = evo; h.ult = ult; AU.play('hole', ult ? .9 : .4, ult ? .8 : 1); }
  function holes(dt) {
    for (let i = HL.a.length - 1; i >= 0; i--) {
      const h = HL.a[i]; h.t -= dt; const grow = h.evo ? 1 + .45 * (1 - h.t / h.life) : 1; h.r = lerp(h.r, h.R * grow, Math.min(1, dt * 6)); h.k -= dt; if (h.evo && !h.ult) { const e = nearest(h.x, h.y, 260); if (e) { const l = hyp(e.x - h.x, e.y - h.y) || 1; h.x += (e.x - h.x) / l * 34 * dt; h.y += (e.y - h.y) / l * 34 * dt; } }
      const rr = h.r * 1.75, tick = h.k <= 0; if (tick) h.k = .2; for (const e of near(h.x, h.y, rr)) { const dx = h.x - e.x, dy = h.y - e.y, l = hyp(dx, dy) || 1; if (!e.boss && !e.prop) { const f = Math.min(l, (h.ult ? 520 : 240) * (1.15 - l / rr * .7) * (e.elite ? .45 : 1) * dt); e.x += dx / l * f - dy / l * f * .45; e.y += dy / l * f + dx / l * f * .45; e.sl = .15; } if (tick && l < h.r + e.r) hurt(e, h.d * .11, h.ult ? 'ultimate' : 'hole', 0, 0, true); }
      for (const g of GM.a) if (!g.a && hyp(g.x - h.x, g.y - h.y) < rr) { g.x += (h.x - g.x) * dt * 1.6; g.y += (h.y - g.y) * dt * 1.6; } GFX.force(h.x, h.y, h.r * 2.1, -h.r * 26 * dt - 9); if (Math.random() < .7) { const a = rnd(TAU), q = h.r * rnd(1, 1.6); part(0, h.x + Math.cos(a) * q, h.y + Math.sin(a) * q, -Math.cos(a) * 190 - Math.sin(a) * 120, -Math.sin(a) * 190 + Math.cos(a) * 120, 6, .4, colr('#a88bff')); }
      if (h.t <= 0) { const x = h.x, y = h.y, R = h.r * 1.35; HL.drop(i); boom(x, y, R, h.d, h.ult ? 'ultimate' : 'hole', colr('#a88bff'), { kb: 320 }); GFX.ripple(x, y, h.ult ? 2.4 : .7); if (h.ult) { shake(1); GFX.fx.flash = .7; GFX.fx.fc = [.8, .7, 1]; AU.play('boomL', 1); clearBullets(); } }
    }
  }
  function strikes(dt) {
    for (let i = ST.a.length - 1; i >= 0; i--) { const s = ST.a[i]; s.t += dt; if (s.t < s.w) continue; ST.drop(i); beamFx(s.x, s.y - 620, s.x, s.y, s.c, Math.min(9, 2 + s.r * .13), .26); for (const e of near(s.x, s.y, s.r)) hurt(e, s.d, s.src, 0, 0); ringFx(s.x, s.y, s.r * 1.1, .32, s.c); flashFx(s.x, s.y, s.r * 1.25, .22, s.c, .7); burst(s.x, s.y, 9, 280, s.c, 6, .45); GFX.force(s.x, s.y, s.r * 2, 380); shake(.09); AU.play('strike', .32, rnd(.9, 1.15), pan(s.x)); if (s.burn) zone(s.x, s.y, s.r * .85, 2.2, s.burn, s.src, colr(COL.org)); }
  }
  /* sweeping ultimate beams */
  function ultBeams(dt) { for (let i = UB.a.length - 1; i >= 0; i--) { const u = UB.a[i]; u.t -= dt; if (u.t <= 0) { UB.drop(i); continue; } u.a += dt * .95; u.k -= dt; if (u.k <= 0) { u.k = .1; for (let j = 0; j < 6; j++) { const a = u.a + j / 6 * TAU; segHit(P.x, P.y, P.x + Math.cos(a) * 620, P.y + Math.sin(a) * 620, 17, e => { hurt(e, u.d, 'ultimate', Math.cos(a) * 60, Math.sin(a) * 60); if (Math.random() < .3) burst(e.x, e.y, 3, 220, RB[j], 6, .3); }); } clearBullets(150); shake(.1); } } }

  /* ---------- player projectiles ---------- */
  function bullets(dt) {
    for (let i = PB.a.length - 1; i >= 0; i--) {
      const b = PB.a[i]; b.t -= dt; if (b.t <= 0) { if (b.k === 'missile') boom(b.x, b.y, b.ar, b.d, b.src, b.c); PB.drop(i); continue; }
      if (b.k === 'missile' || b.k === 'hunter') { if (!b.tg || b.tg.dead) { b.tg = null; b.tc -= dt; if (b.tc <= 0) { b.tc = .08; const v = onScreen(20); b.tg = v.length ? (Math.random() < .55 ? nearest(b.x, b.y, 240) : null) || pick(v) : null; } } const age = b.life - b.t, sp = Math.min(b.v, 150 + age * 700); if (b.tg) b.a += clamp(angDiff(b.a, Math.atan2(b.tg.y - b.y, b.tg.x - b.x)), -(3 + age * 9) * dt, (3 + age * 9) * dt); b.vx = Math.cos(b.a) * sp; b.vy = Math.sin(b.a) * sp; b.sm -= dt; if (b.sm <= 0) { b.sm = .03; part(2, b.x - b.vx * .012, b.y - b.vy * .012, rnd(-10, 10), rnd(-10, 10), 4.5, .32, b.c, .7); } }
      else if (b.k === 'disc') { if (b.tg && b.tg.dead) b.tg = null; if (!b.tg && b.evo) { b.tc -= dt; if (b.tc <= 0) { b.tc = .1; b.tg = nearest(b.x, b.y, 320); } if (!b.tg) { b.a = Math.atan2(P.y - b.y, P.x - b.x) + .9; } } if (b.tg) b.a += clamp(angDiff(b.a, Math.atan2(b.tg.y - b.y, b.tg.x - b.x)), -13 * dt, 13 * dt); b.vx = Math.cos(b.a) * b.v; b.vy = Math.sin(b.a) * b.v; b.sm -= dt; if (b.sm <= 0) { b.sm = .035; part(2, b.x, b.y, 0, 0, b.r * .7, .22, b.c, .5); } }
      else if (b.k === 'moon') { b.vx *= Math.exp(-.7 * dt); b.vy *= Math.exp(-.7 * dt); }
      const ox = b.x, oy = b.y; b.x += b.vx * dt; b.y += b.vy * dt; if (hyp(b.x - P.x, b.y - P.y) > 700) { PB.drop(i); continue; }
      let gone = false; const mx = (ox + b.x) / 2, my = (oy + b.y) / 2, ext = hyp(b.x - ox, b.y - oy) / 2;
      for (const e of near(mx, my, b.r + ext)) {
        if (b.k === 'moon' || b.evo) { if (e.icd[18] > simT) continue; e.icd[18] = simT + (b.evo ? .22 : .35); } else if (e.id === b.last || e.id === b.last2) continue;
        b.last2 = b.last; b.last = e.id; if (b.k === 'missile') { boom(b.x, b.y, b.ar, b.d, b.src, b.c); gone = true; break; }
        const l = b.v || 1; hurt(e, b.d, b.src, b.vx / l * 90, b.vy / l * 90); burst(b.x, b.y, 3, 170, b.c, 4.5, .22);
        if (b.k === 'disc') { if (--b.p < 0) { gone = true; break; } let nx = null, bd = 1e9; for (const o of near(b.x, b.y, 230, NS)) { if (o === e || o.prop || o.dead || o.id === b.last2) continue; const q = hyp(o.x - b.x, o.y - b.y); if (q < bd) { bd = q; nx = o; } } b.tg = nx; if (nx) b.a = Math.atan2(nx.y - b.y, nx.x - b.x) + rnd(-.3, .3); AU.play('metal', .1, 1.8, pan(b.x)); break; }
        if (b.k !== 'moon' && --b.p < 0) { gone = true; break; }
      }
      if (gone) PB.drop(i);
    }
  }

  /* ---------- ultimates ---------- */
  function ult() {
    if (P.ult < 100 || P.dead || G.state !== 'play') return false; const m = run.t / 60, D = (130 + m * 95 + m * m * 9) * S.dmg, c = P.col; P.ult = 0; run.ultUses++; UI.ultName(HEROES[run.hero].ult); AU.play('ult', .9); AU.duck(.9); buzz([30, 40, 90]); shake(.8); GFX.ripple(P.x, P.y, 2); GFX.fx.flash = .5; GFX.fx.fc = c; GFX.fx.ab = 2; GFX.force(P.x, P.y, 420, 1100); ringFx(P.x, P.y, 220, .5, c); hitStop(.09);
    switch (run.hero) {
      case 'vesper': P.ultOn = .7; for (let i = 0; i < 3; i++) later(i * .2, () => { const w = wave(P.x, P.y, 640, 900, D * .6, 'ultimate', [C_CY, WHITE, C_MAG][i], 420); if (w) w.clr = true; GFX.ripple(P.x, P.y, 1.4); shake(.4); AU.play('boomL', .7, 1 + i * .1); }); break;
      case 'ronin': P.ultOn = 1.7; run.freeze = 1.55; for (let i = 0; i < 18; i++) later(.08 + i * .07, () => { const a = rnd(TAU), v = onScreen(), e = v.length ? pick(v) : P, L = 420, x = e.x, y = e.y; beamFx(x - Math.cos(a) * L, y - Math.sin(a) * L, x + Math.cos(a) * L, y + Math.sin(a) * L, i % 3 ? c : WHITE, 7, .5); segHit(x - Math.cos(a) * L, y - Math.sin(a) * L, x + Math.cos(a) * L, y + Math.sin(a) * L, 26, o => hurt(o, D * .34, 'ultimate')); AU.play('slash', .5, rnd(.9, 1.4)); shake(.1); }); later(1.5, () => { for (const e of onScreen(40)) { hurt(e, D * .8, 'ultimate'); burst(e.x, e.y, 6, 300, c, 7, .5); } clearBullets(); GFX.fx.flash = .7; GFX.fx.fc = WHITE; shake(.9); GFX.ripple(P.x, P.y, 2); AU.play('boomL', 1); AU.play('shine', .8); }); break;
      case 'volt': P.ultOn = .5; for (let i = 0; i < 42; i++) later(i * .062, () => { const v = onScreen(); if (!v.length || P.dead) return; const e = pick(v); pillar(e.x, e.y, 58, D * .42, 'ultimate', c, .01); bolt(e.x + rnd(-60, 60), e.y - 520, e.x, e.y, c, 6, .24); if (i % 5 === 0) { AU.play('thunder', .5, rnd(.9, 1.3)); GFX.fx.flash = Math.max(GFX.fx.flash, .22); GFX.fx.fc = c; } if (i % 3 === 0) chain(e.x, e.y, e, 5, D * .15, c, 'ultimate', false); }); clearBullets(260); break;
      case 'hive': P.ultOn = .5; clearBullets(200); for (let i = 0; i < 60; i++) later(i * .028, () => { if (P.dead) return; const b = pb('hunter', P.x, P.y, i * .7, 260, 7, D * .36, 5, 4, 'ultimate', c); if (b) b.v = 540; if (i % 6 === 0) AU.play('missile', .25, 1.4); }); break;
      case 'prism': { P.ultOn = 1; const u = UB.get(); if (u) { u.t = 4.2; u.a = P.face; u.d = D * .12; u.k = 0; } AU.play('rail', .8, .6); break; }
      case 'nullp': P.ultOn = 1; openHole(P.x + Math.cos(P.face) * 90, P.y + Math.sin(P.face) * 90, 170, 2.3, D * 1.6, false, true); break;
    } return true;
  }

  /* ---------- drawing ---------- */
  function under() { for (const h of HL.a) { GFX.glow(h.x, h.y, h.r * 2.1, colr('#7a5bff'), .5); GFX.hole(h.x, h.y, h.r * 1.35, colr('#a88bff'), 1); } for (const m of MN.a) { const on = m.t > .45, c = col('mine'); GFX.glow(m.x, m.y, 22, c, on ? .3 + .2 * Math.sin(m.t * 9) : .1); GFX.spr(SP.mine, m.x, m.y, 7.5, m.t * 2, c, on ? 1 : .5, .8); } for (const s of ST.a) { const k = s.t / s.w; if (s.w > .1) { GFX.spr(SP.reticle, s.x, s.y, s.r * (1.5 - .6 * k), k * 2, s.c, .35 + .5 * k); GFX.beam(s.x, s.y - 620, s.x, s.y, 1.2, s.c, .4 * k); } } }
  function draw(br) {
    const T = GFX.time;
    for (const w of run.weps) { const s = w.s, c = col(w.id); if (!s || P.dead) continue; switch (w.id) {
      case 'prism': if (w.L > 4) for (let i = 0; i < s.n; i++) { const a = w.ang + i / s.n * TAU, k = w.evo ? 1 : Math.min(1, w.on * 5), cx = Math.cos(a), cy = Math.sin(a), q = w.evo ? RB[(i + ((T * 2) | 0)) % 6] : c; GFX.beam(P.x + cx * 12, P.y + cy * 12, P.x + cx * w.L, P.y + cy * w.L, (w.evo ? 4.6 : 6) * Math.sqrt(s.a) * k, q, .85 * br, 1); GFX.dot(P.x + cx * w.L, P.y + cy * w.L, 15, q, .7); } break;
      case 'rail': if (w.ch > 0) { const k = 1 - w.ch / .28; GFX.beam(P.x, P.y, P.x + Math.cos(w.aim) * 700, P.y + Math.sin(w.aim) * 700, 1.2 + k, c, .5 * k); GFX.dot(P.x + Math.cos(P.rot) * 14, P.y + Math.sin(P.rot) * 14, 8 + 16 * k, c, .9); } break;
      case 'halo': if (w.g > .15) { const n = Math.min(s.n, 10), f = (R, sg, cc) => { GFX.ring(P.x, P.y, R, 1, cc, .16); for (let i = 0; i < n; i++) { const a = w.a * sg + i / n * TAU; GFX.slash(P.x, P.y, R + 9, a - .3 * sg, .34, .2, cc, .55 * w.g * br, sg); GFX.spr(SP.blade, P.x + Math.cos(a) * R, P.y + Math.sin(a) * R, 11 * s.a ** .5, a + PI / 2 * sg, cc, w.g, .7); } }; f(w.R, 1, C_GO); if (w.evo) f(w.R * 1.7, -.72, WHITE); } break;
      case 'comet': if (w.b) { w.b.forEach(b => { const n = 7; for (let i = 1; i < n; i++) { const t = i / n; GFX.spr(SP.serpS, lerp(P.x, b.x, t), lerp(P.y, b.y, t), 2.8, T, c, .7); } GFX.glow(b.x, b.y, 46 * s.a, c, .55 * br); GFX.spr(SP.comet, b.x, b.y, 14.5 * s.a, T * 5, c, 1, .7); }); if (w.b.length > 1) bz(w.b[0].x, w.b[0].y, w.b[1].x, w.b[1].y, C_CY, 2.4, .8); } break;
      case 'wasp': (w.dr || []).forEach(d => { GFX.glow(d.x, d.y, 15, c, .35); GFX.spr(SP.drone, d.x, d.y, 7, d.a, c, 1, .8, d.m > 0 ? .5 : 0); }); break;
      case 'serpent': (w.sn || []).forEach(q => { const h = q.h, segs = Math.floor(s.n / (w.evo ? 1.4 : 1)), gap = 12.5 * Math.sqrt(s.a), R = 12 * s.a; for (let k = segs; k > 0; k--) { const j = Math.min(h.length / 2 - 1, Math.round(k * gap / 4)) * 2; if (j < 2) continue; const a = Math.atan2(h[j - 1] - h[j + 1], h[j - 2] - h[j]), kk = 1 - k / segs * .6, cc = w.evo ? RB[(k + ((T * 8) | 0)) % 6] : c; GFX.glow(h[j], h[j + 1], R * 1.9 * kk, cc, .28 * br); GFX.spr(SP.serpS, h[j], h[j + 1], R * kk, a, cc, .95, .6); } GFX.glow(q.x, q.y, R * 3, c, .4 * br); GFX.spr(SP.serpH, q.x, q.y, R * 1.35, q.a, c, 1, .9); }); break;
    } }
    const sc = col('sentry'), sw = run.weps.find(w => w.id === 'sentry'); TR.a.forEach((t, i) => { const k = Math.min(1, t.age * 5, t.t * 3); GFX.glow(t.x, t.y, 36, sc, .3); GFX.spr(SP.turret, t.x, t.y, 12 * easeBack(k), T * .5, sc, 1, .9); GFX.spr(SP.gun, t.x - Math.cos(t.a) * 4 * (t.rc || 0), t.y - Math.sin(t.a) * 4 * (t.rc || 0), 11 * k, t.a, sc, 1, .9); GFX.ring(t.x, t.y, 17 * t.t / t.life + 2, .8, sc, .4); if (sw && sw.evo && i < 9) { const b = TR.a[(i + 1) % TR.a.length]; if (b !== t && hyp(b.x - t.x, b.y - t.y) < 330) GFX.beam(t.x, t.y, b.x, b.y, 4, sc, .7, 1); } });
    for (const b of PB.a) { const k = Math.min(1, b.t * 8), a = Math.atan2(b.vy, b.vx); switch (b.k) { case 'bolt': GFX.spr(SP.bolt, b.x, b.y, 12, a, b.c, k, 0, 0, .9); break; case 'dart': GFX.spr(SP.bolt, b.x, b.y, 7.5, a, b.c, k); break; case 'missile': GFX.spr(SP.missile, b.x, b.y, 7, b.a, b.c, 1, .5); break; case 'hunter': GFX.glow(b.x, b.y, 18, b.c, .4); GFX.spr(SP.drone, b.x, b.y, 8, b.a, b.c, 1, .6); break; case 'disc': GFX.glow(b.x, b.y, b.r * 2.4, b.c, .4 * br); GFX.spr(SP.disc, b.x, b.y, b.r * 1.15, T * 16, b.c, 1, .7); break; case 'moon': GFX.spr(SP.crescent, b.x, b.y, b.r * 1.3, a, b.c, Math.min(1, b.t * 3) * br); break; } }
    for (const u of UB.a) { const k = Math.min(1, u.t * 3, (4.2 - u.t) * 6); for (let j = 0; j < 6; j++) { const a = u.a + j / 6 * TAU; GFX.beam(P.x + Math.cos(a) * 16, P.y + Math.sin(a) * 16, P.x + Math.cos(a) * 620, P.y + Math.sin(a) * 620, 17 * k, RB[j], .9 * br, 1); } GFX.dot(P.x, P.y, 60 * k, WHITE, .5); }
  }
  function step(dt) { for (const w of run.weps) U[w.id](w, w.s, dt); holes(dt); strikes(dt); ultBeams(dt); if (run.fus.length) Fusion.step(dt); }
  function reset() { [TR, MN, HL, ST, UB].forEach(p => p.clear()); }
  return { calc, step, bullets, draw, under, ult, reset, x: { pb, chain, pillar, openHole } };
})();

/* ---------- upgrade choices ---------- */
const Up = {
  slots: () => 5 + (Save.d.tree.slot || 0) + run.fus.length, /* a fused pair takes one slot */
  get: id => run.weps.find(w => w.id === id),
  evoReady() { return run.weps.filter(w => !w.evo && w.lv >= WMAX && run.chips[WEAPONS[w.id].chip]); },
  pool() {
    const o = [], full = run.weps.length >= this.slots(), cf = Object.keys(run.chips).length >= 5;
    for (const id in WEAPONS) { if (run.banned[id]) continue; const w = this.get(id); if (w) { if (w.lv < WMAX) o.push({ k: 'w', id, lv: w.lv + 1, wt: 11 }); } else if (!full && weaponOpen(id)) o.push({ k: 'w', id, lv: 1, wt: run.weps.length < 3 ? 9 : 5 }); }
    for (const id in CHIPS) { if (run.banned[id]) continue; const l = run.chips[id] || 0; if (l ? l < CMAX : !cf) { const syn = run.weps.some(w => WEAPONS[w.id].chip === id && !w.evo); o.push({ k: 'c', id, lv: l + 1, wt: (l ? 7 : 4.5) * (syn && !l ? 2.1 : 1) }); } } return o;
  },
  roll(n) {
    const out = [], ev = this.evoReady(); for (const w of ev) if (out.length < n) out.push({ k: 'e', id: w.id }); const fu = Fusion.options(); if (fu.length && out.length < n) out.push(pick(fu)); let p = this.pool();
    while (out.length < n && p.length) { const c = wpick(p, x => x.wt); p = p.filter(x => x.id !== c.id); const mx = c.k === 'w' ? WMAX : CMAX; c.surge = c.lv < mx && c.lv > 1 && Math.random() < S.surge; out.push(c); }
    if (!out.length) out.push({ k: 'o', id: 'over' }, { k: 'o', id: 'coins' }, { k: 'o', id: 'heal' }); return out;
  },
  take(c) {
    if (c.k === 'f') Fusion.take(c); else if (c.k === 'e') { const w = this.get(c.id); w.evo = true; run.evosN++; Save.d.evos[c.id] = 1; ['b', 'sn', 'dr', 'ang'].forEach(k => delete w[k]); calc(); }
    else if (c.k === 'w') { const w = this.get(c.id), add = c.surge ? 2 : 1; if (w) w.lv = Math.min(WMAX, w.lv + add); else run.weps.push({ id: c.id, lv: 1, evo: false, cd: .3 }); Save.d.seenW[c.id] = 1; calc(); }
    else if (c.k === 'c') { run.chips[c.id] = Math.min(CMAX, (run.chips[c.id] || 0) + (c.surge ? 2 : 1)); calc(); }
    else if (c.id === 'over') { run.over++; calc(); } else if (c.id === 'coins') addLumen(20); else heal(P.max * .4);
  },
  info(c) {
    if (c.k === 'f') return Fusion.info(c);
    if (c.k === 'e') { const W = WEAPONS[c.id]; return { name: W.evo.name, tag: 'Evolution', col: COL.gold, ic: c.id, desc: W.evo.desc }; }
    if (c.k === 'w') { const W = WEAPONS[c.id]; let d = c.lv === 1 ? W.desc : modText(c.id, W.lv[c.lv - 2]); if (c.surge) d += ', ' + modText(c.id, W.lv[c.lv - 1]); return { name: W.name, tag: c.lv === 1 ? 'New ' + W.fam.toLowerCase() + ' weapon' : `Level ${c.lv - 1} to ${c.lv + (c.surge ? 1 : 0)}`, col: W.col, ic: c.id, desc: d, lv: c.lv + (c.surge ? 1 : 0), max: WMAX, pair: W.chip }; }
    if (c.k === 'c') { const C = CHIPS[c.id], ws = Object.keys(WEAPONS).filter(w => WEAPONS[w].chip === c.id); return { name: C.name, tag: c.lv === 1 ? 'New chip' : `Chip level ${c.lv - 1} to ${c.lv + (c.surge ? 1 : 0)}`, col: C.col, ic: c.id, desc: C.desc + (c.surge ? ', twice' : ''), lv: c.lv + (c.surge ? 1 : 0), max: CMAX, pairs: ws }; }
    return { over: { name: 'Limit Break', tag: 'Endless', col: COL.mag, ic: 'up', desc: '+3% damage for the rest of the run' }, coins: { name: 'Lumens', tag: 'Reward', col: COL.gold, ic: 'coin', desc: 'Take 20 lumens' }, heal: { name: 'Repair', tag: 'Reward', col: COL.lime, ic: 'heart', desc: 'Restore 40% health' } }[c.id];
  }
};
