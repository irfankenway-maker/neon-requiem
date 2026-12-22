'use strict';
/* Living districts: moving hazards, breakable scenery and one signature enemy each.
   Hazards here hurt the swarm as well as the player, so good positioning turns them into a weapon. */
const World = (() => {
  const W = []; let T = 0; const RED = [1, .16, .2], SEA = [.25, .85, 1];
  const crush = m => m * hpMul();
  const each = (x, y, r, f) => { for (const e of near(x, y, r)) if (!e.prop) f(e); };
  const once = (e, t) => { if (e.icd[19] > simT) return false; e.icd[19] = simT + t; return true; };
  function add(o) { if (W.length < 46) W.push(Object.assign({ t: 0, warn: 1.2, life: .2, d: 14 }, o)); return o; }
  /* ---------- the hazards ---------- */
  const FIRE = {
    tide() { add({ k: 'tide', x: P.x, y: P.y, ang: rndi(0, 7) * PI / 4, warn: 1.7, life: 4, w: 74 }); AU.play('riser', .35, .7); },
    train(o = {}) { const ang = o.ang ?? rndi(0, 3) * PI / 2, off = o.off ?? rnd(-46, 46); add({ k: 'train', x: (o.x ?? P.x + P.vx * .5) - Math.sin(ang) * off, y: (o.y ?? P.y + P.vy * .5) + Math.cos(ang) * off, ang, warn: o.warn ?? 1.7, life: 2, d: 19, n: 5, cars: 5 }); AU.play('warn', .3, 1.8); },
    vents(n = 5) { for (let i = 0; i < n; i++) { const a = rnd(TAU), r = i ? rnd(60, 210) : 0; add({ k: 'vent', x: P.x + P.vx * .5 + Math.cos(a) * r, y: P.y + P.vy * .5 + Math.sin(a) * r, r: 46, warn: 1.3 + i * .16, life: .3, d: 15 }); } AU.play('arm', .5, .6); },
    choir(o = {}) { const a = o.a ?? rnd(PI), m = o.n || 9, cx = o.x ?? P.x + P.vx * .6, cy = o.y ?? P.y + P.vy * .6, g = o.g || 62; for (let i = 0; i < m; i++) { const q = (i - (m - 1) / 2) * g; add({ k: 'pillar', x: cx + Math.cos(a) * q, y: cy + Math.sin(a) * q, r: 34, warn: 1.05 + i * .11, life: .25, d: 14, i }); } AU.play('shine', .4, .8); },
    rift(o = {}) { const a = rnd(TAU); add({ k: 'rift', x: o.x ?? P.x + Math.cos(a) * 130, y: o.y ?? P.y + Math.sin(a) * 130, r: 26, warn: 1.2, life: o.life || 6, d: 14 }); AU.play('hole', .5, .8); },
    sector(o) { add(Object.assign({ k: 'sector', half: PI / 4, warn: 1.5, life: 1.6, d: 10 }, o)); }
  };
  const fire = k => { if (k === 'mix') k = pick(['rift', 'rift', 'tide', 'vents', 'choir', 'train']); FIRE[k](); };
  const inSec = (h, x, y) => hyp(x - h.x, y - h.y) < h.r && Math.abs(angDiff(h.ang, Math.atan2(y - h.y, x - h.x))) < h.half;
  function step(dt) {
    T += dt; const act = ACTS[run.act];
    if (!run.boss && run.warnT <= 0 && !run.cine && !(run.mapT > 0) && run.rt > 24 && (!run.node || run.node.k !== 'elite')) { run.hzT = (run.hzT ?? 6) - dt * (run.node && run.node.k === 'gauntlet' ? 5.5 : 1); if (run.hzT <= 0) { run.hzT = Math.max(8.5, 14 - run.bossI) * rnd(.85, 1.15); fire(act.hz); } }
    for (let i = W.length - 1; i >= 0; i--) {
      const h = W[i]; if (!h) continue; /* a kill can end a boss phase and clear this list mid-loop */ h.t += dt; const on = h.t - h.warn; if (on > h.life) { W[i] = W[W.length - 1]; W.pop(); continue; } if (on < 0) continue;
      const c = Math.cos(h.ang || 0), s = Math.sin(h.ang || 0);
      if (h.k === 'tide') {
        h.s = -640 + 320 * on; const inB = (x, y) => Math.abs((x - h.x) * c + (y - h.y) * s - h.s) < h.w; if (!h.snd) { h.snd = 1; AU.play('whoosh', .6, .5); }
        if (inB(P.x, P.y) && P.dashT <= 0) { P.x += c * 165 * dt; P.y += s * 165 * dt; }
        for (const e of E.a) if (!e.dead && !e.boss && !e.prop && inB(e.x, e.y)) { e.x += c * 215 * dt; e.y += s * 215 * dt; e.sl = .2; if (once(e, 3)) hurt(e, crush(9), 'world', c * 90, s * 90, true); }
        for (const b of EB.a) if (inB(b.x, b.y)) { b.vx += c * 300 * dt; b.vy += s * 300 * dt; }
        for (let q = 0; q < 3; q++) { const u = rnd(-500, 500), f = h.s + h.w * rnd(.6, 1); part(2, h.x + c * f - s * u, h.y + s * f + c * u, c * 160 + rnd(-40, 40), s * 160 + rnd(-40, 40), rnd(3, 8), .6, Math.random() < .3 ? WHITE : SEA, .8); }
      } else if (h.k === 'train') {
        h.s = -1050 + 1300 * on; const tail = h.s - h.cars * 94; if (!h.snd) { h.snd = 1; AU.play('whoosh', .8, .45); } if (h.s > -700 && h.s < 300) shake(.03);
        const at = (x, y, r) => { const u = (x - h.x) * c + (y - h.y) * s, v = -(x - h.x) * s + (y - h.y) * c; return u < h.s + r && u > tail - r && Math.abs(v) < 17 + r; };
        if (at(P.x, P.y, P.r * .6)) { if (hitPlayer(h.d)) { P.x += -s * 30; P.y += c * 30; } }
        each(h.x + c * (h.s - 235), h.y + s * (h.s - 235), 300, e => { if (at(e.x, e.y, e.r * .8) && once(e, .5)) { hurt(e, e.boss ? crush(26) : crush(110), 'world', c * 620, s * 620, true); burst(e.x, e.y, 6, 300, C_GO, 6, .4); } });
        if (Math.random() < .5) part(0, h.x + c * h.s + rnd(-14, 14), h.y + s * h.s + rnd(-14, 14), -c * 200 + rnd(-160, 160), -s * 200 + rnd(-160, 160), 6, .4, C_GO);
      } else if (h.k === 'vent' || h.k === 'pillar') {
        if (!h.done) {
          h.done = true; const v = h.k === 'vent', col = v ? colr(COL.org) : GFX.pal.a.map(q => .35 + q * .65); if (hyp(P.x - h.x, P.y - h.y) < h.r + 2) hitPlayer(h.d); each(h.x, h.y, h.r * 1.15, e => hurt(e, crush(v ? 34 : 26), 'world', 0, 0, true));
          ringFx(h.x, h.y, h.r * 1.2, .35, col); flashFx(h.x, h.y, h.r * 1.8, .4, col); GFX.force(h.x, h.y, h.r * 2.2, 360); if (v) { burst(h.x, h.y, 22, 330, col, 8, .8); zone(h.x, h.y, h.r * .8, 2.4, crush(16), 'world', col); AU.play('boom', .4, .8, pan(h.x)); City.debris(h.x, h.y, col, 4, 150, 4); } else { beamFx(h.x, h.y - 700, h.x, h.y, col, 9, .4); burst(h.x, h.y, 10, 220, WHITE, 5, .4); AU.play('strike', .25, .7 + h.i * .09, pan(h.x)); } shake(.08);
        }
      } else if (h.k === 'rift') {
        const f = Math.min(1, on * 2, (h.life - on) * 2), pull = (o, k) => { const dx = h.x - o.x, dy = h.y - o.y, l = hyp(dx, dy) || 1; if (l < 260) { const q = k * f * (1 - l / 280) * dt; o.x += dx / l * q; o.y += dy / l * q; } return l; };
        h.f = f; if (P.dashT <= 0 && pull(P, 105) < h.r) hitPlayer(h.d); for (const e of near(h.x, h.y, 260)) if (!e.boss && !e.prop) { if (pull(e, 150) < h.r + 6 && once(e, .4)) hurt(e, crush(20), 'world', 0, 0, true); } for (const b of EB.a) pull(b, 90); GFX.force(h.x, h.y, 150, -500 * dt - 6);
        if (Math.random() < .6) { const a = rnd(TAU), r = rnd(50, 150); part(0, h.x + Math.cos(a) * r, h.y + Math.sin(a) * r, -Math.cos(a) * 170 - Math.sin(a) * 120, -Math.sin(a) * 170 + Math.cos(a) * 120, 6, .5, RED); }
      } else if (h.k === 'sector') {
        if (!h.done) { h.done = true; AU.play('boom', .5, .6); shake(.2); GFX.force(h.x + c * h.r * .5, h.y + s * h.r * .5, h.r * .7, 300); } if (inSec(h, P.x, P.y)) hitPlayer(h.d); h.g = (h.g || 0) - dt; if (h.g <= 0) { h.g = .3; each(h.x, h.y, h.r, e => { if (!e.boss && inSec(h, e.x, e.y)) hurt(e, crush(9), 'world', 0, 0, true); }); }
        for (let q = 0; q < 2; q++) { const a = h.ang + rnd(-h.half, h.half), r = h.r * Math.sqrt(Math.random()); part(2, h.x + Math.cos(a) * r, h.y + Math.sin(a) * r, rnd(-20, 20), rnd(-90, -30), rnd(4, 9), .6, colr(COL.org), .8); }
      }
    }
    scenery(dt);
  }
  /* ---------- breakable scenery ---------- */
  const SCEN = [{ c: [.15, .65, .85], alt: [.95, .35, .15], w: 20, h: 10, z: .055 }, { c: [.55, .3, 1], w: 5, h: 5, z: .16 }, { c: [1, .42, .1], w: 11, h: 11, z: .08 }, { c: [1, .78, .35], w: 8, h: 8, z: .14 }, { c: [1, .2, .3], w: 9, h: 6, z: .17 }];
  let scT = 0;
  function scenery(dt) { scT -= dt; if (scT > 0) return; scT = 1.1; let m = 0; for (const e of E.a) if (e.scen && !e.dead) m++; if (m < 9 && E.a.length < 370) for (let i = m; i < 9; i++) spawnScen(run.rt < 1.5); }
  function spawnScen(any) { const a = rnd(TAU), d = any ? rnd(110, 520) : rnd(cam.h * .56, cam.h * .85), x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d, e = E.get(); if (!e) return; const s = run.act, h = 20 * Math.pow(hpMul(), .8); Object.assign(e, { id: uid++, type: 'scen', T: ENEMIES.mote, prop: true, scen: 1 + s, x, y, vx: 0, vy: 0, hp: h, max: h, r: 13, dead: false, inv: 0, t: rnd(9), flash: 0, kx: 0, ky: 0, kb: 0, c: s === 0 && Math.random() < .5 ? SCEN[0].alt : SCEN[s].c, boss: false, elite: null, host: null, hid: false, wardT: 0, sh: 0, frz: 0, burn: 0, lead: null, ang: s === 0 ? rndi(0, 1) * PI / 2 + rnd(-.2, .2) : rnd(TAU) }); }
  function breakScen(e) {
    if (e.dead) return; e.dead = true; const s = e.scen - 1, x = e.x, y = e.y; Save.d.st.wrecks = (Save.d.st.wrecks || 0) + 1; City.debris(x, y, e.c, 9, 230, 7); burst(x, y, 12, 260, e.c, 6, .5); flashFx(x, y, 60, .25, e.c); AU.play(s === 3 ? 'glass' : 'metal', .4, .8, pan(x)); GFX.force(x, y, 90, 220); shake(.06);
    if (s === 0) { for (let i = 0; i < 4; i++) gem(x, y, 1 + Math.floor(run.t / 80)); if (Math.random() < .3) drop(x, y, 'lumen'); }
    else if (s === 1) { let k = 0; each(x, y, 170, t => { if (k++ < 6) { bolt(x, y, t.x, t.y, colr(COL.blue), 3, .25); hurt(t, crush(26), 'world', 0, 0, true); } }); AU.play('zap', .4); }
    else if (s === 2) later(.07, () => boom(x, y, 104, crush(48), 'world', colr(COL.org)));
    else if (s === 3) { ringFx(x, y, 170, .6, C_GO); each(x, y, 170, t => { if (!t.boss) t.frz = Math.max(t.frz, 1.6); }); }
    else { clearBullets(190, x, y); ringFx(x, y, 190, .5, e.c); for (let i = 0; i < 5; i++) gem(x, y, 6); }
  }
  /* ---------- signature enemies ---------- */
  function think(e, dt, dx, dy, d) {
    const sp = e.sp;
    if (e.type === 'skiff') { if (e.st === 0) { e.da = Math.atan2(dy, dx) + rnd(-.2, .2); e.st = 1; e.t = 0; } const w = Math.atan2(dy, dx), far = Math.cos(w - e.da) < 0 && d > 170; if (far || e.t > 4) { e.da += clamp(angDiff(e.da, w), -2.6 * dt, 2.6 * dt); if (Math.abs(angDiff(e.da, w)) < .1) e.t = 0; } e.vx = Math.cos(e.da) * sp; e.vy = Math.sin(e.da) * sp; e.ang = e.da; if (Math.random() < .35) part(2, e.x - Math.cos(e.da) * 12, e.y - Math.sin(e.da) * 12, 0, 0, 5, .5, SEA, .4); return true; }
    if (e.type === 'courier') { const s = e.id & 1 ? 1 : -1, a = Math.atan2(-dy, -dx) + s * .7; steer(e, P.x + Math.cos(a) * 175, P.y + Math.sin(a) * 175, sp, 4, dt); e.k -= dt; if (e.k <= 0 && d < 330) { e.k = .85; const b = shot(e.x, e.y, 0, 0, e.d, 0, 5.5); if (b) b.life = 3.2; } e.ang += angDiff(e.ang, Math.atan2(e.vy, e.vx)) * Math.min(1, dt * 9); return true; }
    if (e.type === 'acolyte') { const w = d < 170 ? -1 : d > 240 ? 1 : 0; steer(e, e.x + dx * w + dy * .5, e.y + dy * w - dx * .5, sp, 3, dt); e.ang = Math.atan2(dy, dx); e.k = clamp((e.t - 2.8) / .8, 0, 1); if (e.t > 3.6 && d < 380) { e.t = rnd(.8); add({ k: 'pillar', x: P.x + P.vx * .35, y: P.y + P.vy * .35, r: 36, warn: 1, life: .25, d: e.d, i: 3 }); AU.play('shine', .2, 1.2, pan(e.x)); } return true; }
    if (e.type === 'echo') { if (e.st === 1) { e.k -= dt; e.vx = Math.cos(e.da) * 560; e.vy = Math.sin(e.da) * 560; part(5, e.x, e.y, 0, 0, 12, .25, RED, .6, 0); const p = PT.a[PT.a.length - 1]; if (p) p.rot = e.ang; if (e.k <= 0) { e.st = 0; e.t = 0; } return true; } steer(e, P.x + Math.cos(e.id) * 60, P.y + Math.sin(e.id) * 60, sp, 4, dt); e.ang += angDiff(e.ang, Math.atan2(dy, dx)) * Math.min(1, dt * 8); return true; }
    return false; /* slag walks like any heavy */
  }
  function onDash() { let k = 0; for (const e of near(P.x, P.y, 330)) if (e.type === 'echo' && e.st === 0 && k++ < 5) { e.st = 1; e.k = .24; e.da = Math.atan2(P.y - e.y, P.x - e.x) + rnd(-.3, .3); } }
  function onDie(e) { if (e.type === 'slag') add({ k: 'vent', x: e.x, y: e.y, r: 44, warn: .85, life: .3, d: 14 }); }
  /* ---------- drawing ---------- */
  function under() {
    for (const h of W) {
      const on = h.t - h.warn, k = clamp(h.t / h.warn, 0, 1), c = Math.cos(h.ang || 0), s = Math.sin(h.ang || 0), pulse = .6 + .4 * Math.sin(h.t * 16);
      if (h.k === 'tide') { if (on < 0) { for (let i = -2; i <= 2; i++) for (let j = 0; j < 3; j++) { const u = i * 74, v = -90 + j * 60 + (h.t * 90 % 60); GFX.spr(SP.arrow, P.x + c * v - s * u, P.y + s * v + c * u, 10, h.ang, SEA, .75 * k * (j === 1 ? 1 : .5)); } } else { for (let i = 0; i < 7; i++) { const f = h.s + h.w * (1 - i * .3), q = 1 - i / 7, w = Math.sin(T * 5 + i) * 6; GFX.beam(h.x + c * (f + w) + s * 700, h.y + s * (f + w) - c * 700, h.x + c * (f - w) - s * 700, h.y + s * (f - w) + c * 700, (i ? 3 : 7) + q * 5, i ? SEA : [.5, .95, 1], (i ? .16 : .42) * q, 1); } GFX.light(P.x + c * (h.s - ((P.x - h.x) * c + (P.y - h.y) * s)), P.y + s * (h.s - ((P.x - h.x) * c + (P.y - h.y) * s)), 380, SEA, 1.3); } }
      else if (h.k === 'train') { const a = on < 0 ? k : Math.min(1, (h.life - on) * 2); for (const o of [-13, 13]) GFX.beam(h.x - c * 900 - s * o, h.y - s * 900 + c * o, h.x + c * 900 - s * o, h.y + s * 900 + c * o, 1.6, on < 0 ? RED : C_GO, (.35 + .4 * k * pulse) * a); if (on < 0) for (let i = -6; i <= 6; i++) GFX.spr(SP.arrow, h.x + c * (i * 90 + h.t * 260 % 90), h.y + s * (i * 90 + h.t * 260 % 90), 9, h.ang, RED, .8 * k); else { for (let i = 0; i < h.cars; i++) { const u = h.s - 47 - i * 94; City.box(h.x + c * u, h.y + s * u, 43, 16, .01, -.075, h.ang, i, i ? [.5, .35, 1] : [1, .7, .3], 7); GFX.shade(h.x + c * u, h.y + s * u, 60, .5); } GFX.light(h.x + c * h.s, h.y + s * h.s, 420, C_GO, 2); GFX.light(h.x + c * (h.s - 250), h.y + s * (h.s - 250), 300, [.6, .4, 1], 1); GFX.beam(h.x + c * h.s, h.y + s * h.s, h.x + c * (h.s + 260), h.y + s * (h.s + 260), 11, [1, .9, .6], .4); } }
      else if (h.k === 'vent' || h.k === 'pillar') { if (on < 0) { const v = h.k === 'vent'; GFX.ring(h.x, h.y, h.r, 1.7, RED, .9, .1); GFX.ring(h.x, h.y, h.r * k, 1.3, v ? C_GO : WHITE, .8, .22 * k); if (!v) GFX.beam(h.x, h.y - 700, h.x, h.y, 1.4, RED, .35 * k); GFX.light(h.x, h.y, 130, v ? [1, .4, .1] : GFX.pal.a, k * .9); } else GFX.light(h.x, h.y, 260, h.k === 'vent' ? [1, .45, .1] : [1, .9, .6], 1.8 * (1 - on / h.life)); }
      else if (h.k === 'rift') { if (on < 0) { GFX.dash(h.x, h.y, 60 * (1.5 - .5 * k), 1.6, RED, .9, 12, .3); } else { GFX.glow(h.x, h.y, 190 * h.f, RED, .22); GFX.hole(h.x, h.y, 58 * h.f, RED, 1); GFX.dash(h.x, h.y, 255 * h.f, 1, RED, .35, 40, -.05); GFX.light(h.x, h.y, 330, RED, 1.2 * h.f); } }
      else if (h.k === 'sector') { const m = 7; for (let i = 0; i <= m; i++) { const a = h.ang - h.half + 2 * h.half * i / m, e = i === 0 || i === m; GFX.beam(h.x, h.y, h.x + Math.cos(a) * h.r, h.y + Math.sin(a) * h.r, on < 0 ? (e ? 1.8 : .8) : 16, on < 0 ? RED : [1, .42, .08], on < 0 ? (e ? .9 : .3) * (.4 + .6 * k) * pulse : .34 * Math.min(1, (h.life - on) * 4), 1); } GFX.light(h.x + c * h.r * .6, h.y + s * h.r * .6, h.r, [1, .4, .1], on < 0 ? k * .7 : 1.9); }
    }
  }
  function drawScen(e) { const s = e.scen - 1, q = SCEN[s], sway = e.hp < e.max ? Math.sin(e.t * 50) * e.flash * .1 : 0, c = e.flash > .05 ? [1, 1, 1] : e.c; City.box(e.x, e.y, q.w, q.h, .012, -q.z, e.ang + sway, e.id % 17 / 17, c, 6); if (s === 0) City.box(e.x, e.y, q.w * .5, q.h * .8, -q.z, -q.z - .03, e.ang + sway + .4, .3, e.c, 6); if (s === 1) City.box(e.x, e.y, 15, 3, -q.z, -q.z - .015, e.ang + e.t * .4, .3, [.2, .9, 1], 6); if (s === 3) City.box(e.x, e.y, 13, 13, .01, -.02, e.ang + .78, .1, e.c, 6); GFX.shade(e.x, e.y, q.w * 2.1, .6); GFX.light(e.x, e.y, 110, e.c, .55); if (e.flash > 0) e.flash = Math.max(0, e.flash - .06); }
  /* how dangerous a spot will be, for the test pilot */
  const danger = (x, y, t) => { let s = 0; for (const h of W) { const on = h.t + t - h.warn; if (h.k === 'vent' || h.k === 'pillar') { if (on > -.9 && !h.done && hyp(x - h.x, y - h.y) < h.r + 12) s += 3; } else if (h.k === 'train') { const v = Math.abs(-(x - h.x) * Math.sin(h.ang) + (y - h.y) * Math.cos(h.ang)); if (on > -1 && on < 1.7 && v < 34) s += 4; } else if (h.k === 'rift') { if (on > -.5 && hyp(x - h.x, y - h.y) < 80) s += 3; } else if (h.k === 'sector' && on > -1 && on < h.life && inSec(h, x, y)) s += 3; } return s; };
  return { step, under, think, onDash, onDie, breakScen, drawScen, danger, fire, FIRE, reset() { W.length = 0; scT = 0; }, clear() { W.length = 0; }, get list() { return W; } };
})();
