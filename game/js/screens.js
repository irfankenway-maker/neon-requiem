'use strict';
/* Screens added on top of ui.js: the run map and its stops, the bar, and the overlays for boss scenes. */
(() => {
  const X = UI.x, { show, paused, act, lock, lum } = X, $ = id => document.getElementById(id), tap = () => AU.play('tap', .35);
  /* ---------- the run map ---------- */
  let ps = 0;
  function map(keep) {
    if (!keep || !Route.open(ps) || ps >= Route.row().length) { const r = Route.row(); ps = r.length === 1 ? 0 : [1, 0, 2].find(i => i < r.length && Route.open(i)) || 0; }
    run.mapOpen = true; paused('map'); Save.d.run = packRun(); const r = run.route, rows = [r.a, r.b, r.dest];
    const cell = (k, i, y) => { const D = y === 2 ? ACTS[k] : NODES[k], cur = r.at === y, on = cur && Route.open(i), got = r.got[y] === i, nm = y === 2 ? D.name : D.n; return `<button class="mn ${on ? 'on' : ''} ${got ? 'got' : ''} ${on && ps === i ? 'sel' : ''} ${y === 2 ? 'dst' : ''}" style="--c:${D.col}" ${on ? `data-a="mpick" data-v="${i}"` : 'disabled'} aria-label="${nm}"><b>${svg(got ? 'check' : D.ic)}</b><span>${nm}</span></button>`; };
    const X1 = (y, i) => rows[y].length === 1 ? 150 : rows[y].length === 2 ? 100 + i * 100 : 50 + i * 100, Y1 = y => 250 - y * 100; let ln = '';
    for (let y = 0; y < 2; y++) rows[y].forEach((k, i) => rows[y + 1].forEach((_, j) => { if (y === 0 && Math.abs(i - j) > 1) return; const hot = r.got[y] === i && r.at === y + 1 || r.got[y] === i && r.got[y + 1] === j; ln += `<line x1="${X1(y, i)}" y1="${Y1(y)}" x2="${X1(y + 1, j)}" y2="${Y1(y + 1)}" class="${hot ? 'hot' : ''}"/>`; }));
    const k = Route.row()[ps], D = r.at === 2 ? ACTS[k] : NODES[k], nm = r.at === 2 ? D.name : D.n, desc = r.at === 2 ? D.desc + ' Boss: ' + ENEMIES[D.boss].name + '.' : D.d;
    show('solid mapv', `<div class="bar"><span class="hpb">${svg('heart')}${Math.ceil(P.hp)}/${P.max}</span><h2>${r.at === 2 ? 'Next district' : 'Choose a route'}</h2>${lum(run.lumen)}</div><div class="mapb"><svg viewBox="0 0 300 300" preserveAspectRatio="none">${ln}</svg>${[2, 1, 0].map(y => `<div class="mr">${rows[y].map((k, i) => cell(k, i, y)).join('')}</div>`).join('')}</div><div class="det cut" style="--c:${D.col}"><h3>${nm}</h3><p>${desc}</p><button class="btn main cut" data-a="mgo">${r.at === 2 ? 'Travel' : 'Go'}</button></div>`); lock(keep ? 0 : 350);
  }
  act.mpick = i => { if (+i === ps) return act.mgo(); ps = +i; tap(); map(true); };
  act.mgo = () => { AU.play('card', .6); Route.choose(ps); };
  UI.map = map; UI.leave = () => X.resume();
  /* what a stop pays out, then back to the map */
  UI.reward = k => { if (k === 'relic') UI.relic(); else if (k === 'cache') UI.cache(); else X.next(); };
  const opt = (a, v, ic, col, t, d, tag, off) => `<button class="li op" style="--c:${col}" data-a="${a}" data-v="${v}" ${off ? 'disabled' : ''}>${svg(ic)}<div><h3>${t}</h3><p>${d}</p></div><span class="rw">${tag || ''}</span></button>`;
  let sk = '', si = 0;
  function stop(k, i) {
    sk = k; si = i; run.stopK = [k, i]; const r = run.route, N = NODES[k]; let h = '', foot = '';
    if (k === 'shop') { h = r.shop.map(g => { const G1 = GOODS[g], p = price(g), s = r.sold[g]; return opt('sbuy', g, s ? 'check' : G1.ic, G1.col, G1.n, G1.d, s ? 'Sold' : `${svg('coin')}${p}`, s || run.lumen < p); }).join(''); foot = 'Leave the market'; }
    if (k === 'event') { const E1 = HAPPEN[r.ev % HAPPEN.length]; h = `<p class="tale">${E1.x}</p>` + E1.o.map((o, j) => opt('spick', j, j ? 'drop' : 'star', j ? COL.teal : COL.mag, o[0], o[1], '', o[3] && !o[3]())).join(''); }
    if (k === 'safe') h = opt('spick', 0, 'heart', COL.lime, 'Rest', 'Restore all health.') + opt('spick', 1, 'dice', COL.vio, 'Plan', '+2 rerolls and +1 delete this run.') + opt('spick', 2, 'star', COL.gold, 'Train', 'Gain one level.');
    if (k === 'forge') { const f = Fusion.options(), up = run.weps.filter(w => !w.evo && w.lv < 8), ev = Up.evoReady(); h = f.slice(0, 6).map((c, j) => { const F = Fusion.info(c); return opt('sfuse', j, c.a, F.col, F.name, F.tag + '. ' + FUS[Fusion.key(c.a, c.b)][1], 'Fuse'); }).join('') + ev.map(w => opt('sevo', w.id, w.id, COL.gold, WEAPONS[w.id].evo.name, WEAPONS[w.id].evo.desc, 'Evolve')).join('') + up.map(w => opt('sup', w.id, w.id, WEAPONS[w.id].col, WEAPONS[w.id].name, 'Raise it two levels.', w.lv + ' to ' + Math.min(8, w.lv + 2))).join(''); if (!h) h = opt('spick', 0, 'fire', COL.org, 'Overclock', 'Nothing left to forge. Permanent +9% damage this run.'); }
    show('solid', `<div class="bar"><span class="hpb">${svg('heart')}${Math.ceil(P.hp)}/${P.max}</span><h2>${k === 'event' ? HAPPEN[r.ev % HAPPEN.length].t : N.n}</h2>${lum(run.lumen)}</div><div class="scroll">${h}</div>${foot ? `<button class="btn main cut" data-a="sleave">${foot}</button>` : ''}`); lock(250);
  }
  const price = g => Math.round(GOODS[g].p * (1 + .2 * (run.bossI - 1)));
  UI.stop = stop; const fin = pay => { Route.done(si); AU.play('buy', .6); UI.gear(); UI.reward(pay); };
  act.sleave = () => { tap(); Route.done(si); X.next(); };
  act.sbuy = g => { const r = run.route, p = price(g); if (r.sold[g] || run.lumen < p) return; run.lumen -= p; r.sold[g] = 1; AU.play('buy', .7); const pay = GOODS[g].f(); if (pay || run.pend) UI.reward(pay); else stop('shop', si); };
  act.spick = j => { j = +j; let pay; if (sk === 'event') { const o = HAPPEN[run.route.ev % HAPPEN.length].o[j]; if (o[3] && !o[3]()) return; pay = o[2](); } else if (sk === 'safe') { if (j === 0) P.hp = P.max; else if (j === 1) { run.reroll += 2; run.ban++; } else Route.grant(1); } else { run.over += 3; calc(); } fin(typeof pay === 'string' ? pay : ''); };
  act.sfuse = j => { const c = Fusion.options()[+j]; if (!c) return; Fusion.take(c); Route.done(si); X.evolve(c, X.next); };
  act.sevo = id => { Up.take({ k: 'e', id }); Route.done(si); X.evolve(id, X.next); };
  act.sup = id => { const w = Up.get(id); w.lv = Math.min(8, w.lv + 2); Weapons.calc(w); fin(''); };
  /* back from a card or cache: the market stays open, everything else returns to the map */
  UI.back2map = () => { if (run.stopK && run.stopK[0] === 'shop' && run.route && run.route.at === 1 && run.route.got[1] === undefined) stop('shop', run.stopK[1]); else { run.stopK = null; map(); } };

  /* ---------- boss scenes ---------- */
  const cn = document.createElement('div'); cn.id = 'cine'; document.body.appendChild(cn);
  UI.cine = (k, n, e, q) => { cn.className = k ? 'on ' + k : ''; document.body.classList.toggle('scene', !!k); if (k === 'in') cn.innerHTML = `<div class="cc"><small>${e}</small><h2>${n}</h2><p>${q}</p></div>`; else if (k === 'kill') cn.innerHTML = `<div class="cc k"><h2>${n}</h2><p>${e}</p></div>`; else cn.innerHTML = ''; };
  cn.addEventListener('pointerdown', () => { if (run && run.cine) Boss.skip(); });
  UI.phase = (t, n, c) => X.float('phase', `<small>${n ? 'Phase ' + n : 'On your route'}</small><h2>${t}</h2>`, 2100, c);
  UI.timer = v => { let t = $('ntm'); if (!t) { t = document.createElement('div'); t.id = 'ntm'; $('fxl').before(t); } if (t.textContent !== String(v)) t.textContent = v; };
  UI.radio = (n, c, t) => X.float('radio', `<b>${n}</b>${t}`, 4600, c);

  /* ---------- the bar ---------- */
  const HAIR = { vesper: '<path d="M13 30Q12 9 30 9T47 30L43 24Q30 16 17 25Z"/>', ronin: '<path d="M14 27Q15 10 30 10T46 27L30 21Z"/><path d="M40 12l11-8-4 13z"/>', volt: '<path d="M14 26l-4-13 9 5 2-12 8 9 7-10 3 11 9-4-3 14q-16-9-31 0z"/>', hive: '<path d="M14 27Q14 12 30 12T46 27Q30 17 14 27Z"/><path d="M22 13L15 2M38 13L45 2" fill="none" stroke="currentColor" stroke-width="2"/>', prism: '<path d="M12 40L15 14 30 6 45 14 48 40 41 24 30 18 19 24Z"/>', nullp: '<path d="M11 44Q8 6 30 6T49 44L43 27Q30 15 17 27Z"/>', mara: '<path d="M13 32Q11 10 30 10T47 32Q41 19 30 20T13 32Z"/><circle cx="30" cy="8" r="6"/>' };
  const EYES = { ronin: '<path d="M19 29h22" stroke="currentColor" stroke-width="3"/>', nullp: '', prism: '<path d="M20 27l8 3-8 3zM40 27l-8 3 8 3z"/>', hive: '<circle cx="24" cy="30" r="2.6"/><circle cx="36" cy="30" r="2.6"/><circle cx="30" cy="25" r="1.6"/>' };
  const bust = id => `<svg class="bust" viewBox="0 0 60 72" aria-hidden="true"><path class="bd" d="M4 72Q5 51 22 48V42Q15 37 15 27 15 13 30 13T45 27Q45 37 38 42V48Q55 51 56 72Z"/><path class="ln" d="M4 72Q5 51 22 48V42Q15 37 15 27M45 27Q45 37 38 42V48Q55 51 56 72"/><g>${HAIR[id]}${EYES[id] ?? '<circle cx="24" cy="30" r="2"/><circle cx="36" cy="30" r="2"/>'}</g></svg>`;
  const who = Object.keys(HEROES).concat('mara'), nm = id => id === 'mara' ? 'Mara' : HEROES[id].name, cl = id => id === 'mara' ? COL.gold : HEROES[id].col; let bs = 'mara';
  function bar() {
    G.state = 'menu'; const d = Save.d, id = bs, c = cl(id), ch = Story.chapter(), b = Story.bond(id), hr = id === 'mara' || Story.here(id), dr = DRINKS[id], op = Story.drinkOpen(id), next = CHAPTERS[d.sig];
    let body = ''; if (id === 'mara') body = `<p>${ch ? 'She has something to tell you: ' + ch.t + '.' : next ? 'Next story: ' + next.h.toLowerCase() + '.' : d.ending === 1 ? 'The song has ended. She keeps the lights on anyway.' : 'She keeps it running, for you.'}</p>`; else body = hr ? `<span class="mt">${[0, 1, 2, 3, 4].map(i => `<i class="${i < b ? 'y' : ''}"></i>`).join('')}</span><p>${b >= 5 ? 'You know each other well.' : 'Next: ' + Story.GIFT[b + 1].replace('Drink unlocked', 'unlocks the drink ' + dr.n) + '.'}</p>` : '<p>Has not come in yet. Break more bosses.</p>';
    show('solid barv', `<div class="bar"><button class="icb" data-a="menu" aria-label="Back">${svg('back')}</button><h2 class="sign">The Last Frequency</h2><span class="lum" aria-label="${d.tok} rounds to share">${svg('drop')}<span>${d.tok}</span></span></div><div class="room"><div class="win"><i></i></div><div class="folk">${who.map(k => { const h = k === 'mara' || Story.here(k), nw = k === 'mara' ? !!ch : h && d.tok > 0 && Story.bond(k) < 5; return `<button class="${h ? '' : 'gone'} ${k === id ? 'sel' : ''}" style="--c:${cl(k)}" data-a="bsel" data-v="${k}" aria-label="${nm(k)}">${nw ? '<em></em>' : ''}${bust(k)}<span>${h ? nm(k) : '...'}</span></button>`; }).join('')}</div></div><div class="det cut" style="--c:${c}"><h3>${hr ? nm(id) : 'Empty stool'} <span style="color:var(--c)">${id === 'mara' ? 'Barkeep' : hr ? HEROES[id].role : ''}</span></h3>${body}${op ? `<p class="ev"><b>${dr.n}.</b> ${dr.d}</p>` : ''}<div class="row">${id === 'mara' ? `<button class="btn cut main" data-a="btale" ${ch ? '' : 'disabled'}>Listen</button>` : `<button class="btn cut main" data-a="btalk" ${hr && b < 5 && d.tok > 0 ? '' : 'disabled'}>${b >= 5 ? 'Bond complete' : d.tok > 0 ? 'Talk' : 'Finish a run first'}</button>`}${op ? `<button class="btn cut gold" data-a="bdrink">${d.drink === id ? 'Put it down' : 'Order'}</button>` : ''}</div></div><p class="note" style="text-align:center">${d.drink ? 'Your drink: ' + DRINKS[d.drink].n + '. It lasts until you change it.' : 'Each finished run gives you two rounds to share.'}</p>`);
  }
  act.bar = () => { tap(); bar(); }; act.bsel = k => { bs = k; tap(); bar(); }; act.bdrink = () => { Save.d.drink = Save.d.drink === bs ? null : bs; AU.play('buy', .5, .8); Save.commit(); bar(); };
  let tk = null;
  function lines() { const t = tk, end = t.i >= t.l.length - 1, L = t.l.slice(0, t.i + 1); show('solid talkv', `<div class="face" style="--c:${cl(t.id)}">${bust(t.id)}</div><h2 class="ttl" style="--c:${cl(t.id)}">${t.t || nm(t.id)}</h2><div class="say" style="--c:${cl(t.id)}">${L.map((s, i) => `<p class="${s[0] === '>' ? 'me' : ''} ${i === t.i ? 'new' : ''}">${s.replace(/^>/, '')}</p>`).join('')}${end && t.g ? `<p class="gift">${t.g}</p>` : ''}</div>${end && t.end ? `<div class="row"><button class="btn cut" data-a="bend" data-v="1">Let it end</button><button class="btn cut gold" data-a="bend" data-v="2">Leave it running</button></div>` : `<button class="btn main cut" data-a="bnext">${end ? 'Back to the bar' : 'Next'}</button>`}`); }
  act.btalk = () => { const r = Story.talk(bs); if (!r) return; AU.play('reveal', .4); tk = { id: bs, i: 0, l: r.l, g: r.g }; lines(); };
  act.btale = () => { const c = Story.chapter(); if (!c) return; AU.play('reveal', .5); tk = { id: 'mara', i: 0, l: c.l, t: c.t, tale: 1, end: c.end, g: Save.d.sig === 0 ? 'Drink unlocked: ' + DRINKS.mara.n : '' }; lines(); };
  act.bnext = () => { tap(); if (tk.i < tk.l.length - 1) { tk.i++; lines(); return; } if (tk.tale) { Save.d.sig++; Save.commit(); } bar(); };
  act.bend = v => { v = +v; Save.d.ending = v; Save.d.sig++; Save.commit(); AU.play('win', .8); tk = { id: 'mara', i: 0, t: v === 1 ? 'The last note' : 'Still playing', l: v === 1 ? ['All right. I will bring the fader down slowly. She would have liked that.', 'Vesper is looking at the harbor. Ronin has put the sword on the counter. Nobody is afraid. You did that.', 'And if you ever sit down here again, well. I never could throw out a tape.'] : ['Good. I hoped you would say that. I would never have said so.', 'Vesper says the lamps on the harbor wall are lit. Forty-two of them now.', 'Go on, then. It is a good night for it.'] }; lines(); };
  UI.bar = bar;
})();
