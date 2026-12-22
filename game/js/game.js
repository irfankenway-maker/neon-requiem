'use strict';
/* Run simulation and world drawing. UI and Weapons are called through their own objects. */
class Pool { constructor(mk, cap) { this.mk = mk; this.cap = cap; this.a = []; this.f = []; } get() { if (this.a.length >= this.cap) return null; const o = this.f.pop() || this.mk(); this.a.push(o); return o; } drop(i) { const a = this.a, o = a[i]; if (!o) return; a[i] = a[a.length - 1]; a.pop(); if (!o.boss) this.f.push(o); } clear() { while (this.a.length) this.f.push(this.a.pop()); } }
const WI = {}; Object.keys(WEAPONS).forEach((k, i) => WI[k] = i);
const CC = {}; const colr = h => CC[h] || (CC[h] = rgb(h)); for (const k in COL) COL[k] && colr(COL[k]);
const WHITE = [1, 1, 1], HOT = [1, .16, .2], C_CY = colr(COL.cyan), C_GO = colr(COL.gold), C_RED = colr(COL.red), C_LIME = colr(COL.lime), C_MAG = colr(COL.mag), GEMC = [colr('#4dffb8'), colr('#4db8ff'), colr('#ffd24d')];

const E = new Pool(() => ({ icd: new Float32Array(20) }), 420), PB = new Pool(() => ({}), 700), EB = new Pool(() => ({}), 460), GM = new Pool(() => ({}), 420), PK = new Pool(() => ({}), 60), PT = new Pool(() => ({}), 1500), NM = new Pool(() => ({}), 90), BL = new Pool(() => ({ p: [] }), 90), ZN = new Pool(() => ({}), 90), WV = new Pool(() => ({}), 40), HZ = new Pool(() => ({}), 40);
let run = null, P = null, S = null, uid = 1, simT = 0; const queue = [];
const later = (d, f) => queue.push({ t: d, f });
const has = r => run.relics[r];
const TH = n => run.threat >= n;

/* ---------- stats ---------- */
function calc() {
  const T = Save.d.tree, H = HEROES[run.hero], o = { dmg: 1, cd: 1, area: 1, multi: 0, velo: 1, dura: 1, move: 1, armor: 0, regen: 0, mag: 1, xp: 1, crit: .05, critD: 2, luck: 0, ult: 1, hp: H.hp, greed: 1, dashcd: 1, dashn: 1, surge: .05, shield: 0, revive: 0 };
  for (const id in T) { const t = TREE[id]; if (!t || !T[id]) continue; const v = t.v * T[id]; if (t.k === 'cd') o.cd *= 1 - v; else if (t.k === 'dashcd') o.dashcd *= 1 - v; else if (t.k in o) o[t.k] += v; }
  for (const id in run.chips) { const c = CHIPS[id], v = c.v * run.chips[id]; if (c.k === 'cd') o.cd *= Math.pow(1 - c.v, run.chips[id]); else o[c.k] += v; if (id === 'velo') o.dmg += .04 * run.chips[id]; if (id === 'plate') o.hp += 10 * run.chips[id]; if (id === 'cap') o.dashcd *= Math.pow(.93, run.chips[id]); if (id === 'regen') o.hp += 6 * run.chips[id]; }
  o.move *= H.sp; const h = run.hero;
  if (h === 'vesper') o.dmg += .01 * run.level; if (h === 'ronin') o.dashn++; if (h === 'volt') o.crit += .12; if (h === 'hive') o.multi += (run.level >= 12) + (run.level >= 28); if (h === 'prism') o.area += .25; if (h === 'nullp') o.dmg += .4;
  if (has('glass')) { o.dmg += .5; o.hp *= .65; } if (has('sun')) o.ult *= 1.45; if (has('gold')) o.greed += .6;
  if (run.drink) Story.mix(o); o.dmg += .03 * run.over; o.hp = Math.round(o.hp); o.surge += o.luck * .15; o.greed *= 1 + .2 * run.threat;
  S = o; if (P) { const d = o.hp - P.max; P.max = o.hp; if (d > 0) P.hp += d; P.hp = Math.min(P.hp, P.max); } run.weps.forEach(Weapons.calc);
}
const xpNeed = l => Math.floor(BAL.xp[0] + l * BAL.xp[1] + Math.pow(l, BAL.xp[2]) * BAL.xp[3]);

function newRun(hero, threat, resume) {
  [E, PB, EB, GM, PK, PT, NM, BL, ZN, WV, HZ].forEach(p => p.clear()); queue.length = 0; simT = 0;
  run = { t: 0, hero, threat, level: 1, xp: 0, kills: 0, lumen: 0, pend: 0, weps: [], chips: {}, relics: {}, over: 0, bossI: 0, boss: null, dmgBy: {}, elites: 0, combo: 0, comboT: 0, bestCombo: 0, elT: 75, evT: 105, evI: 0, beacT: 32, crateT: 2, spT: 0, act: 0, mode: 'fight', reroll: Save.d.tree.reroll || 0, ban: Save.d.tree.ban || 0, banned: {}, endless: false, warnT: 0, ultUses: 0, evosN: 0, bosses: 0, freeze: 0, slow: 0, over_: false, tetherT: 0, dead: 0, won: false, hits: 0, seenE: {}, fus: [], pool: [1, 2, 3], curse: 0, route: null, node: null, mapT: 0, cine: null, arena: null, drink: null, path: [] };
  P = null; if (resume) { for (const k of ['t', 'level', 'xp', 'kills', 'lumen', 'chips', 'relics', 'over', 'bossI', 'dmgBy', 'elites', 'bestCombo', 'elT', 'evT', 'evI', 'act', 'reroll', 'ban', 'banned', 'endless', 'ultUses', 'evosN', 'bosses', 'won', 'hits', 'pend', 'fus', 'pool', 'curse', 'route', 'mapT', 'drink', 'path', 'duet']) if (k in resume) run[k] = resume[k]; run.weps = resume.weps.map(w => ({ id: w.id, lv: w.lv, evo: w.evo, cd: .5 })); if (run.won) run.endless = true; if (!resume.pool) run.pool = [1, 2, 3].filter(i => i > run.act); if (run.route) run.mapT = 1.2; run.t = Math.min(run.t, run.endless ? 1e9 : BOSS_AT[Math.min(4, run.bossI)]); }
  else { run.weps.push({ id: HEROES[hero].w, lv: 1, evo: false, cd: .4 }); Story.start(); }
  World.reset(); cam.zoom = 1;
  const H = HEROES[hero]; calc();
  P = { x: 0, y: 0, vx: 0, vy: 0, r: 7, hp: S.hp, max: S.hp, face: -PI / 2, rot: -PI / 2, inv: 1.2, dashT: 0, dashC: S.dashn, dashR: 0, dx: 0, dy: 0, ult: 0, ultOn: 0, shield: S.shield, revive: S.revive, aegis: 5, col: colr(H.col), sp: H, trail: 0, slow: 0, vampK: 0, mul: 1, ultDmg: 0, dead: false, bank: 0 };
  if (resume) { P.hp = Math.min(P.max, Math.max(20, resume.hp)); P.ult = resume.ult || 0; P.revive = resume.revive || 0; P.shield = resume.shield || 0; P.inv = 3; } else { run.pend = Save.d.tree.head || 0; Story.pour(); }
  cam.x = P.x; cam.y = P.y; for (let i = 0; i < 4; i++) spawnCrate(true); setAct(run.act, true); rehash(); return run;
}
const packRun = () => { const r = {}; for (const k of ['t', 'hero', 'threat', 'level', 'xp', 'kills', 'lumen', 'chips', 'relics', 'over', 'bossI', 'dmgBy', 'elites', 'bestCombo', 'elT', 'evT', 'evI', 'act', 'reroll', 'ban', 'banned', 'endless', 'ultUses', 'evosN', 'bosses', 'won', 'hits', 'pend', 'fus', 'pool', 'curse', 'route', 'mapT', 'drink', 'path', 'duet']) r[k] = run[k]; r.weps = run.weps.map(w => ({ id: w.id, lv: w.lv, evo: w.evo })); r.hp = P.hp; r.ult = P.ult; r.revive = P.revive; r.shield = P.shield; return r; };
let palFrom = null, palT = 1, palTo = ACTS[0];
function setAct(i, snap) { palTo = ACTS[i % ACTS.length]; City.set(palTo.st, snap); palFrom = { a: GFX.pal.a.slice(), b: GFX.pal.b.slice(), bg: GFX.pal.bg.slice() }; palT = snap ? .99 : 0; }
function palStep(dt) { if (palT >= 1) return; palT = Math.min(1, palT + dt * .5); for (const k of ['a', 'b', 'bg']) for (let i = 0; i < 3; i++) GFX.pal[k][i] = lerp(palFrom[k][i], palTo[k][i], palT); }

/* ---------- spatial hash ---------- */
const HC = 44, head = new Int16Array(4096).fill(-1), nxt = new Int16Array(512), Qs = Array.from({ length: 16 }, () => []); let qi = 0;
const hk = (x, y) => ((Math.floor(y / HC) & 63) << 6) | (Math.floor(x / HC) & 63);
function rehash() { head.fill(-1); const a = E.a; for (let i = 0; i < a.length; i++) { const k = hk(a[i].x, a[i].y); nxt[i] = head[k]; head[k] = i; } }
const NS = [];
function near(x, y, r, out) {
  const o = out || Qs[qi = (qi + 1) & 15]; o.length = 0; const R = r + 26, a = E.a;
  if (R > 900) { for (const e of a) if (!e.dead && hyp(e.x - x, e.y - y) < r + e.r) o.push(e); return o; }
  const x0 = Math.floor((x - R) / HC), x1 = Math.floor((x + R) / HC), y0 = Math.floor((y - R) / HC), y1 = Math.floor((y + R) / HC);
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) for (let k = head[((j & 63) << 6) | (i & 63)]; k >= 0; k = nxt[k]) { const e = a[k]; if (!e || e.dead) continue; const dx = e.x - x, dy = e.y - y, q = r + e.r; if (dx * dx + dy * dy < q * q) o.push(e); }
  return o;
}
function nearest(x, y, r, not) { let b = null, bd = 1e9; for (const e of near(x, y, r, NS)) { if (e.prop || e === not || e.hid) continue; const dx = e.x - x, dy = e.y - y, d = dx * dx + dy * dy - (e.boss ? 4000 : 0); if (d < bd) { bd = d; b = e; } } return b; }
function onScreen(m = 0) { const o = Qs[qi = (qi + 1) & 15]; o.length = 0; for (const e of E.a) if (!e.dead && !e.prop && Math.abs(e.x - cam.x) < cam.w / 2 + m && Math.abs(e.y - cam.y) < cam.h / 2 + m) o.push(e); return o; }
function segHit(x0, y0, x1, y1, w, f) { const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1; for (const e of near((x0 + x1) / 2, (y0 + y1) / 2, Math.sqrt(L) / 2 + w)) { const t = clamp(((e.x - x0) * dx + (e.y - y0) * dy) / L, 0, 1), px = x0 + dx * t - e.x, py = y0 + dy * t - e.y, q = w + e.r; if (px * px + py * py < q * q) f(e); } }

