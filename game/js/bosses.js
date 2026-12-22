'use strict';
/* Boss set pieces: a sealed arena, an intro shot, phases that change the arena, and a slow-motion finisher. */
const BOSSES = {
  warden: { ep: 'Keeper of the first gate', q: 'No signal leaves this harbor.', ph: ['Lockdown', 'Riot protocol'] },
  ouro: { ep: 'The train that never arrives', q: 'All passengers are still on board.', ph: ['Express line', 'Derailed'] },
  crucible: { ep: 'Heart of the foundry', q: 'It melts down names to make machines.', ph: ['Meltdown', 'White heat'] },
  seraph: { ep: 'Choir of the data cathedral', q: 'Two voices. One prayer. No pauses.', ph: ['Vespers', 'Crossfire hymn'] },
  requiem: { ep: 'The end of the signal', q: 'It knows this song. It taught you.', ph: ['It remembers you', 'The last movement'] }
};
const Boss = (() => {
  const hpNow = () => { const b = run.boss, o = run.boss2; return o && b.twin ? (Math.max(0, b.dead ? 0 : b.hp) + Math.max(0, b.twin.dead ? 0 : b.twin.hp)) / (b.max + b.twin.max) : b.hp / b.max; };
  const arena = (x, y, R, c, k) => { run.arena = { x, y, R: R * 1.6, to: R, t: 0, c, k, die: 0 }; };
  function begin(e) {
    const mx = (P.x + e.x) / 2, my = (P.y + e.y) / 2; arena(mx, my, 340, e.c, 'boss'); run.bph = 0; run.bk = 5; World.clear(); clearBullets(); City.smash(mx, my, 120);
    run.cine = { k: 'in', t: 0, T: run.endless ? 1.5 : 2.7, x: e.twin ? e.x + 60 : e.x, y: e.y, z: 1.42 }; e.inv = 3; if (e.twin) e.twin.inv = 3; const B = BOSSES[e.type]; UI.cine('in', e.T.name, B.ep, B.q); AU.play('riser', .5);
  }
  /* returns how fast the world runs while the camera has the scene */
  function cine(rdt) {
    const c = run.cine; c.t += rdt; P.inv = Math.max(P.inv, .5);
    if (c.k === 'out') { c.x += (c.e.x - c.x) * .1; if (!c.b && c.t > c.T * .52) { c.b = 1; const x = c.x, y = c.y; shatter(c.e, 0, 0, 5); City.smash(x, y, 240); City.debris(x, y, c.e.c, 34, 420, 15); for (let i = 0; i < 3; i++) { ringFx(x, y, 220 + i * 130, .5 + i * .16, i & 1 ? WHITE : c.e.c); } flashFx(x, y, 420, .5, c.e.c); burst(x, y, 90, 700, c.e.c, 11, 1.1); GFX.ripple(x, y, 3); GFX.force(x, y, 520, 1900); GFX.fx.flash = .8; GFX.fx.fc = [1, .92, .96]; shake(1); AU.play('boomL', 1, .7); AU.play('glass', .8, .7); buzz([90, 40, 220]); UI.cine('kill', c.e.T.name, c.last ? 'The song ends here' : 'Silenced'); } }
    if (c.t >= c.T) { const k = c.k; run.cine = null; UI.cine(''); if (k === 'in') { if (run.boss) { UI.boss(run.boss.T.name); GFX.ripple(run.boss.x, run.boss.y, 1.8); GFX.force(run.boss.x, run.boss.y, 420, 1100); shake(.6); AU.play('boomL', .8); run.boss.inv = .2; if (run.boss.twin) run.boss.twin.inv = .2; } } P.inv = Math.max(P.inv, 1); return 1; }
    return c.k === 'in' ? .1 : c.b ? .34 : .07;
  }
  const skip = () => { if (run.cine && run.cine.k === 'in' && run.cine.t > .6) run.cine.t = run.cine.T; };
  function phase(e, p) {
    run.bph = p; run.bk = 2.2; const A = run.arena, B = BOSSES[e.type]; if (e.type !== 'requiem') { clearBullets(); HZ.clear(); World.clear(); e.inv = Math.max(e.inv, 1); if (e.twin) e.twin.inv = Math.max(e.twin.inv, 1); GFX.fx.flash = .5; GFX.fx.fc = e.c; shake(.8); slowmo(.7, .25); GFX.ripple(e.x, e.y, 2); GFX.force(e.x, e.y, 460, 1300); AU.play('boomL', .9); AU.play('warn', .4, 1.3); UI.phase(B.ph[p - 1], p + 1, e.T.col); }
    else UI.phase(B.ph[p - 1], p + 1, e.T.col);
    City.smash(e.x, e.y, 200); if (A) A.to = { warden: [300, 245], ouro: [320, 270], crucible: [320, 280], seraph: [310, 270], requiem: [330, 255] }[e.type][p - 1]; if (e.type === 'crucible' && p === 2) e.enr = true;
  }
  function step(dt) {
    const A = run.arena;
    if (A) {
      A.t += dt; A.R += (A.to - A.R) * (1 - Math.exp(-3 * dt)); if (A.die) { A.die -= dt; if (A.die <= 0) { run.arena = null; } }
      else if (!P.dead) { const dx = P.x - A.x, dy = P.y - A.y, l = hyp(dx, dy), m = A.R - 12; if (l > m) { P.x = A.x + dx / l * m; P.y = A.y + dy / l * m; if (Math.random() < .3) part(0, P.x + dx / l * 9, P.y + dy / l * 9, -dx / l * 160 + rnd(-90, 90), -dy / l * 160 + rnd(-90, 90), 5, .3, A.c); } }
    }
    const e = run.boss; if (!e || !A || run.cine) return; const f = hpNow(), p = f > .66 ? 0 : f > .33 ? 1 : 2; if (p > run.bph) phase(e, run.bph + 1);
    if (run.bph < 1) return; run.bk -= dt; if (run.bk > 0) return; const hot = run.bph === 2, a = rnd(TAU);
    if (e.type === 'warden') { const n = hot ? 3 : 2, s = Math.random() < .5 ? -1 : 1; for (let i = 0; i < n; i++) hazard({ x: A.x, y: A.y, ang: a + i / n * TAU, spin: s * (hot ? .62 : .48), warn: 1.3, life: 3.8, w: 8, d: 15, len: A.to, off: 34, c: [1, .5, .2] }); if (hot && (run.bn = (run.bn || 0) + 1) % 2 === 0) World.FIRE.tide(); run.bk = hot ? 6 : 7; }
    else if (e.type === 'ouro') { const g = rndi(0, 3) * PI / 2; World.FIRE.train({ x: P.x, y: P.y, ang: g, off: rnd(-30, 30), warn: 1.5 }); if (hot) World.FIRE.train({ x: A.x, y: A.y, ang: g + PI / 2, off: rnd(-160, 160), warn: 2 }); run.bk = hot ? 3.6 : 4.4; }
    else if (e.type === 'crucible') { const n = hot ? 6 : 4, o = a; for (let i = 0; i < n; i += 2) World.FIRE.sector({ x: A.x, y: A.y, r: A.to, ang: o + i / n * TAU, half: PI / n, warn: 1.5, life: 1.7 }); if (hot) for (let i = 1; i < n; i += 2) World.FIRE.sector({ x: A.x, y: A.y, r: A.to, ang: o + i / n * TAU, half: PI / n, warn: 4, life: 1.5 }); run.bk = hot ? 7 : 5.4; }
    else if (e.type === 'seraph') { const m = Math.ceil(A.to * 2 / 62); World.FIRE.choir({ a, n: m, x: P.x, y: P.y }); if (hot) later(.6, () => World.FIRE.choir({ a: a + PI / 2, n: m, x: P.x, y: P.y })); run.bk = hot ? 4.2 : 4.8; }
    else { if (!hot) { run.rm = ((run.rm ?? -1) + 1) % 4; setAct(run.rm, false); GFX.ripple(P.x, P.y, 1.4); World.fire(ACTS[run.rm].hz); later(2.6, () => run.boss === e && !e.dead && World.fire(ACTS[run.rm].hz)); run.bk = 7.5; } else { if (run.rm !== 9) { run.rm = 9; setAct(4); World.FIRE.rift({ x: A.x, y: A.y, life: 40 }); } World.fire(pick(['vents', 'choir', 'tide'])); run.bk = 5.4; } }
  }
  /* The Crucible: slams, pours, fans of slag and short flame arms */
  function crucible(e, dt, dx, dy, d, aim, rage) {
    e.ang += dt * (rage ? .8 : .45); if (e.mode === 1) { const k = clamp(e.sp1 / .8, 0, 1); e.sp1 += dt; e.vx = e.vy = 0; e.x = lerp(e.jx, e.tx, k * k); e.y = lerp(e.jy, e.ty, k * k); if (k >= 1) { e.mode = 0; radial(e.x, e.y, dense(rage ? 18 : 13), 105, 11, rnd(TAU)); boom(e.x, e.y, 70, 1, 'world', e.c); shake(.6); hitStop(.05); GFX.force(e.x, e.y, 320, 900); City.debris(e.x, e.y, e.c, 8, 260, 9); AU.play('boomL', .6); } return; }
    steer(e, P.x, P.y, d > 150 ? e.sp : 0, 1.4, dt);
    if (e.k <= 0) { const s = e.st++ % 4; if (s === 0) { e.tx = P.x + P.vx * .3; e.ty = P.y + P.vy * .3; hazard({ k: 'blast', x: e.tx, y: e.ty, len: 92, warn: 1.15, life: .1, d: 18, done: false }); later(.35, () => { if (e.dead) return; e.mode = 1; e.sp1 = 0; e.jx = e.x; e.jy = e.y; }); AU.play('arm', .6, .7); e.k = 2.7; } else if (s === 1) { World.FIRE.vents(rage ? 8 : 6); e.k = 2.8; } else if (s === 2) { const n = dense(rage ? 7 : 5); for (let j = 0; j < (rage ? 3 : 2); j++) later(j * .45, () => { if (e.dead) return; const q = Math.atan2(P.y - e.y, P.x - e.x); for (let i = 0; i < n; i++) shot(e.x, e.y, q + (i - (n - 1) / 2) * .22, 108 + j * 10, 10, 0, 9); AU.play('ebul', .5, .7); }); e.k = 2.6; } else { const n = 3, o = aim + PI / 3, sp = Math.random() < .5 ? -1.05 : 1.05; for (let i = 0; i < n; i++) hazard({ own: e, ang: o + i / n * TAU, spin: sp, warn: 1, life: 2.6, w: 13, d: 14, len: 235, off: 42, c: [1, .45, .1] }); AU.play('railc', .6, .5); e.k = 4; } }
  }
  function end(e, last) { const c = run.cine = { k: 'out', t: 0, T: 2.1, x: e.x, y: e.y, z: 1.5, e, last }; UI.cine('out'); if (run.arena) { run.arena.die = 1.2; const A = run.arena; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; City.debris(A.x + Math.cos(a) * A.R, A.y + Math.sin(a) * A.R, A.c, 2, 150, 7); } } World.clear(); return c; }
  function draw() {
    const A = run.arena; if (!A) return; const k = A.die ? clamp(A.die / 1.2, 0, 1) : clamp(A.t * 1.5, 0, 1), n = 26, b = GFX.fx.beat; GFX.ring(A.x, A.y, A.R, 2.6 + b, A.c, .9 * k, .02); GFX.dash(A.x, A.y, A.R + 13, 1.4, A.c, .6 * k, 60, .04); GFX.dash(A.x, A.y, A.R - 9, .9, WHITE, .25 * k, 90, -.03);
    for (let i = 0; i < n; i++) { const a = i / n * TAU + A.t * .02, x = A.x + Math.cos(a) * (A.R + 14), y = A.y + Math.sin(a) * (A.R + 14); if (GFX.seen(x, y, 90)) { City.box(x, y, 6, 11, .02, (-.13 - (i & 1 ? .05 : 0) - b * .02) * k, a, i / n, A.c, 6); if (i % 3 === 0) GFX.light(x, y, 170, A.c, .8 * k); } }
  }
  return { begin, cine, skip, step, crucible, end, draw, arena, get hp() { return hpNow(); } };
})();
