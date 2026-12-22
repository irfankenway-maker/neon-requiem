'use strict';
/* Weapon fusion. Two evolved weapons merge into one slot: both keep firing, and together they gain a screen-filling signature.
   The signature is built from the two weapon families: one shapes the attack, the other decides what each hit does. 34 recipes. */
const FUS = {
  'Laser+Laser': ['Second Sunrise', 'Two lasers cross into a burning star.'], 'Laser+Lightning': ['Stormglass', 'Beams crack open and let the lightning out.'], 'Laser+Orbital': ['Crown of Daybreak', 'Rays fan out and call down pillars.'], 'Blade+Laser': ['Dawnsplitter', 'Light with an edge. It cuts the horizon.'], 'Drone+Laser': ['Choir of Lenses', 'Every beam hatches hunters.'], 'Laser+Turret': ['Lighthouse', 'Sweeping light that leaves the ground alight.'], 'Explosive+Laser': ['Glass Bombardment', 'Rays that end in detonations.'], 'Gravity+Laser': ['Bent Light', 'Beams curve space and drag the swarm in.'],
  'Lightning+Orbital': ['Thunder Halo', 'A ring of storms falls from orbit.'], 'Blade+Lightning': ['Kusanagi Circuit', 'Each cut finishes as a thunderbolt.'], 'Drone+Lightning': ['Locust Current', 'A living swarm made of voltage.'], 'Lightning+Turret': ['Grid Collapse', 'The whole block becomes one live wire.'], 'Explosive+Lightning': ['Overload', 'Struck enemies go off like bombs.'], 'Gravity+Lightning': ['Magnetar', 'A pulse that pulls, then burns.'],
  'Orbital+Orbital': ['Saturn Falls', 'The sky drops its rings on them.'], 'Blade+Orbital': ['Guillotine Moon', 'Falling light, then falling steel.'], 'Drone+Orbital': ['Star Nursery', 'Every impact gives birth to hunters.'], 'Orbital+Turret': ['Siege of Heaven', 'Pillars that stay standing.'], 'Explosive+Orbital': ['Judgement Carpet', 'A spiral of impacts across the block.'], 'Gravity+Orbital': ['Tidal Lock', 'Orbit decays. Everything meets in the middle.'],
  'Blade+Blade': ['Ten Thousand Petals', 'So many cuts they look like weather.'], 'Blade+Drone': ['Murder of Crows', 'Hunters with razors for wings.'], 'Blade+Turret': ['Execution Yard', 'Walls of blades close on the crowd.'], 'Blade+Explosive': ['Red Shrapnel', 'Cuts that explode a heartbeat later.'], 'Blade+Gravity': ['Falling Edge', 'It pulls them onto the blade.'],
  'Drone+Drone': ['Queen Eternal', 'The hive no longer needs you.'], 'Drone+Turret': ['Iron Nest', 'A fortress that breeds.'], 'Drone+Explosive': ['Kamikaze Choir', 'Hunters that sing on the way down.'], 'Drone+Gravity': ['Event Swarm', 'They orbit. They wait. They collapse.'],
  'Explosive+Turret': ['Scorched Bastion', 'Hold the line, then burn it.'], 'Gravity+Turret': ['Black Fortress', 'Walls nothing can cross, not even light.'],
  'Explosive+Explosive': ['The Last Argument', 'There is no second one.'], 'Explosive+Gravity': ['Implosion Waltz', 'In, two, three. Out, two, three.'], 'Gravity+Gravity': ['Heat Death', 'The end of the universe, rehearsed.']
};
const Fusion = (() => {
  const X = Weapons.x, key = (a, b) => [WEAPONS[a].fam, WEAPONS[b].fam].sort().join('+');
  const free = () => run.weps.filter(w => w.evo && !(run.fus || []).some(f => f.a === w.id || f.b === w.id));
  const of = id => (run.fus || []).find(f => f.a === id || f.b === id);
  function options() { const v = free(), o = []; for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) o.push({ k: 'f', id: 'f_' + v[i].id + '_' + v[j].id, a: v[i].id, b: v[j].id }); return o; }
  function take(c) { const k = key(c.a, c.b); run.fus.push({ a: c.a, b: c.b, k, cd: .4, n: 0 }); Save.d.fus[k] = 1; Save.d.st.fusions = (Save.d.st.fusions || 0) + 1; calc(); }
  function info(c) { const F = FUS[key(c.a, c.b)]; return { name: F[0], tag: 'Fusion: ' + WEAPONS[c.a].evo.name + ' and ' + WEAPONS[c.b].evo.name, col: '#ff7be5', ic: c.a, ic2: c.b, desc: F[1] + ' Frees a weapon slot.' }; }
  /* what each hit point sets off */
  const PAY = {
    Laser(x, y, d, c) { for (let i = 0; i < 2; i++) { const a = rnd(PI), u = Math.cos(a) * 95, v = Math.sin(a) * 95; beamFx(x - u, y - v, x + u, y + v, c, 5, .3); segHit(x - u, y - v, x + u, y + v, 9, e => hurt(e, d * .55, 'fusion', 0, 0, true)); } },
    Lightning(x, y, d, c) { const e = nearest(x, y, 150); if (e) X.chain(x, y, e, 4, d * .55, c, 'fusion', false); },
    Orbital(x, y, d, c) { X.pillar(x, y, 54, d * .85, 'fusion', c, .22); },
    Blade(x, y, d, c) { const a = rnd(TAU); slashFx(x, y, 78, a, 1.7, .5, c, .3); for (const e of near(x, y, 74)) hurt(e, d * .7, 'fusion', Math.cos(a) * 90, Math.sin(a) * 90, true); },
    Drone(x, y, d, c) { for (let i = 0; i < 2; i++) { const b = X.pb('hunter', x, y, rnd(TAU), 480, 7, d * .5, 2, 2.4, 'fusion', c); if (!b) return; } },
    Turret(x, y, d, c) { zone(x, y, 50, 2.6, d * .42, 'fusion', c); ringFx(x, y, 50, .4, c); },
    Explosive(x, y, d, c) { boom(x, y, 66, d * .8, 'fusion', c); },
    Gravity(x, y, d, c) { for (const e of near(x, y, 125)) if (!e.boss && !e.prop) { const l = hyp(x - e.x, y - e.y) || 1, q = Math.min(l, 60); e.x += (x - e.x) / l * q; e.y += (y - e.y) / l * q; e.sl = .5; } later(.12, () => { for (const e of near(x, y, 62)) hurt(e, d * .8, 'fusion', 0, 0, true); ringFx(x, y, 80, .35, c); GFX.force(x, y, 150, -420); }); }
  };
  /* the shape of the attack; every one reaches the whole screen */
  const CAST = {
    Laser(d, c, hit) { const o = rnd(TAU), n = 14; for (let i = 0; i < n; i++) later(i * .035, () => { const a = o + i / n * TAU, X1 = P.x + Math.cos(a) * 540, Y1 = P.y + Math.sin(a) * 540; beamFx(P.x, P.y, X1, Y1, i & 1 ? WHITE : c, 11, .4); let h = null; segHit(P.x, P.y, X1, Y1, 15, e => { if (!e.prop) h = h || e; hurt(e, d, 'fusion', Math.cos(a) * 80, Math.sin(a) * 80, true); }); if (h) hit(h.x, h.y); }); AU.play('railc', .5, 1.2); AU.play('rail', .6); },
    Lightning(d, c, hit) { const v = shuffle(onScreen(0).slice()).slice(0, 26); v.forEach((e, i) => later(i * .025, () => { if (e.dead) return; bolt(e.x + rnd(-70, 70), e.y - 620, e.x, e.y, c, 5, .25); flashFx(e.x, e.y, 60, .2, c); hurt(e, d, 'fusion', 0, 0, true); if (i % 3 === 0) hit(e.x, e.y); })); AU.play('thunder', .7); },
    Orbital(d, c, hit) { const o = rnd(TAU); for (let i = 0; i < 18; i++) later(.06 * i, () => { const a = o + i * 2.4, r = 40 + i * 14, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; X.pillar(x, y, 62, d, 'fusion', c, .18); if (i % 2) hit(x, y); }); },
    Blade(d, c, hit) { const o = rnd(TAU); for (let i = 0; i < 5; i++) later(i * .11, () => { const a = o + i * PI * .4, u = Math.cos(a), v = Math.sin(a), ox = P.x + rnd(-60, 60), oy = P.y + rnd(-60, 60); beamFx(ox - u * 560, oy - v * 560, ox + u * 560, oy + v * 560, i & 1 ? WHITE : c, 8, .28); slashFx(ox, oy, 230, a, 1.9, .3, c, .35, i & 1 ? -1 : 1); let k = 0; segHit(ox - u * 560, oy - v * 560, ox + u * 560, oy + v * 560, 24, e => { hurt(e, d, 'fusion', -v * 160, u * 160, true); if (!e.prop && k++ < 2) hit(e.x, e.y); }); AU.play('slash', .6, .7 + i * .1); }); },
    Drone(d, c, hit) { for (let i = 0; i < 22; i++) later(i * .03, () => { const b = X.pb('hunter', P.x, P.y, i / 22 * TAU, 560, 8, d * .8, 3, 3, 'fusion', c); if (b && i % 3 === 0) later(.7, () => PB.a.includes(b) && hit(b.x, b.y)); }); AU.play('drone', .6); },
    Turret(d, c, hit) { const n = 6, R = 190, x = P.x, y = P.y, o = rnd(TAU), pt = i => [x + Math.cos(o + i / n * TAU) * R, y + Math.sin(o + i / n * TAU) * R]; for (let i = 0; i < n; i++) { const [a, b] = pt(i), q = pt(i + 1); later(i * .06, () => hit(a, b)); zone(a, b, 13, 3, d * .9, 'fusion', c, q); } for (let t = 0; t < 6; t++) later(t * .5, () => { for (let i = 0; i < n; i++) { const [a, b] = pt(i), q = pt(i + 1); beamFx(a, b, q[0], q[1], c, 7, .5); } }); AU.play('turret', .6); },
    Explosive(d, c, hit) { const x = P.x, y = P.y; for (let k = 1; k <= 3; k++) later(k * .16, () => { const n = 5 + k * 2, o = rnd(TAU); for (let i = 0; i < n; i++) { const a = o + i / n * TAU, r = k * 82, X1 = x + Math.cos(a) * r, Y1 = y + Math.sin(a) * r; boom(X1, Y1, 62, d, 'fusion', c); if (i % 3 === 0) hit(X1, Y1); } }); },
    Gravity(d, c, hit) { GFX.force(P.x, P.y, 460, -1300); for (const e of onScreen(0)) if (!e.boss) { const l = hyp(P.x - e.x, P.y - e.y) || 1, q = Math.max(0, Math.min(70, l - 90)); e.kx += (P.x - e.x) / l * q * 6; e.ky += (P.y - e.y) / l * q * 6; } const v = shuffle(onScreen(0).slice()).slice(0, 5); later(.35, () => { v.forEach(e => hit(e.x, e.y)); wave(P.x, P.y, 430, 780, d * 1.3, 'fusion', c, 380); GFX.ripple(P.x, P.y, 1); }); AU.play('hole', .6); }
  };
  function step(dt) {
    for (const f of run.fus) {
      f.cd -= dt; if (f.cd > 0 || !nearest(P.x, P.y, 330)) continue; const A = Up.get(f.a), B = Up.get(f.b); if (!A || !B || !A.s) continue; f.cd = 5.4 * Math.max(.5, S.cd); const sw = f.n++ & 1, p = WEAPONS[sw ? f.b : f.a], q = WEAPONS[sw ? f.a : f.b], m = run.t / 60, d = (34 + m * 17 + m * m * 1.9) * S.dmg, c = colr(q.col); let left = 12;
      CAST[p.fam](d, colr(p.col), (x, y) => { if (left-- > 0) PAY[q.fam](x, y, d, c); }); ringFx(P.x, P.y, 120, .4, colr(p.col)); ringFx(P.x, P.y, 80, .4, c); GFX.fx.ab = Math.max(GFX.fx.ab, .5); shake(.16);
    }
  }
  function draw() { run.fus.forEach((f, i) => { const T = GFX.time, r = 21 + i * 6, a = T * (i & 1 ? -2 : 2), k = f.cd < .5 ? 1 : .55; for (const [id, o] of [[f.a, 0], [f.b, PI]]) { const x = P.x + Math.cos(a + o) * r, y = P.y + Math.sin(a + o) * r, c = colr(WEAPONS[id].col); GFX.dot(x, y, 7, c, k); GFX.light(x, y, 120, c, .4); } GFX.dash(P.x, P.y, r, .8, [1, .5, .9], .35 * k, 20, .2); }); }
  return { key, options, take, info, step, draw, free, of, CAST, PAY };
})();