/* ---------- effects ---------- */
const FXK = () => GFX.pk * (.35 + .65 * Save.d.set.fx);
function part(k, x, y, vx, vy, r, life, c, a = 1, drag = 3) { if (!GFX.seen(x, y, 60)) return; const p = PT.get(); if (!p) return; p.k = k; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.r = r; p.t = p.life = life; p.c = c; p.a = a; p.g = drag; p.rot = Math.atan2(vy, vx); p.w = rnd(-9, 9); }
function burst(x, y, n, sp, c, r = 5, life = .5, k = 0) { n = Math.ceil(n * FXK()); for (let i = 0; i < n; i++) { const a = rnd(TAU), v = sp * rnd(.25, 1); part(k, x, y, Math.cos(a) * v, Math.sin(a) * v, r * rnd(.6, 1.3), life * rnd(.6, 1.2), c); } }
function ringFx(x, y, r, life, c, a = 1) { const p = PT.get(); if (!p) return; p.k = 3; p.x = x; p.y = y; p.vx = p.vy = 0; p.r = r; p.t = p.life = life; p.c = c; p.a = a; p.g = 0; }
function flashFx(x, y, r, life, c, a = 1) { const p = PT.get(); if (!p) return; p.k = 4; p.x = x; p.y = y; p.vx = p.vy = 0; p.r = r; p.t = p.life = life; p.c = c; p.a = a; p.g = 0; }
function bolt(x0, y0, x1, y1, c, w = 3, life = .18) { const b = BL.get(); if (!b) return; b.t = b.life = life; b.c = c; b.w = w; b.x0 = x0; b.y0 = y0; b.x1 = x1; b.y1 = y1; b.k = 0; b.j = 0; }
function beamFx(x0, y0, x1, y1, c, w, life) { const b = BL.get(); if (!b) return; b.t = b.life = life; b.c = c; b.w = w; b.x0 = x0; b.y0 = y0; b.x1 = x1; b.y1 = y1; b.k = 1; }
function slashFx(x, y, r, rot, half, th, c, life, dir = 1, fol) { const b = BL.get(); if (!b) return; b.t = b.life = life; b.c = c; b.w = th; b.x0 = x; b.y0 = y; b.x1 = r; b.y1 = rot; b.k = 2; b.h = half; b.d = dir; b.fol = fol; }
let trauma = 0, stopT = 0, slowT = 0, slowK = 1;
const shake = v => { trauma = Math.min(1, trauma + v); };
const hitStop = t => { stopT = Math.max(stopT, t); };
const slowmo = (t, k) => { slowT = t; slowK = k; };
const pan = x => (x - cam.x) / cam.w * 1.4;
function num(e, d, crit, c) {
  if (!Save.d.set.nums) return; if (e.nm && e.nm.id === e.id && e.nm.t > e.nm.life - .16 && e.nm.live) { const q = e.nm; q.v += d; q.t = q.life; q.crit |= crit; return; }
  if (!GFX.seen(e.x, e.y, 0)) return; const n = NM.get(); if (!n) return; n.v = d; n.x = e.x + rnd(-8, 8); n.y = e.y - e.r; n.t = n.life = .62; n.crit = crit; n.c = c || WHITE; n.id = e.id; n.live = true; e.nm = n;
}
function boom(x, y, r, d, src, c, o = {}) {
  for (const e of near(x, y, r)) { const dx = e.x - x, dy = e.y - y, l = hyp(dx, dy) || 1; hurt(e, d, src, dx / l * (o.kb || 150), dy / l * (o.kb || 150)); }
  ringFx(x, y, r, .38, c); flashFx(x, y, r * 1.25, .24, c, .85); burst(x, y, 7 + r * .09, r * 4.2, c, 6, .5); burst(x, y, 4, r * 2.4, WHITE, 5, .35, 1);
  GFX.force(x, y, r * 1.9, 190 + r * 3.2); if (GFX.seen(x, y, 0)) { shake(Math.min(.3, r / 420)); AU.play(r > 95 ? 'boomL' : 'boom', r > 95 ? .8 : .42, r > 95 ? 1 : rnd(.8, 1.2), pan(x)); }
}

/* ---------- damage ---------- */
function hurt(e, d, src, kx = 0, ky = 0, quiet) {
  if (e.dead || e.inv > 0) return false; if (e.prop) { e.hp -= d; e.flash = 1; if (e.hp <= 0) breakCrate(e); return true; }
  if (e.host) { const h = e.host; if (h.dead) return false; e.flash = 1; return hurt(h, d * BAL.part, src, 0, 0, quiet); }
  let crit = Math.random() < S.crit; if (crit) d *= S.critD; d *= P.mul * rnd(.9, 1.1); if (e.wardT > 0) d *= .4; if (has('hunter') && (e.boss || e.elite)) d *= 1.45;
  if (e.sh > 0) { e.sh -= d; e.flash = .6; if (e.sh <= 0) { AU.play('shield', .5); burst(e.x, e.y, 16, 260, colr('#7fb4ff')); } num(e, d, false, colr('#7fb4ff')); return true; }
  run.dmgBy[src] = (run.dmgBy[src] || 0) + Math.min(d, e.hp); e.hp -= d; e.flash = 1; e.kx += kx * e.kb; e.ky += ky * e.kb; num(e, d, crit);
  if (crit) { if (has('cryo') && !e.boss) e.frz = Math.max(e.frz, .9); if (run.hero === 'volt' && !quiet) { const t = nearest(e.x, e.y, 120, e); if (t) { bolt(e.x, e.y, t.x, t.y, P.col, 2); later(.03, () => !t.dead && hurt(t, d * .4, src, 0, 0, true)); } } }
  if (!quiet) { if (crit) AU.play('crit', .32, 1, pan(e.x)); else AU.play('hit', .2, rnd(.85, 1.25), pan(e.x)); }
  if (e.hp <= 0) die(e, src, crit, kx, ky); return true;
}
function die(e, src, crit, kx, ky) {
  if (e.dead) return; e.dead = true; const T = e.T, c = e.c; run.kills++; run.combo++; run.comboT = 2.6; if (run.combo > run.bestCombo) run.bestCombo = run.combo; if (run.combo % 50 === 0) UI.combo(run.combo);
  const m = run.t / 60; P.ult = Math.min(100, P.ult + S.ult * (e.elite ? 14 : e.boss ? 40 : BAL.ult * (.75 + e.r * .02) / (1 + m * .9)));
  const n = 5 + e.r * .35; burst(e.x + kx * .01, e.y, n, 170 + e.r * 5, c, 5 + e.r * .1, .5); shatter(e, kx, ky, e.r < 9 ? 1 : e.r < 15 ? 2 : 3); flashFx(e.x, e.y, e.r * 2.6, .16, c, .8); ringFx(e.x, e.y, e.r * 2.1, .26, c, .7); GFX.force(e.x, e.y, 60 + e.r * 2, 60 + e.r * 5);
  AU.play('pop', .34, 1 + Math.min(run.combo, 80) * .005 + rnd(-.08, .08) - e.r * .006, pan(e.x));
  if (e.boss) return bossDead(e);
  gem(e.x, e.y, T.xp * (e.elite ? 8 : 1)); if (e.elite) eliteDead(e);
  if (Math.random() < .0045 * (1 + S.luck * 2)) drop(e.x, e.y, pick(['med', 'lumen', 'lumen', 'magnet', 'purge']));
  if (has('vamp') && ++P.vampK >= 12) { P.vampK = 0; heal(1, true); }
  if (has('chain') && Math.random() < .14) { const x = e.x, y = e.y; later(.06, () => boom(x, y, 58, (22 + m * 16) * S.dmg, 'chain', colr(COL.org))); }
  if (has('overkill') && crit) { const x = e.x, y = e.y, d = (18 + m * 10) * S.dmg; later(.03, () => near(x, y, 130).slice(0, 3).forEach(t => { bolt(x, y, t.x, t.y, colr(COL.blue), 2.4); hurt(t, d, 'overkill', 0, 0, true); })); }
  if (e.type === 'splitter') for (let i = 0; i < 3; i++) { const s = spawn('splitlet', e.x + rnd(-8, 8), e.y + rnd(-8, 8)); if (s) { const a = i / 3 * TAU + rnd(); s.kx = Math.cos(a) * 190; s.ky = Math.sin(a) * 190; } }
  if (e.type === 'bomber') { const x = e.x, y = e.y, d = e.max * .9; later(.05, () => boom(x, y, 64, d, 'volatile', c)); }
  if (e.type === 'worm') for (const w of E.a) if (w.lead === e) w.lead = null; World.onDie(e);
}
/* the body breaks into tiles of its own sprite */
const BODY = { splitlet: 'splitter', worm: 'wormS', ouro: 'ouroS', warden: 'wardM', crucible: 'crucB', requiem: 'reqB' };
function shatter(e, kx, ky, m) {
  if (!GFX.seen(e.x, e.y, 40) || PT.a.length > 1050) return; if (m < 2 || Save.d.set.fx < .2) { burst(e.x, e.y, 3, 150, e.c, 6, .6, 1); return; } const s = SP[BODY[e.type] || e.type] || SP.mote, ca = Math.cos(e.ang), sa = Math.sin(e.ang), h = e.r / m;
  for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const u = ((i + .5) / m * 2 - 1) * e.r, v = ((j + .5) / m * 2 - 1) * e.r, dx = u * ca - v * sa, dy = u * sa + v * ca, l = hyp(dx, dy) || 1, q = rnd(50, 150) + e.r * 2, p = PT.get(); if (!p) return; p.k = 6; p.x = e.x + dx; p.y = e.y + dy; p.vx = dx / l * q + kx * .5 + rnd(-30, 30); p.vy = dy / l * q + ky * .5 + rnd(-30, 30); p.r = h; p.t = p.life = rnd(.55, 1) * (e.boss ? 2.2 : 1); p.c = e.c; p.a = 1; p.g = 2.4; p.rot = e.ang; p.w = rnd(-7, 7); p.s = s; p.i = i; p.j = j; p.m = m; }
}
function heal(v, quiet) { if (TH(5)) v *= .5; if (P.hp >= P.max) return; P.hp = Math.min(P.max, P.hp + v); if (!quiet) { AU.play('heal', .5); burst(P.x, P.y, 14, 120, C_LIME, 5, .7); ringFx(P.x, P.y, 46, .4, C_LIME); } }
function hitPlayer(d, x, y) {
  if (P.inv > 0 || P.dead || P.dashT > 0 || P.ultOn > 0) return false;
  if (P.shield > 0) { P.shield--; P.inv = .9; AU.play('shield', .8); burst(P.x, P.y, 26, 300, C_CY); ringFx(P.x, P.y, 80, .4, C_CY); GFX.force(P.x, P.y, 160, 400); for (const e of near(P.x, P.y, 90)) push(e, 260); shake(.3); return true; }
  d = Math.max(1, d * (TH(4) ? 1.25 : 1) * (1 + run.threat * .05) * (BAL.dmg[0] + run.t / 60 * BAL.dmg[1]) * (1 + .15 * run.curse) - S.armor); P.hp -= d; P.inv = .6; run.hits++; run.combo = Math.floor(run.combo * .5); GFX.fx.dmg = Math.min(1, .45 + d / P.max * 2); GFX.fx.ab = 1.2; shake(.42); hitStop(.045); AU.play('hurt', .75); buzz(35);
  burst(P.x, P.y, 18, 260, C_RED, 6, .5); GFX.force(P.x, P.y, 120, 260); if (P.hp <= 0) fall(); return true;
}
function fall() {
  if (P.revive > 0) { P.revive--; P.hp = P.max * .5; P.inv = 3; UI.toast('Second Dawn', COL.gold); AU.play('evolve', .8); GFX.fx.flash = .7; GFX.fx.fc = [1, .85, .5]; wave(P.x, P.y, 420, 700, 150 * S.dmg * (1 + run.t / 90), 'revive', C_GO, 420); clearBullets(700); slowmo(.7, .25); return; }
  P.hp = 0; P.dead = true; run.dead = 1.9; slowmo(1.5, .22); AU.play('boomL', 1); AU.play('glass', .7); AU.music('end'); GFX.fx.flash = .8; GFX.fx.fc = P.col; GFX.fx.ab = 3; shake(1); buzz([60, 40, 120]);
  burst(P.x, P.y, 90, 420, P.col, 8, 1.6); burst(P.x, P.y, 40, 260, WHITE, 8, 1.6, 1); for (let i = 0; i < 4; i++) later(i * .06, () => ringFx(P.x, P.y, 120 + i * 90, .8, P.col)); GFX.force(P.x, P.y, 420, 1400); GFX.ripple(P.x, P.y, 2);
}
const push = (e, f) => { const dx = e.x - P.x, dy = e.y - P.y, l = hyp(dx, dy) || 1; e.kx += dx / l * f * e.kb; e.ky += dy / l * f * e.kb; };
function clearBullets(r = 9999, x = P.x, y = P.y) { for (let i = EB.a.length - 1; i >= 0; i--) { const b = EB.a[i]; if (hyp(b.x - x, b.y - y) < r) { part(2, b.x, b.y, rnd(-40, 40), rnd(-40, 40), 5, .4, HOT); EB.drop(i); } } }
function wave(x, y, R, v, d, src, c, kb, fol, burn) { const w = WV.get(); if (!w) return; w.x = x; w.y = y; w.r = 0; w.R = R; w.v = v; w.d = d; w.src = src; w.c = c; w.kb = kb; w.fol = fol; w.burn = burn; w.clr = false; w.g = 0; return w; }
function zone(x, y, r, life, d, src, c, line) { const z = ZN.get(); if (!z) return; z.x = x; z.y = y; z.r = r; z.t = z.life = life; z.d = d; z.src = src; z.c = c; z.k = 0; z.line = line || null; return z; }

