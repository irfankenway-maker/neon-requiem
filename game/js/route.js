'use strict';
/* The road between districts. After every boss but the last: one stop on the first row, one on the second, then pick the next district.
   Lanes connect to their neighbours, so the first choice limits the second. Everything rolled here is stored on the run, so reloading cannot reroll it. */
const NODES = {
  elite: { n: 'Elite pack', ic: 'skull', col: '#ff5a6e', d: 'Three elites hunt you at once. Win a relic.', risk: 1 },
  horde: { n: 'Horde', ic: 'flag', col: '#ffb04d', d: 'Survive 20 seconds of the thickest swarm. Win a data cache.', risk: 1 },
  gauntlet: { n: 'Live wire', ic: 'bolt', col: '#ff8a3d', d: 'Outlast 16 seconds of this district at full force. Win lumens and a level.', risk: 1 },
  short: { n: 'Shortcut', ic: 'up', col: '#ff3df0', d: 'Take a relic now and skip the next stop. The next district is 22% tougher.', risk: 2 },
  vault: { n: 'Vault', ic: 'lock', col: '#ffd84d', d: 'Pay with health: lose 35% of what you have, gain two levels.', risk: 1 },
  shop: { n: 'Night market', ic: 'coin', col: '#ffd84d', d: 'Spend the lumens you earned this run.' },
  event: { n: 'Unknown signal', ic: 'star', col: '#b48cff', d: 'Something is transmitting. It might be a gift.' },
  safe: { n: 'Safehouse', ic: 'heart', col: '#b6ff3d', d: 'Recover all health, or sharpen your odds instead.' },
  forge: { n: 'Black forge', ic: 'fire', col: '#ff7be5', d: 'Push one weapon further, or fuse two evolved weapons.' }
};
const GOODS = {
  med: { n: 'Full repair', ic: 'heart', col: '#b6ff3d', p: 25, d: 'Restore all health.', f: () => { P.hp = P.max; } },
  level: { n: 'Black-market upgrade', ic: 'up', col: '#3df5ff', p: 55, d: 'Gain one level now.', f: () => Route.grant(1) },
  cache: { n: 'Data cache', ic: 'star', col: '#ffd84d', p: 80, d: 'Open a cache on the spot.', f: () => 'cache' },
  relic: { n: 'Stolen relic', ic: 'glass', col: '#ff3df0', p: 130, d: 'Choose one of three relics.', f: () => 'relic' },
  dice: { n: 'Loaded dice', ic: 'dice', col: '#a77bff', p: 30, d: '+2 rerolls this run.', f: () => { run.reroll += 2; } },
  ban: { n: 'Shredder', ic: 'ban', col: '#ff5a6e', p: 25, d: '+2 deletes this run.', f: () => { run.ban += 2; } },
  life: { n: 'Spare heartbeat', ic: 'revive', col: '#ffb3f0', p: 150, d: 'Come back once if you fall.', f: () => { P.revive++; } }
};
const hurtSelf = k => { P.hp = Math.max(1, P.hp * (1 - k)); };
const HAPPEN = [
  { t: 'A payphone is ringing', x: 'It is bolted to a wall that is not there any more. The caller hums your theme, a half step too low.', o: [['Pick up', 'Gain a relic. The next district is 22% tougher.', () => { run.curse++; return 'relic'; }], ['Let it ring', 'Heal 30%.', () => heal(P.max * .3, true)]] },
  { t: 'The passenger', x: 'A courier sits on the roof edge with a package addressed to you, dated tomorrow.', o: [['Open it', 'Open a data cache. Lose 25% of your health.', () => { hurtSelf(.25); return 'cache'; }], ['Sell it', 'Gain 60 lumens.', () => addLumen(60)]] },
  { t: 'A shrine to nobody', x: 'Candles, circuit boards, and a photo with the faces burned out. The candles lean toward you.', o: [['Leave an offering', 'Pay 40 lumens. Gain a level and 2 rerolls.', () => { run.lumen -= 40; Route.grant(1); run.reroll += 2; }, () => run.lumen >= 40], ['Take a candle', 'Ultimate fully charged.', () => { P.ult = 100; }]] },
  { t: 'Your own wreck', x: 'Same hull. Same scratches. The recorder is still running.', o: [['Salvage it', 'Gain two levels. Lose 40% of your health.', () => { hurtSelf(.4); Route.grant(2); }], ['Bury it', 'Heal fully.', () => { P.hp = P.max; }]] },
  { t: 'The tuner', x: 'An old machine asks to adjust your frequency. It has no hands, but it has opinions.', o: [['Tune up', 'Swap one random relic for a new choice of three.', () => { const k = pick(Object.keys(run.relics)); if (k) { delete run.relics[k]; calc(); } return 'relic'; }, () => Object.keys(run.relics).length > 0], ['Tune out', '+3 deletes this run.', () => { run.ban += 3; }]] },
  { t: 'Choir practice', x: 'Eleven drones hover in a stairwell, singing. They stop when you arrive. They are waiting for you to start.', o: [['Sing', 'Your next level offers one more surge: gain a level.', () => Route.grant(1)], ['Record them', 'Gain 45 lumens and 1 reroll.', () => { addLumen(45); run.reroll++; }]] },
  { t: 'The locked train', x: 'Lights on, doors sealed. Everyone inside is asleep and smiling.', o: [['Break a window', 'Gain a data cache and a tougher next district.', () => { run.curse++; return 'cache'; }], ['Ride on the roof', 'Heal 20% and gain 25 lumens.', () => { heal(P.max * .2, true); addLumen(25); }]] },
  { t: 'Mara, on every channel', x: '"You are ahead of schedule, sweetheart. Slow down. Drink something."', o: [['Slow down', 'Heal 50%.', () => heal(P.max * .5, true)], ['Speed up', 'Gain a level. Lose 15% of your health.', () => { hurtSelf(.15); Route.grant(1); }]] }
];
const Route = (() => {
  const roll = (pool, n) => shuffle(pool.slice()).slice(0, n);
  function make() {
    const a = roll(['elite', 'horde', 'gauntlet', 'vault'], 3); if (Math.random() < .55) a[rndi(0, 2)] = 'short'; const rest = run.pool.slice(), dest = rest.length ? shuffle(rest).slice(0, 3) : [4];
    let b = roll(['event', 'safe', 'forge'], 2).concat('shop'); b = shuffle(b);
    return { at: 0, lane: -1, a, b, dest, ev: rndi(0, HAPPEN.length - 1), shop: roll(['cache', 'relic', 'dice', 'ban', 'life'], 3).concat(['med', 'level']), sold: {}, got: [] };
  }
  const open = i => { const r = run.route; return r.at < 1 || Math.abs(r.lane - i) < 2; };
  const row = () => { const r = run.route; return r.at === 0 ? r.a : r.at === 1 ? r.b : r.dest; };
  const grant = n => { run.level += n; run.pend += n; calc(); };
  /* leave the current stop and move up a row */
  function done(i, skip) { const r = run.route; r.got[r.at] = i; r.lane = i; r.at += skip ? 2 : 1; }
  function choose(i) {
    const r = run.route; if (!r) return; if (r.at === 2) return travel(r.dest[i]); if (!open(i)) return; const k = row()[i]; r.pickI = i;
    if (k === 'elite' || k === 'horde' || k === 'gauntlet') return fight(k, i);
    if (k === 'short') { run.curse++; done(i, true); UI.reward('relic'); return; }
    if (k === 'vault') { hurtSelf(.35); grant(2); done(i); UI.reward(); return; }
    UI.stop(k, i);
  }
  function fight(k, i) {
    run.node = { k, i, t: 0, T: { elite: 60, horde: 20, gauntlet: 16 }[k], es: [] }; run.mapOpen = false; run.mapT = 0; UI.leave(); const N = NODES[k]; UI.phase(N.n, 0, N.col); AU.play('warn', .6);
    if (k === 'elite') for (let q = 0; q < 3; q++) later(.6 + q * .5, () => { const n = E.a.length; spawnElite(); const e = E.a[E.a.length - 1]; if (E.a.length > n && e && e.elite) { e.node = 1; e.hp = e.max = e.max * .8; run.node && run.node.es.push(e); } });
    if (k === 'horde') { later(.5, () => EVENTS[rndi(0, 3)]()); later(9, () => run.node && EVENTS[rndi(1, 5)]()); }
  }
  function step(dt) {
    const n = run.node;
    if (n) {
      n.t += dt; const ok = n.k === 'elite' ? n.t > 2.4 && n.es.every(e => e.dead || !E.a.includes(e)) || n.t > n.T : n.t > n.T; UI.timer(n.k === 'elite' ? '' : Math.max(0, Math.ceil(n.T - n.t)));
      if (ok) { run.node = null; UI.timer(''); done(n.i); AU.play('level', .6); GFX.ripple(P.x, P.y, 1.6); wave(P.x, P.y, 520, 1100, 400 + run.t * 3, 'purge', colr(NODES[n.k].col), 300); World.clear(); const p = drop(P.x, P.y - 40, n.k === 'elite' ? 'relic' : n.k === 'horde' ? 'cache' : 'med'); later(.8, () => { if (p) p.a = 1; }); if (n.k === 'gauntlet') { addLumen(45); grant(1); } UI.toast('Clear', NODES[n.k].col); run.mapT = 2.6; }
      return;
    }
    if (!run.route || run.boss || run.cine) return; run.mapT -= dt; if (run.mapT > 0) return; run.mapT = .2;
    if (run.pend > 0 || P.dead || P.ultOn > 0) return; for (const p of PK.a) if (p.k === 'relic' || p.k === 'cache') { p.a = 1; run.stall = (run.stall || 0) + .2; if (run.stall < 8) return; } run.stall = 0; run.mapOpen = true; UI.map();
  }
  function travel(d) {
    run.act = d; run.pool = run.pool.filter(x => x !== d); run.path.push(d); run.route = null; run.mapT = 0; run.mapOpen = false; run.hzT = 9; World.reset(); clearBullets(); for (const e of E.a) if (e.scen) e.dead = true; setAct(d); UI.leave(); UI.act(ACTS[d].name, run.bossI + 1); GFX.ripple(P.x, P.y, 2); GFX.force(P.x, P.y, 460, 1200); AU.play('riser', .5); Story.radio(d);
  }
  return { make, choose, open, row, grant, done, step, travel };
})();