/* ---------- drops ---------- */
function gem(x, y, v) {
  if (v <= 0) return; if (GM.a.length >= GM.cap - 4) { const g = pick(GM.a); g.v += v; return; }
  const g = GM.get(); g.x = x + rnd(-6, 6); g.y = y + rnd(-6, 6); g.v = v; g.a = 0; g.s = 0; g.t = rnd(TAU); const a = rnd(TAU); g.vx = Math.cos(a) * 70; g.vy = Math.sin(a) * 70;
}
function drop(x, y, k, v) { const p = PK.get(); if (!p) return; p.x = x; p.y = y; p.k = k; p.v = v || 0; p.t = 0; p.a = 0; p.s = 0; return p; }
function take(p) {
  const k = p.k; ringFx(p.x, p.y, 40, .3, WHITE, .8);
  if (k === 'med') { heal(P.max * .2 + 5); } else if (k === 'magnet') { for (const g of GM.a) g.a = 1; AU.play('magnet', .6); UI.toast('Attractor', COL.blue); GFX.force(P.x, P.y, 420, -420); }
  else if (k === 'purge') { UI.toast('Purge', COL.org); purge(); } else if (k === 'lumen') addLumen(p.v || rndi(3, 7)); else if (k === 'cache') { Save.d.st.caches++; UI.cache(); } else if (k === 'relic') UI.relic();
}
function addLumen(v) { v = Math.max(1, Math.round(v * S.greed)); run.lumen += v; AU.play('lumen', .4); UI.lumen(v); }
function purge() { GFX.fx.flash = .45; GFX.fx.fc = [1, .7, .4]; shake(.7); AU.play('boomL', .9); GFX.ripple(P.x, P.y, 1.5); clearBullets(); wave(P.x, P.y, 560, 1300, (90 + run.t * 1.3) * S.dmg, 'purge', colr(COL.org), 260); }
function spawnCrate(first) { const a = rnd(TAU), d = first ? rnd(130, 380) : rnd(cam.h * .55, cam.h * .8); const e = E.get(); if (!e) return; Object.assign(e, { id: uid++, type: 'crate', T: ENEMIES.mote, prop: true, scen: 0, x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d, vx: 0, vy: 0, hp: 1, max: 1, r: 13, dead: false, inv: 0, t: rnd(9), flash: 0, kx: 0, ky: 0, kb: 0, c: colr('#8fb8d8'), boss: false, elite: null, host: null, hid: false, wardT: 0, sh: 0, frz: 0, burn: 0, lead: null, ang: rnd(TAU) }); }
function breakCrate(e) { if (e.scen) return World.breakScen(e); if (e.dead) return; e.dead = true; burst(e.x, e.y, 14, 220, e.c, 6, .5, 1); ringFx(e.x, e.y, 34, .3, e.c); AU.play('glass', .3, 1.25); const k = wpick(['lumen', 'med', 'magnet', 'purge', 'xp'], k => ({ lumen: 46, med: 11 + S.luck * 20, magnet: 9 + S.luck * 10, purge: 7 + S.luck * 10, xp: 18 })[k]); if (k === 'xp') for (let i = 0; i < 6; i++) gem(e.x, e.y, 1 + Math.floor(run.t / 90)); else drop(e.x, e.y, k); }
function gainXp(v) { run.xp += v * S.xp; while (run.xp >= xpNeed(run.level)) { run.xp -= xpNeed(run.level); run.level++; run.pend++; if (run.hero === 'vesper' || run.hero === 'hive') calc(); if (has('storm')) { for (const g of GM.a) g.a = 1; for (const e of near(P.x, P.y, 190)) push(e, 420); } } }

/* ---------- spawning ---------- */
const hpMul = () => { const m = run.t / 60; return (1 + m * BAL.hp[0] + m * m * BAL.hp[1] + m * m * m * BAL.hp[2] + (m > 10 ? Math.pow(m - 10, 2) * .9 : 0)) * (TH(1) ? 1.2 : 1) * (1 + run.threat * .16) * (1 + .22 * run.curse); };
function spawn(type, x, y, o) {
  const T = ENEMIES[type], e = E.get(); if (!e) return null; const hm = T.boss ? (TH(1) ? 1.2 : 1) * (1 + run.threat * .15) * (run.endless ? hpMul() / 14 : 1) : hpMul();
  Object.assign(e, { id: uid++, type, T, prop: false, scen: 0, x, y, vx: 0, vy: 0, hp: (T.boss ? BOSS_HP[Math.min(4, run.bossI)] : T.hp) * hm * (type === 'crucible' ? .84 : 1), max: (T.boss ? BOSS_HP[Math.min(4, run.bossI)] : T.hp) * hm * (type === 'crucible' ? .84 : 1), sp: (T.boss ? T.sp : Math.min(158, T.sp * BAL.sp[0] * (1 + Math.min(run.t, 900) / 60 * BAL.sp[1]))) * rnd(.92, 1.08) * (TH(2) ? 1.1 : 1), d: T.d, r: T.r, dead: false, inv: 0, t: rnd(4), st: 0, k: 0, flash: 0, kx: 0, ky: 0, kb: T.boss ? 0 : clamp(1.25 - T.r / 26, .15, 1), c: colr(T.col), boss: !!T.boss, elite: null, host: null, hid: false, wardT: 0, sh: 0, frz: 0, burn: 0, burnT: 0, lead: null, ang: Math.atan2(P.y - y, P.x - x), nm: null, born: 0, sl: 0, a: 1, rush: 0, twin: null, parts: null, enr: false, ph: 0, sp1: 0, mode: 0, bk: 0 });
  e.icd.fill(0); if (o) Object.assign(e, o); run.seenE[type] = 1; return e;
}
function edge(m = 34) { const w = cam.w / 2 + m, h = cam.h / 2 + m; let x, y; if (Math.random() < h / (w + h)) { x = Math.random() < .5 ? -w : w; y = rnd(-h, h); } else { y = Math.random() < .5 ? -h : h; x = rnd(-w, w); } const v = hyp(P.vx, P.vy); if (v > 60 && Math.random() < .45 && x * P.vx + y * P.vy < 0) { x = -x; y = -y; } return [cam.x + x, cam.y + y]; }
function spawnWave(type) {
  const [x, y] = edge(); if (type === 'mite') { const n = rndi(5, 8 + Math.min(8, run.t / 60)); for (let i = 0; i < n; i++) spawn('mite', x + rnd(-40, 40), y + rnd(-40, 40)); }
  else if (type === 'worm') { let l = null; const n = 9 + Math.min(8, Math.floor(run.t / 90)); for (let i = 0; i < n; i++) { const e = spawn('worm', x, y); if (!e) break; e.lead = l; e.hx = []; l = e; } } else spawn(type, x, y);
}
function spawnElite() {
  const pool = Object.keys(WAVES).filter(k => WAVES[k][0] * 60 <= run.t && !['mite', 'worm', 'node', 'bomber', 'mote'].includes(k)); const type = pool.length ? pick(pool) : 'mote', [x, y] = edge(50), e = spawn(type, x, y); if (!e) return;
  e.node = 0; e.elite = pick(['Swift', 'Mending', 'Volatile', 'Warded']); e.hp = e.max = e.max * (type === 'mote' ? 2 : 1) * BAL.elite + 60; e.r *= 1.65; e.d *= 1.4; e.kb *= .25; if (e.elite === 'Swift') e.sp *= 1.45; else e.sp *= 1.05; if (e.elite === 'Warded') e.sh = e.max * .4;
}
function eliteDead(e) { run.elites++; Save.d.st.elites++; if (!e.node) drop(e.x, e.y, 'cache'); hitStop(.07); shake(.4); slowmo(.25, .4); burst(e.x, e.y, 34, 380, C_GO, 8, .8); GFX.ripple(e.x, e.y, 1); AU.play('boomL', .6); if (e.elite === 'Volatile') radial(e.x, e.y, 14, 110, 9, rnd(TAU)); }
function eventRing(type, n, R) { for (let i = 0; i < n; i++) { const a = i / n * TAU; spawn(type, P.x + Math.cos(a) * R, P.y + Math.sin(a) * R); } UI.toast('Encircled', COL.mag); AU.play('warn', .4, 1.4); }
function eventRush(type, n) { const a = rnd(TAU), c = Math.cos(a), s = Math.sin(a), R = Math.max(cam.w, cam.h) * .62; for (let i = 0; i < n; i++) { const o = (i - n / 2) * 20; const e = spawn(type, P.x - c * (R + rnd(60)) - s * o, P.y - s * (R + rnd(60)) + c * o); if (e) { e.rush = 4.5; e.rx = c; e.ry = s; } } UI.toast('Stampede', COL.org); AU.play('warn', .4, 1.4); }
const EVENTS = [() => eventRing('mote', 20, 280), () => eventRush('weaver', 22), () => eventRing('mite', 44, 290), () => eventRush('dasher', 14), () => { eventRing('splitter', 14, 280); }, () => eventRush('brute', 12), () => { eventRing('bomber', 16, 290); }, () => { eventRing('weaver', 30, 300); eventRush('mite', 34); }];

function direct(dt) {
  const m = run.t / 60, boss = run.boss, cap = Math.min(300, (BAL.cap[0] + m * BAL.cap[1] + m * m * BAL.cap[2]) * (TH(7) ? 1.3 : 1)) * (boss ? .42 : 1) * (run.warnT > 0 ? .3 : 1) * (run.mapT > 0 ? .12 : 1) * (run.node ? { elite: .4, horde: 1.45, gauntlet: .3 }[run.node.k] : 1); let alive = 0; for (const e of E.a) if (!e.prop && !e.boss && !e.host) alive++;
  run.spT -= dt; if (run.spT <= 0 && alive < cap && E.a.length < 380) {
    run.spT = Math.max(BAL.rate[3], BAL.rate[0] / (1 + m * BAL.rate[1])) * (alive < cap * .45 ? BAL.rate[2] : 1); const ks = Object.keys(WAVES).filter(k => m >= WAVES[k][0] && m < WAVES[k][1]);
    const counts = {}; for (const e of E.a) counts[e.type] = (counts[e.type] || 0) + 1; const lim = { node: 2, mender: 3, shielder: 4, tether: 3, spinner: 6, spitter: 14, phantom: 16, worm: 36, brute: 26 };
    const en = ACTS[run.act].en; if (m > .7) ks.push(en); const k = wpick(ks, k => k === en ? ((counts[k] || 0) >= 11 ? 0 : 5) : (lim[k] && counts[k] >= lim[k]) ? 0 : WAVES[k][2]); spawnWave(k); if (m < .5 && Math.random() < .4) spawnWave('mote');
  }
  if (!boss && run.warnT <= 0 && !run.node && !(run.mapT > 0) && !run.cine) {
    run.elT -= dt; if (run.elT <= 0) { run.elT = TH(3) ? 26 : 48; spawnElite(); } run.evT -= dt; if (run.evT <= 0) { run.evT = 58; EVENTS[run.evI++ % EVENTS.length](); }
    const next = run.endless ? 680 + (run.bossI - 5) * 110 : BOSS_AT[run.bossI]; if (next !== undefined && run.t >= next) { run.warnT = 2.2; AU.play('warn', .8); const id = ACTS[run.act].boss; AU.music(id === 'requiem' ? 'final' : 'boss'); UI.warn(ENEMIES[id].name); buzz([80, 60, 80]); }
  }
  if (run.warnT > 0) { run.warnT -= dt; if (run.warnT <= 0) spawnBoss(ACTS[run.act].boss); }
  run.beacT -= dt; if (run.beacT <= 0 && !run.beacon && !run.arena && !(run.mapT > 0)) { const a = rnd(TAU), d = rnd(260, 380); run.beacon = { x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d, p: 0, t: 0 }; }
  run.crateT -= dt; if (run.crateT <= 0) { run.crateT = 5; let n = 0; for (const e of E.a) if (e.prop && !e.scen) n++; if (n < 6) spawnCrate(); }
  
}
function stepBeacon(dt) {
  const b = run.beacon; if (!b) return; b.t += dt; const d = hyp(P.x - b.x, P.y - b.y); if (d > 1100 || run.boss) { run.beacon = null; run.beacT = 20; return; }
  if (d < 58) { b.p += dt / 4; b.on = 1; if (Math.random() < .5) part(2, b.x + rnd(-50, 50), b.y + rnd(-50, 50), 0, -60, 4, .7, C_GO); if (b.p >= 1) { run.beacon = null; run.beacT = 62; Save.d.st.beacons++; beaconReward(b); } } else { b.on = 0; b.p = Math.max(0, b.p - dt * .06); }
}
function beaconReward(b) {
  AU.play('reveal', .7); GFX.ripple(b.x, b.y, 1.2); burst(b.x, b.y, 50, 380, C_GO, 7, .9); ringFx(b.x, b.y, 160, .6, C_GO); GFX.force(b.x, b.y, 240, 700);
  const k = wpick(['level', 'ult', 'heal', 'lumen', 'cache'], k => ({ level: 40, ult: P.ult > 70 ? 0 : 18, heal: P.hp < P.max * .6 ? 26 : 6, lumen: 18, cache: 10 + S.luck * 20 })[k]);
  if (k === 'level') { UI.toast('Beacon: free upgrade', COL.gold); run.pend++; } else if (k === 'ult') { P.ult = 100; UI.toast('Beacon: ultimate charged', COL.gold); } else if (k === 'heal') { heal(P.max); UI.toast('Beacon: full repair', COL.gold); } else if (k === 'lumen') { UI.toast('Beacon: lumens', COL.gold); addLumen(25); } else { UI.toast('Beacon: cache', COL.gold); drop(b.x, b.y, 'cache'); }
}

/* ---------- enemy fire ---------- */
function shot(x, y, a, v, d, k = 0, r = 6.5) { const b = EB.get(); if (!b) return; b.x = x; b.y = y; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.r = r; b.d = d; b.k = k; b.t = 0; b.life = 7; b.gz = 0; b.acc = 0; b.turn = 0; return b; }
function radial(x, y, n, v, d, off = 0, k = 0) { for (let i = 0; i < n; i++) shot(x, y, off + i / n * TAU, v, d, k); AU.play('ebul', .4); }
function hazard(o) { const h = HZ.get(); if (!h) return; Object.assign(h, { k: 'beam', x: 0, y: 0, ang: 0, len: 700, w: 10, warn: 1, life: 1, d: 18, t: 0, own: null, spin: 0, off: 0, c: HOT }, o); return h; }
function hzStep(dt) {
  for (let i = HZ.a.length - 1; i >= 0; i--) {
    const h = HZ.a[i]; if (!h) continue; h.t += dt; if (h.own) { if (h.own.dead) { HZ.drop(i); continue; } h.x = h.own.x; h.y = h.own.y; } if (h.t > h.warn) h.ang += h.spin * dt; else h.ang += h.spin * dt * .15; if (h.t > h.warn + h.life) { HZ.drop(i); continue; }
    if (h.t < h.warn) continue; if (h.k === 'blast') { if (!h.done) { h.done = true; ringFx(h.x, h.y, h.len, .4, h.c); flashFx(h.x, h.y, h.len * 1.2, .3, h.c); burst(h.x, h.y, 20, h.len * 4, h.c); GFX.force(h.x, h.y, h.len * 2, 400); AU.play('boom', .5); shake(.15); if (hyp(P.x - h.x, P.y - h.y) < h.len) hitPlayer(h.d); } continue; }
    let x0 = h.x + Math.cos(h.ang) * h.off, y0 = h.y + Math.sin(h.ang) * h.off, x1 = h.x + Math.cos(h.ang) * h.len, y1 = h.y + Math.sin(h.ang) * h.len; if (h.to) { if (h.to.dead) { HZ.drop(i); continue; } x0 = h.x; y0 = h.y; x1 = h.to.x; y1 = h.to.y; }
    const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1, t = clamp(((P.x - x0) * dx + (P.y - y0) * dy) / L, 0, 1); if (hyp(x0 + dx * t - P.x, y0 + dy * t - P.y) < h.w * .7 + P.r * .7) hitPlayer(h.d);
  }
}

/* ---------- enemy brains ---------- */
function steer(e, tx, ty, sp, turn, dt) { const dx = tx - e.x, dy = ty - e.y, l = hyp(dx, dy) || 1, k = 1 - Math.exp(-turn * dt); e.vx += (dx / l * sp - e.vx) * k; e.vy += (dy / l * sp - e.vy) * k; return l; }
function think(e, dt) {
  const dx = P.x - e.x, dy = P.y - e.y, d = hyp(dx, dy) || 1, sp = e.sp; e.t += dt;
  if (e.rush > 0) { e.rush -= dt; e.vx = e.rx * sp * 2.1; e.vy = e.ry * sp * 2.1; e.ang = Math.atan2(e.vy, e.vx); return; }
  if (World.think(e, dt, dx, dy, d)) return;
  switch (e.type) {
    case 'mite': steer(e, P.x + Math.sin(e.id + e.t) * 40, P.y + Math.cos(e.id * 1.7 + e.t) * 40, sp, 3, dt); break;
    case 'weaver': { const s = Math.sin(e.t * 2.6 + e.id) * sp * 1.1; steer(e, P.x, P.y, sp, 4, dt); e.x += -dy / d * s * dt; e.y += dx / d * s * dt; break; }
    case 'dasher': if (e.st === 0) { steer(e, P.x, P.y, sp, 4, dt); if (d < 200 && e.t > 1.2) { e.st = 1; e.t = 0; e.da = Math.atan2(dy, dx); } } else if (e.st === 1) { e.vx *= .85; e.vy *= .85; e.ang = e.da; if (e.t > .62) { e.st = 2; e.t = 0; AU.play('whoosh', .25, .9, pan(e.x)); } return; } else { const v = 470 * (1 - e.t * .7); e.vx = Math.cos(e.da) * v; e.vy = Math.sin(e.da) * v; if (Math.random() < .6) part(0, e.x, e.y, -e.vx * .2, -e.vy * .2, 5, .3, e.c); if (e.t > .55) { e.st = 0; e.t = rnd(-.6, .4); } return; } break;
    case 'spitter': { const w = d < 150 ? -1 : d > 230 ? 1 : 0; steer(e, e.x + dx * w - dy * .5, e.y + dy * w + dx * .5, sp, 3, dt); e.ang = Math.atan2(dy, dx); if (e.t > 2.7 && d < 340) { e.t = rnd(.5); shot(e.x + dx / d * 12, e.y + dy / d * 12, Math.atan2(dy, dx) + rnd(-.08, .08), 125, e.d, 1); AU.play('ebul', .3, 1, pan(e.x)); } e.k = clamp((e.t - 2) / .7, 0, 1); return; }
    case 'bomber': if (e.st === 0) { steer(e, P.x, P.y, sp, 3.5, dt); if (d < 58) { e.st = 1; e.t = 0; AU.play('arm', .5); } } else { e.vx *= .9; e.vy *= .9; if (e.t > .8) { e.dead = true; ringFx(e.x, e.y, 74, .35, e.c); flashFx(e.x, e.y, 92, .3, e.c); burst(e.x, e.y, 24, 300, e.c); GFX.force(e.x, e.y, 130, 420); AU.play('boom', .6); shake(.2); if (d < 74) hitPlayer(e.d); } } break;
    case 'shielder': steer(e, P.x, P.y, d > 130 ? sp : 0, 2, dt); for (const o of near(e.x, e.y, 84)) if (o !== e && !o.boss && !o.prop && o.type !== 'shielder') o.wardT = .15; break;
    case 'worm': if (e.lead && !e.lead.dead) { const l = e.lead, a = l.x - e.x, b = l.y - e.y, q = hyp(a, b) || 1, gap = e.r * 1.55; if (q > gap) { const f = (q - gap); e.x += a / q * f; e.y += b / q * f; } e.vx = e.vy = 0; e.ang = Math.atan2(b, a); return; } { const w = Math.atan2(dy, dx) + Math.sin(e.t * 2.2) * .75, a = e.ang + clamp(angDiff(e.ang, w), -2.4 * dt, 2.4 * dt); e.ang = a; e.vx = Math.cos(a) * sp; e.vy = Math.sin(a) * sp; return; }
    case 'phantom': steer(e, P.x, P.y, sp, 4, dt); if (e.t > 2.9 && d > 120) { if (e.st === 0) { e.st = 1; e.k = 0; } e.k += dt * 3.4; e.a = clamp(1 - e.k, .1, 1); if (e.k >= 1) { burst(e.x, e.y, 8, 120, e.c); const a = rnd(TAU); e.x = P.x + Math.cos(a) * 118; e.y = P.y + Math.sin(a) * 118; burst(e.x, e.y, 10, 140, e.c); ringFx(e.x, e.y, 30, .3, e.c); AU.play('blink', .25, 1, pan(e.x)); e.st = 0; e.t = rnd(.6); } } else e.a = Math.min(1, e.a + dt * 2.5); break;
    case 'spinner': steer(e, P.x, P.y, d > 110 ? sp : 0, 2, dt); e.ang += dt * (1.6 + e.k * 9); e.k = clamp((e.t - 2.5) / .8, 0, 1); if (e.t > 3.3 && d < 400) { e.t = rnd(.6); radial(e.x, e.y, 9, 92, e.d, e.ang); } return;
    case 'node': e.ang += dt * .7; if (e.t > 1.9) { e.t = 0; if (E.a.length < 340) for (let i = 0; i < 2; i++) spawn('mite', e.x + rnd(-14, 14), e.y + rnd(-14, 14)); ringFx(e.x, e.y, 34, .35, e.c); } return;
    case 'mender': steer(e, e.x + (d < 210 ? -dx : dx), e.y + (d < 210 ? -dy : dy), sp, 2.5, dt); if (e.t > .5) { e.t = 0; let n = 0; for (const o of near(e.x, e.y, 120)) if (o !== e && !o.prop && !o.boss && o.hp < o.max && n < 3) { o.hp = Math.min(o.max, o.hp + o.max * .09); beamFx(e.x, e.y, o.x, o.y, e.c, 2, .25); n++; } } break;
    case 'tether': steer(e, P.x, P.y, d > 135 ? sp : -sp * .3, 3, dt); e.st = d < 205 ? 1 : 0; if (e.st) P.slow = .18; e.ang = Math.atan2(dy, dx); return;
    default: steer(e, P.x, P.y, sp, 4, dt);
  }
  if (e.vx * e.vx + e.vy * e.vy > 30) { const a = Math.atan2(e.vy, e.vx); e.ang += angDiff(e.ang, a) * Math.min(1, dt * 8); }
}

/* ---------- bosses ---------- */
function spawnBoss(id) {
  const a = -PI / 2, d = cam.h * .36; let x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d; const e = spawn(id, x, y); if (!e) return; run.boss = e; e.parts = []; e.ph = 0; e.inv = .8; e.enr = TH(8); GFX.fx.flash = .4; GFX.fx.fc = e.c; GFX.ripple(x, y, 1.6); GFX.force(x, y, 380, 900); shake(.7); AU.play('boomL', .9);
  if (id === 'ouro') { let l = e; for (let i = 0; i < 20; i++) { const s = spawn('ouro', x, y); if (!s) break; s.host = e; s.lead = l; s.boss = true; s.hid = i % 3 !== 0; s.r = 21 - i * .35; s.d = 14; l = s; e.parts.push(s); } }
  if (id === 'seraph') { const s = spawn('seraph', x + 60, y); s.twin = e; e.twin = s; e.x -= 60; s.parts = []; s.ph = 1; s.enr = TH(8); s.inv = .8; e.hp = e.max *= .5; s.hp = s.max *= .5; run.boss2 = s; }
  drop(P.x + rnd(-90, 90), P.y + 90, 'med'); Boss.begin(e);
}
const dense = n => Math.round(n * (TH(6) ? 1.35 : 1));
function bossThink(e, dt) {
  const dx = P.x - e.x, dy = P.y - e.y, d = hyp(dx, dy) || 1, aim = Math.atan2(dy, dx), f = e.hp / e.max, rage = e.enr || f < .4; e.t += dt; e.k -= dt;
  if (e.type === 'crucible') Boss.crucible(e, dt, dx, dy, d, aim, rage);
  else if (e.type === 'warden') {
    steer(e, P.x, P.y, d > 170 ? e.sp * (rage ? 1.5 : 1) : -10, 1.5, dt); e.ang = aim;
    if (e.k <= 0) { const s = e.st++ % 4; if (s === 0 || s === 2) { const n = dense(rage ? 15 : 12), o = rnd(TAU); for (let i = 0; i < (e.enr ? 3 : 2); i++) later(i * .5, () => e.dead || radial(e.x, e.y, n, 98 + i * 8, 10, o + i * .12)); e.k = 2.9; } else if (s === 1) { const sp = (Math.random() < .5 ? -1 : 1) * (rage ? .72 : .55), n = rage ? 3 : 2, o = aim + PI / n * .8; for (let i = 0; i < n; i++) hazard({ own: e, ang: o + i / n * TAU, spin: sp, warn: 1.1, life: 3.1, w: 9, d: 17, len: 620, off: 40 }); AU.play('railc', .7, .5); e.k = 4.8; } else { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; spawn('mote', e.x + Math.cos(a) * 60, e.y + Math.sin(a) * 60); } ringFx(e.x, e.y, 90, .5, e.c); e.k = 2; } }
  } else if (e.type === 'ouro') {
    const R = e.st === 1 ? 0 : 175; let tx, ty; if (e.st === 1) { tx = P.x + P.vx * .3; ty = P.y + P.vy * .3; } else { const a = Math.atan2(e.y - P.y, e.x - P.x) + .55; tx = P.x + Math.cos(a) * R; ty = P.y + Math.sin(a) * R; }
    const w = Math.atan2(ty - e.y, tx - e.x), tr = (e.st === 1 ? 2.6 : 3.6) * dt; e.ang += clamp(angDiff(e.ang, w), -tr, tr); const v = e.sp * (e.st === 1 ? 2.1 : 1.45) * (rage ? 1.15 : 1); e.vx = Math.cos(e.ang) * v; e.vy = Math.sin(e.ang) * v;
    if (e.k <= 0) { e.st = (e.st + 1) % 3; e.k = e.st === 1 ? 2.2 : 3.4; if (e.st === 1) { AU.play('warn', .4, 1.7); ringFx(e.x, e.y, 90, .4, e.c); } if (e.st === 2) e.parts.forEach((s, i) => { if (i % 2 === 0) later(.5 + i * .09, () => { if (e.dead) return; const a = Math.atan2(P.y - s.y, P.x - s.x); shot(s.x, s.y, a, 118, 11, 1); if (rage || TH(6)) { shot(s.x, s.y, a + PI, 118, 11, 1); } AU.play('ebul', .3); }); }); }
  } else if (e.type === 'seraph') {
    const lone = e.twin.dead; run.sA = (run.sA || 0) + dt * .28; const a = run.sA + e.ph * PI, R = 165 + Math.sin(e.t * .7) * 30, tx = P.x + Math.cos(a) * (lone ? 190 : R), ty = P.y + Math.sin(a) * R; const l = hyp(tx - e.x, ty - e.y); steer(e, tx, ty, Math.min(l * 2, e.sp * (lone ? 2.1 : 1.7)), 3, dt); e.ang += angDiff(e.ang, aim) * Math.min(1, dt * 6);
    if (e.k <= 0) { const s = e.st++ % 3; if (s === 0 && !lone && e.ph === 0) { hazard({ own: e, to: e.twin, warn: 1.35, life: 1.7, w: 11, d: 20, c: colr('#ff5a7a') }); AU.play('railc', .7, .55); e.k = 3.6; } else if (s === 1 || lone) { const n = dense(lone || rage ? 7 : 5); for (let j = 0; j < 2; j++) later(j * .35, () => { if (e.dead) return; const q = Math.atan2(P.y - e.y, P.x - e.x); for (let i = 0; i < n; i++) shot(e.x, e.y, q + (i - (n - 1) / 2) * .19, 135, 11, 1); AU.play('ebul', .4); }); e.k = lone ? 1.7 : 2.4; } else { radial(e.x, e.y, dense(12), 88, 11, rnd(TAU)); e.k = 2.2; } }
  } else if (e.type === 'requiem') {
    const ph = f > .66 ? 0 : f > .33 ? 1 : 2; if (ph !== e.ph) { e.ph = ph; e.inv = 1.2; clearBullets(); HZ.clear(); GFX.fx.flash = .6; GFX.fx.fc = e.c; shake(.8); slowmo(.5, .3); GFX.ripple(e.x, e.y, 2); GFX.force(e.x, e.y, 500, 1500); AU.play('boomL', 1); AU.play('warn', .5, 1.2); e.k = 1.6; if (ph === 2) for (let i = 0; i < 2; i++) spawnElite(); }
    steer(e, P.x, P.y, d > 190 ? e.sp * (1 + ph * .5) : 0, 1, dt); e.ang += dt * (.25 + ph * .2);
    e.sp1 = (e.sp1 || 0) + dt; const rate = (e.enr ? .11 : .15) - ph * .012; if (e.sp1 > rate && e.inv <= 0 && e.mode === 1) { e.sp1 = 0; const arms = ph === 2 ? 4 : 3; e.sa = (e.sa || 0) + .19; for (let i = 0; i < arms; i++) { shot(e.x, e.y, e.sa + i / arms * TAU, 96, 11); if (TH(6)) shot(e.x, e.y, -e.sa + i / arms * TAU, 84, 11); } AU.play('ebul', .16); }
    if (e.k <= 0) { const s = e.st++ % 5; e.mode = 0; if (s === 0) { e.mode = 1; e.k = 4.2; } else if (s === 1) { const n = 4 + (ph === 2 ? 2 : 0), sp = (Math.random() < .5 ? -1 : 1) * (.42 + ph * .1); for (let i = 0; i < n; i++) hazard({ own: e, ang: aim + PI / n + i / n * TAU, spin: sp, warn: 1.25, life: 3.6, w: 10, d: 20, len: 800, off: 52 }); AU.play('railc', .8, .45); e.k = 5.2; } else if (s === 2) { for (let i = 0; i < 6 + ph * 3; i++) later(i * .22, () => { if (!e.dead && !P.dead) hazard({ k: 'blast', x: P.x + P.vx * .45 + rnd(-60, 60), y: P.y + P.vy * .45 + rnd(-60, 60), len: 54, warn: .85, life: .1, d: 20, done: false }); }); e.k = 3.2; } else if (s === 3) { const o = rnd(TAU); for (let j = 0; j < 4 + ph; j++) later(j * .4, () => e.dead || radial(e.x, e.y, dense(18), 100, 11, o + j * .17)); e.k = 3.4; } else { if (ph > 0) eventRing(ph === 1 ? 'mite' : 'dasher', ph === 1 ? 30 : 12, 300); e.k = 2; } }
  }
}
function bossDead(e) {
  if (e.twin && !e.twin.dead) { UI.toast('One light left', COL.vio); e.twin.enr = true; run.boss = e.twin; shake(.6); slowmo(.5, .3); GFX.ripple(e.x, e.y, 1.5); burst(e.x, e.y, 70, 460, e.c, 8, 1); AU.play('boomL', .9); HZ.clear(); return; }
  const last = e.type === 'requiem', x = e.x, y = e.y; run.boss = run.boss2 = null; run.bosses++; run.bossI++; Save.d.st.bosses++; Save.d.st['boss_' + e.type] = 1; clearBullets(); HZ.clear(); Boss.end(e, last && !run.endless); GFX.fx.flash = .6; GFX.fx.fc = [1, .9, .95]; GFX.fx.ab = 3; shake(1); buzz([60, 50, 60, 50, 200]); AU.play('boomL', 1); AU.play('thunder', .7); AU.duck(1.2); UI.boss(null);
  (e.parts || []).forEach((s, i) => { s.dead = true; later(i * .05, () => { burst(s.x, s.y, 20, 260, s.c, 7, .7); ringFx(s.x, s.y, 50, .4, s.c); AU.play('boom', .5); GFX.force(s.x, s.y, 110, 360); }); });
  for (let i = 0; i < (last ? 16 : 8); i++) later(i * .07, () => { const a = rnd(TAU), r = rnd(50), X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; ringFx(X, Y, 90 + i * 12, .5, i & 1 ? WHITE : e.c); burst(X, Y, 26, 480, i & 1 ? WHITE : e.c, 9, 1); GFX.force(X, Y, 300, 700); AU.play('boom', .6); });
  GFX.ripple(x, y, 2.4); for (const o of onScreen(200)) if (!o.boss && o !== e) { const q = hyp(o.x - x, o.y - y); later(q / 900, () => hurt(o, 1e6, 'boss', 0, 0, true)); }
  addLumen(last ? 200 : 30 + run.bosses * 20); for (let i = 0; i < 24; i++) gem(x + rnd(-40, 40), y + rnd(-40, 40), 3 + run.bosses * 3); heal(P.max * .25, true);
  if (last && !run.endless) { run.winT = 4.4; run.won = true; AU.music('end'); } else { AU.music('run'); const pk = [drop(x, y, 'relic'), drop(x + 26, y, 'cache')]; later(1.1, () => pk.forEach(p => { if (p) p.a = 1; })); run.curse = 0; if (!run.endless) { run.route = Route.make(); run.mapT = 7; } else later(1.4, () => { run.act = rndi(0, 4); setAct(run.act); UI.act(ACTS[run.act].name, 'Endless'); }); }
}

/* ---------- player ---------- */
function dash(dx, dy) {
  if (run && run.cine) { Boss.skip(); return false; } if (!P || P.dead || P.dashT > 0 || P.dashC < 1 || G.state !== 'play') return false; World.onDash(); const l = hyp(dx, dy); if (l > .01) { P.dx = dx / l; P.dy = dy / l; } else { P.dx = Math.cos(P.face); P.dy = Math.sin(P.face); }
  P.dashC--; P.dashT = .17; P.inv = Math.max(P.inv, .34); P.gz = 0; Save.d.st.dashes++; AU.play('dash', .55); AU.play('whoosh', .35); GFX.fx.ab = Math.max(GFX.fx.ab, .6); GFX.force(P.x, P.y, 90, 260); ringFx(P.x, P.y, 34, .25, P.col); buzz(12); if (has('dilate')) slowmo(.75, .35); return true;
}
function stepPlayer(dt, rdt, inp) {
  if (P.dead) return; const slow = P.slow > 0 ? .62 : 1; P.slow -= dt; let sp = 148 * S.move * slow; const tx = inp.x * sp, ty = inp.y * sp, k = 1 - Math.exp(-(inp.x || inp.y ? 15 : 10) * dt);
  if (P.dashT > 0) {
    P.dashT -= dt; P.vx = P.dx * 980; P.vy = P.dy * 980; part(5, P.x, P.y, 0, 0, 13, .32, P.col, .7, 0); const pt = PT.a[PT.a.length - 1]; if (pt) pt.rot = P.rot;
    if (run.hero === 'ronin') for (const e of near(P.x, P.y, 34)) if (e.icd[17] < simT) { e.icd[17] = simT + .3; hurt(e, 46 * S.dmg * (1 + run.t / 200), 'dash', P.dx * 160, P.dy * 160); slashFx(e.x, e.y, 40, rnd(TAU), 1.2, .5, P.col, .2); }
    if (has('trail')) zone(P.x, P.y, 24, 1.8, 11 * S.dmg * (1 + run.t / 150), 'trail', colr(COL.org));
    for (const b of EB.a) if (!b.gz && hyp(b.x - P.x, b.y - P.y) < 26) { b.gz = 1; P.ult = Math.min(100, P.ult + 2.5 * S.ult); Save.d.st.grazes++; AU.play('graze', .35); burst(b.x, b.y, 5, 140, WHITE, 4, .3); if (++P.gz === 3) UI.toast('Perfect dash', COL.cyan); }
    if (P.dashT <= 0) { P.vx = P.dx * sp; P.vy = P.dy * sp; }
  } else { P.vx += (tx - P.vx) * k; P.vy += (ty - P.vy) * k; }
  P.x += P.vx * dt; P.y += P.vy * dt; if (inp.x || inp.y) P.face = Math.atan2(inp.y, inp.x); const dr = angDiff(P.rot, P.face); P.rot += dr * Math.min(1, dt * 14); P.bank = lerp(P.bank, clamp(dr, -1, 1), dt * 8);
  if (P.dashC < S.dashn) { P.dashR += dt / (2.1 * S.dashcd); if (P.dashR >= 1) { P.dashR = 0; P.dashC++; ringFx(P.x, P.y, 22, .22, C_CY, .6); } } P.inv -= dt; if (P.ultOn > 0) P.ultOn -= dt;
  const v = hyp(P.vx, P.vy); P.trail -= dt; if (P.trail <= 0 && v > 25) { P.trail = .022; const c = Math.cos(P.rot), s = Math.sin(P.rot); part(2, P.x - c * 11 + rnd(-2, 2), P.y - s * 11 + rnd(-2, 2), -c * 60 + rnd(-12, 12), -s * 60 + rnd(-12, 12), 4.5, .34, P.col, .8); }
  GFX.force(P.x, P.y, 46, v * .05); if (S.regen > 0 && P.hp < P.max) P.hp = Math.min(P.max, P.hp + S.regen * dt * (TH(5) ? .5 : 1)); const u = P.ult; P.ult = Math.min(100, P.ult + S.ult * dt * .75); if (u < 100 && P.ult >= 100) { AU.play('ready', .5); UI.ultReady(); }
  if (has('aegis')) { P.aegis -= dt; if (P.aegis <= 0) { P.aegis = 10; if (P.shield < 1) P.shield = 1; } }
  let m = 1; if (has('last') && P.hp < P.max * .4) m += .6; if (has('combo')) m += Math.min(.5, run.combo * .001); P.mul = m;
}

/* ---------- step ---------- */
let gemP = 0, gemT = 0;
function step(rdt, inp) {
  let dt = rdt; if (stopT > 0) { stopT -= rdt; dt = rdt * .04; } else if (slowT > 0) { slowT -= rdt; dt = rdt * lerp(1, slowK, Math.min(1, slowT * 4)); }
  if (run.cine) { dt = rdt * Boss.cine(rdt); inp = { x: 0, y: 0 }; }
  if (run.dead > 0) { run.dead -= rdt; if (run.dead <= 0) { endRun(false); return; } } if (run.winT > 0) { run.winT -= rdt; if (run.winT <= 0) { G.state = 'win'; UI.win(); return; } }
  simT += dt; run.t += run.boss || run.warnT > 0 || run.winT > 0 || P.dead || run.node || run.mapT > 0 || run.cine ? 0 : dt; run.rt = (run.rt || 0) + dt; for (let i = queue.length - 1; i >= 0; i--) { const q = queue[i]; q.t -= dt; if (q.t <= 0) { queue.splice(i, 1); q.f(); } }
  rehash(); stepPlayer(dt, rdt, inp); if (!P.dead && !(run.winT > 0)) { direct(dt); stepBeacon(dt); Weapons.step(dt); World.step(dt); Route.step(dt); Story.step(); } Boss.step(dt);
  const edt = run.freeze > 0 ? 0 : dt; if (run.freeze > 0) run.freeze -= dt; const A = E.a, lim = cam.h * .5 + 300;
  for (let i = A.length - 1; i >= 0; i--) {
    const e = A[i]; if (e.dead) { E.drop(i); continue; } if (e.prop) { e.t += dt; if (!e.scen && hyp(e.x - P.x, e.y - P.y) < e.r + 10) breakCrate(e); else if (hyp(e.x - P.x, e.y - P.y) > 1000) e.dead = true; continue; }
    e.flash = Math.max(0, e.flash - rdt * 9); e.inv -= edt; e.born += edt; let q = edt; if (e.frz > 0) { e.frz -= edt; q = 0; } if (e.wardT > 0) e.wardT -= edt; if (has('field') && !e.boss && hyp(e.x - P.x, e.y - P.y) < 130) q *= .65; if (e.sl > 0) { e.sl -= edt; q *= .55; }
    if (e.burnT > 0) { e.burnT -= edt; e.bk = (e.bk || 0) - edt; if (e.bk <= 0) { e.bk = .3; hurt(e, e.burn * .3, 'nova', 0, 0, true); part(2, e.x, e.y, rnd(-20, 20), -50, 5, .4, colr(COL.org)); if (e.dead) continue; } }
    if (q > 0) {
      if (e.boss) { if (e.host) { const l = e.lead, a = l.x - e.x, b = l.y - e.y, w = hyp(a, b) || 1, g = e.r * 1.5; if (w > g) { e.x += a / w * (w - g); e.y += b / w * (w - g); } e.ang = Math.atan2(b, a); e.vx = e.vy = 0; } else bossThink(e, q); } else think(e, q);
      e.x += e.vx * q; e.y += e.vy * q; if (e.elite === 'Mending') e.hp = Math.min(e.max, e.hp + e.max * .02 * q);
      if (!e.boss && e.type !== 'worm' && e.type !== 'node') { let c = 0; for (let k = head[hk(e.x, e.y)]; k >= 0 && c < 7; k = nxt[k]) { const o = A[k]; if (!o || o === e || o.prop || o.dead) continue; c++; const ax = e.x - o.x, ay = e.y - o.y, l = ax * ax + ay * ay, mn = (e.r + o.r) * .82; if (l < mn * mn && l > .01) { const L = Math.sqrt(l), f = (mn - L) / L * (o.r / (e.r + o.r)) * .35; e.x += ax * f; e.y += ay * f; } } }
    }
    if (e.kx || e.ky) { e.x += e.kx * edt; e.y += e.ky * edt; const f = Math.exp(-7 * edt); e.kx *= f; e.ky *= f; if (Math.abs(e.kx) + Math.abs(e.ky) < 2) e.kx = e.ky = 0; }
    const d = hyp(e.x - P.x, e.y - P.y); if (d < e.r * .82 + P.r && e.born > .25 && run.freeze <= 0 && e.frz <= 0 && !(e.type === 'dasher' && e.st === 1)) { if (hitPlayer(e.d) && !e.boss) push(e, 200); }
    if (d > lim && !e.boss && !e.elite && !(e.type === 'worm')) { if (e.type === 'node' || e.rush > 0) { if (d > lim + 260) e.dead = true; } else { const [x, y] = edge(30); e.x = x; e.y = y; e.born = 0; } } else if (e.elite && d > lim + 200) { const [x, y] = edge(50); e.x = x; e.y = y; }
  }
  for (let i = EB.a.length - 1; i >= 0; i--) { const b = EB.a[i]; if (!b) continue; b.t += edt; b.x += b.vx * edt; b.y += b.vy * edt; const d = hyp(b.x - P.x, b.y - P.y); if (d < b.r * .7 + P.r * .75 && P.dashT <= 0 && P.inv <= 0) { hitPlayer(b.d); EB.drop(i); continue; } if (b.t > b.life || d > 760) EB.drop(i); }
  hzStep(edt); Weapons.bullets(dt);
  for (let i = WV.a.length - 1; i >= 0; i--) { const w = WV.a[i], r0 = w.r; w.r += w.v * dt; if (w.fol) { w.x = P.x; w.y = P.y; } for (const e of near(w.x, w.y, w.r)) { const dx = e.x - w.x, dy = e.y - w.y, d = hyp(dx, dy) || 1; if (d - e.r > r0 || (r0 === 0)) { hurt(e, w.d, w.src, dx / d * w.kb, dy / d * w.kb); if (w.burn && !e.dead) { e.burn = w.burn; e.burnT = 3; } } } if (w.clr) clearBullets(w.r, w.x, w.y); w.g -= dt; if (w.g <= 0) { w.g = .035; GFX.force(w.x, w.y, w.r + 40, 60); } if (w.r >= w.R) WV.drop(i); }
  for (let i = ZN.a.length - 1; i >= 0; i--) { const z = ZN.a[i]; z.t -= dt; z.k -= dt; if (z.t <= 0) { ZN.drop(i); continue; } if (z.k <= 0) { z.k = .25; if (z.line) segHit(z.x, z.y, z.line[0], z.line[1], z.r, e => hurt(e, z.d * .25, z.src, 0, 0, true)); else for (const e of near(z.x, z.y, z.r)) hurt(e, z.d * .25, z.src, 0, 0, true); } if (Math.random() < dt * 14) { const t = Math.random(), x = z.line ? lerp(z.x, z.line[0], t) : z.x + rnd(-z.r, z.r) * .7, y = z.line ? lerp(z.y, z.line[1], t) : z.y + rnd(-z.r, z.r) * .7; part(2, x, y, rnd(-15, 15), rnd(-70, -30), 5, .5, z.c, .8); } }
  /* pickups */
  gemT -= dt; if (gemT <= 0) gemP = 0; const mag = 52 * S.mag;
  for (let i = GM.a.length - 1; i >= 0; i--) { const g = GM.a[i]; g.t += dt; const dx = P.x - g.x, dy = P.y - g.y, d = hyp(dx, dy) || 1; if (g.vx || g.vy) { g.x += g.vx * dt; g.y += g.vy * dt; const f = Math.exp(-5 * dt); g.vx *= f; g.vy *= f; if (Math.abs(g.vx) + Math.abs(g.vy) < 2) g.vx = g.vy = 0; } if (!g.a && d < mag && !P.dead) { g.a = 1; g.s = -120; } if (g.a && !P.dead) { g.s = Math.min(760, g.s + 1500 * dt); g.x += dx / d * g.s * dt; g.y += dy / d * g.s * dt; if (d < 14 + Math.max(0, g.s) * dt) { gainXp(g.v); gemT = .55; gemP = Math.min(gemP + 1, 24); const sc = [0, 3, 5, 7, 10]; AU.tuned('gem', .2, Math.pow(2, (sc[gemP % 5] + 12 * Math.floor(gemP / 5) - 12) / 12 * .62)); part(2, g.x, g.y, 0, 0, 9, .16, GEMC[g.v > 11 ? 2 : g.v > 3 ? 1 : 0]); GM.drop(i); } } }
  for (let i = PK.a.length - 1; i >= 0; i--) { const p = PK.a[i]; p.t += dt; const dx = P.x - p.x, dy = P.y - p.y, d = hyp(dx, dy) || 1; if (p.t > .5 && d < (p.k === 'lumen' ? mag : 38)) p.a = 1; if (p.a) { p.s += 900 * dt; p.x += dx / d * p.s * dt; p.y += dy / d * p.s * dt; } if (d < 16 && p.t > .3 && !P.dead) { PK.drop(i); take(p); if (G.state !== 'play') break; } }
  for (let i = PT.a.length - 1; i >= 0; i--) { const p = PT.a[i]; p.t -= dt; if (p.t <= 0) { PT.drop(i); continue; } p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) { const f = Math.exp(-p.g * dt); p.vx *= f; p.vy *= f; } if (p.k === 1 || p.k === 6) p.rot += p.w * dt; }
  for (let i = NM.a.length - 1; i >= 0; i--) { const n = NM.a[i]; n.t -= dt; n.y -= 34 * dt; if (n.t <= 0) { n.live = false; NM.drop(i); } } for (let i = BL.a.length - 1; i >= 0; i--) { const b = BL.a[i]; b.t -= dt; if (b.t <= 0) { b.fol = null; BL.drop(i); } }
  if (run.comboT > 0) { run.comboT -= dt; if (run.comboT <= 0) run.combo = 0; }
  /* camera */
  let lx = P.x + P.vx * .16, ly = P.y + P.vy * .16, zt = 1; const cn = run.cine; if (cn) { const k = cn.k === 'in' ? (cn.t > cn.T - .7 ? 0 : 1) : .85; lx = lerp(lx, cn.x, k); ly = lerp(ly, cn.y, k); zt = lerp(1, cn.z, k); } const ck = 1 - Math.exp(-(cn ? 5 : 7) * rdt); cam.zoom += (zt - cam.zoom) * (1 - Math.exp(-4.5 * rdt)); if (Math.abs(cam.zoom - 1) < .002 && zt === 1) cam.zoom = 1; cam.x += (lx - cam.x) * ck; cam.y += (ly - cam.y) * ck; GFX.fx.low = P.hp < P.max * .3 && !P.dead ? 1 - P.hp / P.max / .3 : 0; GFX.fx.sat = lerp(GFX.fx.sat, run.freeze > 0 ? .25 : P.dead ? .4 : 1, Math.min(1, rdt * 7));
  if (run.pend > 0 && G.state === 'play' && !P.dead && !(run.winT > 0) && P.ultOn <= 0 && !run.cine) UI.levelUp();
}
function shakeStep(rdt) { trauma = Math.max(0, trauma - rdt * 1.5); const s = trauma * trauma * Save.d.set.shake * (.4 + .6 * Save.d.set.fx), t = performance.now() * .001 * 30; cam.sx = 13 * s * Math.sin(t * 1.7); cam.sy = 13 * s * Math.sin(t * 2.3 + 1); cam.roll = .022 * s * Math.sin(t * 1.1); }

function endRun(won) {
  const st = Save.d.st, r = run; if (r.over_) return; r.over_ = true; const bonus = Math.round((r.t * .22 + r.kills * .035 + r.level * 1.2) * S.greed); r.bonus = bonus; const total = r.lumen + bonus; r.total = total; Save.d.lumen += total;
  st.runs++; st.kills += r.kills; st.time += r.t; st.lumen += total; st.ults += r.ultUses; st.evos += r.evosN; r.newBest = r.t > st.best && st.runs > 1; st.best = Math.max(st.best, r.t); st.bestKills = Math.max(st.bestKills, r.kills); st.bestCombo = Math.max(st.bestCombo, r.bestCombo); st.maxLevel = Math.max(st.maxLevel, r.level);
  Story.end(r);
  if (r.won) { st.wins++; st.winThreat = Math.max(st.winThreat || 0, r.threat); if (r.threat >= Save.d.threatMax && Save.d.threatMax < 8) { Save.d.threatMax = r.threat + 1; r.newThreat = Save.d.threatMax; } } for (const k in r.seenE) Save.d.seenE[k] = 1; Save.d.run = null; r.done = checkMissions(); Save.commit(); G.state = 'over'; UI.over(r.won);
}
function checkMissions() { const o = []; for (const m of MISSIONS) if (!Save.d.missions[m.id] && (Save.d.st[m.k] || 0) >= m.n) { Save.d.missions[m.id] = 1; if (m.l) Save.d.lumen += m.l; o.push(m); } return o; }

/* ---------- drawing ---------- */
const tmp = [0, 0, 0], RB = [[1, .2, .35], [1, .6, .15], [.95, 1, .25], [.2, 1, .5], [.2, .75, 1], [.65, .35, 1]];
function drawEnemy(e) {
  const c = e.c, t = e.t, a = e.a, w = e.flash * .55, b = e.born < .3 && !e.boss ? easeBack(clamp(e.born / .3, 0, 1)) : 1, r = e.r * b * (1 + e.flash * .12), x = e.x, y = e.y; if (!GFX.seen(x, y, r * 2)) return;
  if (e.scen) { World.drawScen(e); return; } if (e.prop) { GFX.light(x, y, 90, e.c, .3); GFX.spr(SP.crate, x, y, 13 + Math.sin(e.t * 3) * .8, Math.sin(e.t * .8) * .25, e.c, 1, .8); return; }
  switch (e.type) {
    case 'brute': GFX.spr(SP.brute, x, y, r, t * .3, c, a, .95, w); GFX.spr(SP.bruteIn, x, y, r * .5, -t * .9, c, a, 0, w); break;
    case 'dasher': if (e.st === 1) { const k = e.t / .62; GFX.beam(x, y, x + Math.cos(e.da) * 230 * k, y + Math.sin(e.da) * 230 * k, 2 + k * 2, HOT, .55); } GFX.spr(SP.dasher, x, y, r * (e.st === 1 ? 1 + Math.sin(t * 60) * .06 : 1), e.ang, c, a, .95, e.st === 1 ? .45 : w); break;
    case 'spitter': GFX.spr(SP.spitter, x, y, r, e.ang, c, a, .95, Math.max(w, e.k * .6)); break;
    case 'bomber': { const f = e.st === 1; if (f) { GFX.ring(x, y, 74, 2, HOT, .8, .28 * (e.t / .8)); } GFX.spr(SP.bomber, x, y, r * (1 + Math.sin(t * (f ? 40 : 6)) * .1), t, c, a, .95, f ? .5 + .5 * Math.sin(t * 40) : w); break; }
    case 'shielder': GFX.bubble(x, y, 84, c, .38); GFX.spr(SP.shielder, x, y, r, t * .4, c, a, .95, w); break;
    case 'worm': GFX.spr(e.lead ? SP.wormS : SP.wormH, x, y, r * (e.lead ? 1 : 1.25), e.ang, c, a, .95, w); break;
    case 'spinner': GFX.spr(SP.spinner, x, y, r * (1 + e.k * .15), e.ang, c, a, .95, Math.max(w, e.k * .5)); break;
    case 'node': GFX.spr(SP.node, x, y, r * (1 + Math.sin(t * 5) * .05), e.ang, c, a, .95, w); GFX.spr(SP.crown, x, y, r * 1.35, -e.ang * 1.6, c, a * .6); break;
    case 'tether': if (e.st) { bz(x, y, P.x, P.y, c, 2.4, .8, 5); } GFX.spr(SP.tether, x, y, r, e.ang, c, a, .95, w); break;
    case 'mender': GFX.spr(SP.mender, x, y, r, Math.sin(t) * .3, c, a, .95, w); break;
    case 'splitlet': GFX.spr(SP.splitter, x, y, r, t * 2, c, a, .95, w); break; case 'splitter': GFX.spr(SP.splitter, x, y, r, t * .7, c, a, .95, w); break;
    case 'warden': { const k = e.inv > 0 ? .5 : 0; GFX.glow(x, y, r * 2.3, c, .35); GFX.spr(SP.wardO, x, y, r * 1.45, t * .5, c, 1, 0, w * .5); GFX.spr(SP.wardO, x, y, r * 1.18, -t * .8, colr('#ffb13d'), .8, 0, w * .5); GFX.spr(SP.wardM, x, y, r, t * .2, c, 1, .97, w * .5 + k); GFX.spr(SP.eye, x + Math.cos(e.ang) * 8, y + Math.sin(e.ang) * 8, r * .42, e.ang, colr('#ffe0a0'), 1, .9, w); break; }
    case 'ouro': if (e.host) { GFX.spr(SP.ouroS, x, y, r, e.ang, c, 1, .95, Math.max(w, e.host.flash * .25)); } else { GFX.glow(x, y, r * 2.6, c, .4); GFX.spr(SP.ouroH, x, y, r * 1.35, e.ang, e.st === 1 ? HOT : c, 1, .97, w * .6); } break;
    case 'crucible': { const k = e.inv > 0 ? .5 : 0, j = e.mode === 1 ? 1.25 : 1; GFX.glow(x, y, r * 2.4, c, .26); GFX.spr(SP.crucA, x, y, r * 1.45 * j, -e.ang, c, 1, 0, w * .5); GFX.spr(SP.crucB, x, y, r * 1.1 * j, e.ang * .6, c, 1, .97, w * .5 + k); GFX.dot(x, y, r * .32, [1, .6, .2], .5 + .25 * Math.sin(t * 5)); break; }
    case 'echo': GFX.glow(x, y, r * 2, c, .25); GFX.spr(SP[run.hero], x, y, r * (1 + rnd(.06)), e.ang, c, a * (.75 + rnd(.25)), .95, w); break;
    case 'seraph': GFX.glow(x, y, r * 2.4, c, .38); GFX.spr(SP.crown, x, y, r * 1.5, t, C_GO, .7); GFX.spr(SP.seraph, x, y, r * 1.35, e.ang, c, 1, .96, w * .6); break;
    case 'requiem': { const p = 1 + GFX.fx.beat * .06, k = e.inv > 0 ? .6 : 0; GFX.glow(x, y, r * 2.9, c, .45); GFX.spr(SP.reqA, x, y, r * 1.75 * p, e.ang, c, 1, 0, w * .4); GFX.spr(SP.reqA, x, y, r * 1.35, -e.ang * 1.4, C_GO, .75); GFX.spr(SP.reqB, x, y, r * p, -e.ang * .7, c, 1, .97, w * .4 + k); GFX.spr(SP.reqC, x, y, r * .5, e.ang * 2.2, colr('#ffd9a0'), 1, .9, w); break; }
    default: GFX.spr(SP[e.type] || SP.mote, x, y, r, e.ang, c, a, .95, w);
  }
  if (e.elite) { GFX.spr(SP.crown, x, y, r * 1.55, t * 1.3, C_GO, .95); if (e.sh > 0) GFX.bubble(x, y, r * 1.75, colr('#7fb4ff'), .9); const q = clamp(e.hp / e.max, 0, 1); GFX.beam(x - r, y - r - 12, x - r + 2 * r * q, y - r - 12, 1.8, C_GO, .9); }
  if (e.frz > 0) GFX.spr(SP.hexo, x, y, r * 1.3, .5, colr('#9be8ff'), .9, .3); else if (e.wardT > 0) GFX.ring(x, y, r * 1.25, 1.2, colr('#5f9dff'), .7);
}
/* jagged electric line, re-rolled every frame */
function bz(x0, y0, x1, y1, c, w, a, seg = 0) { const dx = x1 - x0, dy = y1 - y0, L = hyp(dx, dy) || 1, n = seg || clamp(Math.round(L / 26), 2, 9), nx = -dy / L, ny = dx / L; let px = x0, py = y0; for (let i = 1; i <= n; i++) { const t = i / n, o = i === n ? 0 : rnd(-1, 1) * Math.min(15, L * .14), x = x0 + dx * t + nx * o, y = y0 + dy * t + ny * o; GFX.beam(px, py, x, y, w, c, a); px = x; py = y; } }
/* what glows this frame lights the city below, and throws shadows from anything solid */
function lights() {
  if (!P.dead) GFX.light(P.x, P.y, 270, P.col, 1.05); let f1 = null; for (const p of PT.a) if (p.k === 4) { const k = p.t / p.life; GFX.light(p.x, p.y, p.r * 2.4 + 50, p.c, k * 1.5 * p.a); if (p.r > 55 && (!f1 || p.r * k > f1.q)) f1 = { x: p.x, y: p.y, q: p.r * k, r: p.r * 3.2 }; }
  for (const b of BL.a) if (b.k === 1 && b.w > 4) GFX.light((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 260, b.c, b.t / b.life); for (const w of WV.a) GFX.light(w.x, w.y, w.r * 1.3 + 60, w.c, 1 - w.r / w.R); if (run.boss) GFX.light(run.boss.x, run.boss.y, 380, run.boss.c, .95); if (run.boss2 && !run.boss2.dead) GFX.light(run.boss2.x, run.boss2.y, 300, run.boss2.c, 1);
  for (const p of PK.a) if (p.k === 'cache' || p.k === 'relic') GFX.light(p.x, p.y, 170, p.k === 'relic' ? C_MAG : C_GO, .9);
  if (GFX.quality < 1) return; let n = 0; for (const l of f1 ? [{ x: P.x, y: P.y, r: 210 }, f1] : [{ x: P.x, y: P.y, r: 210 }]) for (const e of near(l.x, l.y, l.r)) { if (e.r < 12 || n > 60 || e.hid) continue; const dx = e.x - l.x, dy = e.y - l.y, d = hyp(dx, dy); if (d < 14) continue; n++; GFX.cast(e.x, e.y, e.r * 1.1, 30 + e.r * 2.2, Math.atan2(dy, dx), .55 * (1 - d / (l.r + e.r))); }
}
function drawWorld() {
  const T = GFX.time, load = BL.a.length + PT.a.length * .05 + WV.a.length * 3, bright = (.55 + .45 * Save.d.set.fx) * clamp(1.2 - load / 190, .5, 1); /* a crowded screen dims its own effects */
  for (const z of ZN.a) { const k = Math.min(1, z.t / z.life * 2); if (z.line) { GFX.beam(z.x, z.y, z.line[0], z.line[1], z.r * .8, z.c, .28 * k, 1); } else { GFX.glow(z.x, z.y, z.r * 1.5, z.c, .42 * k * bright); GFX.ring(z.x, z.y, z.r * .92, 1, z.c, .35 * k); } }
  lights(); World.under(); Boss.draw();
  const b = run.beacon; if (b) { const k = .75 + .25 * Math.sin(T * 4); GFX.dash(b.x, b.y, 58, 1.8, C_GO, .9 * k, 16, .08); GFX.glow(b.x, b.y, 90, C_GO, .22 + b.p * .3); if (b.p > 0) GFX.ring(b.x, b.y, 58 * b.p, 2, C_GO, .9, .22); GFX.beam(b.x, b.y, b.x, b.y - 420, 3 + b.p * 5, C_GO, .35 * k); GFX.spr(SP.crown, b.x, b.y, 15, T * 2, C_GO, 1); }
  for (const g of GM.a) { const i = g.v > 11 ? 2 : g.v > 3 ? 1 : 0, r = [5, 6.5, 8.5][i] * (1 + Math.sin(g.t * 5) * .1); GFX.spr(i === 2 ? SP.gemB : SP.gem, g.x, g.y, r, i === 2 ? g.t : Math.sin(g.t * 2) * .2, GEMC[i], 1, .7); }
  for (const p of PK.a) { const y = p.y + Math.sin(p.t * 3) * 2.5, s = p.t < .3 ? easeBack(p.t / .3) : 1; if (p.k === 'cache' || p.k === 'relic') { const c = p.k === 'relic' ? C_MAG : C_GO; GFX.glow(p.x, y, 46, c, .5); GFX.beam(p.x, y, p.x, y - 300, 3, c, .4); GFX.spr(SP.cache, p.x, y, 15 * s, Math.sin(p.t) * .15, c, 1, .9); GFX.spr(SP.crown, p.x, y, 23 * s, p.t * 1.5, c, .8); } else { const q = { med: [SP.med, C_LIME, 9], magnet: [SP.magnet, colr(COL.blue), 10], purge: [SP.purge, colr(COL.org), 11], lumen: [SP.lumen, C_GO, 7.5] }[p.k]; GFX.glow(p.x, y, q[2] * 2.6, q[1], .3); GFX.spr(q[0], p.x, y, q[2] * s, p.k === 'lumen' ? p.t * 2 : 0, q[1], 1, .8); } }
  Weapons.under(); for (const e of E.a) if (!e.dead) drawEnemy(e); if (run.cine && run.cine.k === 'out' && !run.cine.b) { const e = run.cine.e, k = run.cine.t / run.cine.T, x = e.x, y = e.y; e.x += rnd(-5, 5) * k; e.y += rnd(-5, 5) * k; e.flash = Math.random() < .5 ? k : 0; e.t += .02; drawEnemy(e); e.x = x; e.y = y; GFX.glow(x, y, 160 + 260 * k, WHITE, .3 + k * .5); if (Math.random() < .5) { const a = rnd(TAU); GFX.beam(x, y, x + Math.cos(a) * 520, y + Math.sin(a) * 520, 3 + k * 9, WHITE, .7); } }
  Weapons.draw(bright); if (run.fus.length && !P.dead) Fusion.draw();
  for (const w of WV.a) { const k = 1 - w.r / w.R; GFX.ring(w.x, w.y, w.r, 3 + 7 * k, w.c, (.35 + .65 * k) * bright, .14 * k); }
  for (const q of BL.a) { const k = q.t / q.life; if (q.k === 0) bz(q.x0, q.y0, q.x1, q.y1, q.c, q.w * (.4 + .6 * k), k * bright); else if (q.k === 1) GFX.beam(q.x0, q.y0, q.x1, q.y1, q.w * (.15 + .85 * k), q.c, Math.min(1, k * 1.6) * bright); else { const f = q.fol, x = f ? f.x : q.x0, y = f ? f.y : q.y0; GFX.slash(x, y, q.x1 * (1.05 - k * .12), q.y1 + (1 - k) * .5 * q.d, q.h * (1.1 - k * .35), q.w * (.35 + .65 * k), q.c, Math.min(1, k * 1.7) * bright, q.d); } }
  /* hazards sit above player effects so danger always reads */
  for (const h of HZ.a) { const on = h.t >= h.warn, k = clamp(h.t / h.warn, 0, 1); if (h.k === 'blast') { if (!on) { GFX.ring(h.x, h.y, h.len, 1.6, HOT, .9, .1); GFX.ring(h.x, h.y, h.len * k, 1.4, HOT, .8, .2 * k); } continue; } let x0 = h.x + Math.cos(h.ang) * h.off, y0 = h.y + Math.sin(h.ang) * h.off, x1 = h.x + Math.cos(h.ang) * h.len, y1 = h.y + Math.sin(h.ang) * h.len; if (h.to) { x0 = h.x; y0 = h.y; x1 = h.to.x; y1 = h.to.y; } if (on) { const f = Math.min(1, (h.warn + h.life - h.t) * 5, (h.t - h.warn) * 9 + .2); GFX.beam(x0, y0, x1, y1, h.w * 1.5 * f, h.c, 1, 1); } else GFX.beam(x0, y0, x1, y1, 1.4 + (T * 14 % 1 < .5 ? .8 : 0), h.c, .25 + .45 * k); }
  for (const p of PT.a) { const k = p.t / p.life; switch (p.k) { case 0: { const v = hyp(p.vx, p.vy), l = p.r * (.35 + v * .013); GFX.spr(SP.shard, p.x, p.y, l, p.rot, p.c, k * p.a, 0, 0, Math.min(1, p.r * .8 / l)); break; } case 1: GFX.spr(SP.shard, p.x, p.y, p.r * 1.1, p.rot, p.c, k * p.a); break; case 2: GFX.dot(p.x, p.y, p.r * (.4 + k), p.c, k * p.a * .8); break; case 3: { const e = easeOut(1 - k); GFX.ring(p.x, p.y, p.r * (.25 + .75 * e), 1 + 4 * k, p.c, k * p.a * bright); break; } case 4: GFX.glow(p.x, p.y, p.r * (1.1 - k * .3), p.c, k * k * p.a * bright); break; case 5: GFX.spr(SP[run.hero], p.x, p.y, p.r, p.rot, p.c, k * .55); break; case 6: GFX.piece(p.s, p.i, p.j, p.m, p.x, p.y, p.r, p.rot, p.c, Math.min(1, k * 1.8), Math.max(0, k - .7) * 2.6); break; } }
  drawPlayer();
  for (const x of EB.a) { const pu = 1 + Math.sin(x.t * 14) * .1; if (x.k === 1) GFX.spr(SP.eneedle, x.x, x.y, x.r * 1.45 * pu, Math.atan2(x.vy, x.vx), HOT, 1, 1); else GFX.spr(SP.ebul, x.x, x.y, x.r * 1.12 * pu, 0, HOT, 1, 1); }
  const crowd = 1 - Math.min(.4, NM.a.length / 160); for (const n of NM.a) { const k = n.t / n.life, s = (n.crit ? 13 : 8.5) * crowd * (1 + Math.max(0, k - .8) * (n.crit ? 4 : 2)); let v = Math.round(n.v); v = v >= 1e4 ? Math.round(v / 1e3) + 'k' : String(Math.max(1, v)); GFX.text(n.crit ? v + '!' : v, n.x, n.y, s, n.crit ? C_GO : n.c, Math.min(1, k * 2.2) * (n.crit ? .95 : .75) * crowd); }
  /* pointers to things off screen */
  const pt = (x, y, c) => { const dx = x - cam.x, dy = y - cam.y, w = cam.w / 2 - 20, h = cam.h / 2 - 96; if (Math.abs(dx) < w && Math.abs(dy) < h) return; const k = Math.min(w / Math.abs(dx || 1), h / Math.abs(dy || 1)); GFX.spr(SP.arrow, cam.x + dx * k, cam.y + dy * k, 8.5 + Math.sin(T * 6), Math.atan2(dy, dx), c, .95); };
  if (b) pt(b.x, b.y, C_GO); for (const p of PK.a) if (p.k === 'cache' || p.k === 'relic') pt(p.x, p.y, p.k === 'relic' ? C_MAG : C_GO); if (run.boss) pt(run.boss.x, run.boss.y, HOT); for (const e of E.a) if (e.elite) pt(e.x, e.y, colr(COL.org));
}
function drawPlayer() {
  if (P.dead) return; const c = P.col, x = P.x, y = P.y, blink = P.inv > 0 && P.dashT <= 0 && P.ultOn <= 0 && (GFX.time * 16 % 1) < .4; GFX.shade(x, y, 40, .8); GFX.glow(x, y, 42, c, .3); if (P.shield > 0) GFX.bubble(x, y, 21, C_CY, .95);
  const v = Math.min(1, hyp(P.vx, P.vy) / 150), cs = Math.cos(P.rot), sn = Math.sin(P.rot), f = (9 + rnd(4)) * v; if (v > .1) GFX.beam(x - cs * 9, y - sn * 9, x - cs * (11 + f), y - sn * (11 + f), 3, c, .9);
  GFX.spr(SP[run.hero], x, y, 13.5, P.rot, c, blink ? .35 : 1, 1, P.dashT > 0 ? .8 : 0, 1 - Math.abs(P.bank) * .25);
  const q = clamp(P.hp / P.max, 0, 1), w = 17, Y = y + 23; GFX.beam(x - w, Y, x + w, Y, 1.7, [.2, .25, .4], .7); if (q > 0) GFX.beam(x - w, Y, x - w + 2 * w * q, Y, 1.9, q < .3 ? C_RED : q < .6 ? C_GO : C_LIME, 1);
  for (let i = 0; i < S.dashn; i++) { const on = i < P.dashC, X = x + (i - (S.dashn - 1) / 2) * 9; GFX.beam(X - 2.6, Y + 5.5, X + (on ? 2.6 : -2.6 + 5.2 * (i === P.dashC ? P.dashR : 0)), Y + 5.5, 1.2, C_CY, on ? 1 : .5); }
}
