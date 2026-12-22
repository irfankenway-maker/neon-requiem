'use strict';
/* Controller and keyboard play: Steam Deck, Xbox and PlayStation pads. Also moves a highlight around every menu. */
const Pad = (() => {
  const $ui = document.getElementById('ui'), bar = document.createElement('div'); bar.id = 'padbar'; document.body.appendChild(bar);
  const DEAD = .2, prev = []; let mode = '', gp = null, cur = null, memo = null, nextMove = 0, held = '', barKey = '';
  const G1 = { a: 'A', b: 'B', x: 'X', y: 'Y', lr: 'L1 R1', t: 'L2 R2' }, G2 = { a: 'Space', b: 'Esc', x: 'R', y: 'F', lr: '', t: '' };

  function use(m) { if (mode === m) return; mode = m; document.body.classList.toggle('pad', !!m); document.body.dataset.dash = m === 'pad' ? 'A' : 'Spc'; document.body.dataset.ult = m === 'pad' ? 'X' : 'E'; if (m) refocus(); else mark(null); barKey = ''; }
  const seen = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const items = () => [...$ui.querySelectorAll('button:not([disabled]),input[type=range]')].filter(seen);
  const q = s => $ui.querySelector(s), press = s => { const b = q(s); if (b) b.click(); return !!b; };

  function mark(e) {
    if (cur && cur !== e) cur.classList.remove('pf');
    cur = e; if (!e) return; memo = [e.dataset.a, e.dataset.v, e.id]; if (!mode) return;
    e.classList.add('pf'); e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' });
  }
  /* After a screen is redrawn, stay on the same button; on a new screen, start on the main one. */
  function refocus() {
    if (!mode) return; const l = items(); if (!l.length) { cur = null; return; }
    const same = memo && l.find(e => e.dataset.a === memo[0] && e.dataset.v === memo[1] && e.id === memo[2] && (memo[0] || memo[2]));
    mark(q('.card') && !(same && cur && cur.isConnected) ? (same && same.dataset.a !== 'card' ? same : q('.card')) : same || q('.nd.sel') || q('.btn.main') || l.find(e => e.dataset.a !== 'back' && e.dataset.a !== 'menu') || l[0]);
  }
  new MutationObserver(refocus).observe($ui, { childList: true });

  function move(d) {
    if (!cur || !cur.isConnected) { refocus(); return; }
    const h = d === 'left' ? -1 : d === 'right' ? 1 : 0, v = d === 'up' ? -1 : d === 'down' ? 1 : 0;
    if (h && cur.type === 'range') { cur.value = +cur.value + h * .05; cur.dispatchEvent(new Event('input', { bubbles: true })); cur.dispatchEvent(new Event('change', { bubbles: true })); return; }
    const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bs = 1e9;
    for (const e of items()) {
      if (e === cur) continue; const r = e.getBoundingClientRect(), dx = r.left + r.width / 2 - ax, dy = r.top + r.height / 2 - ay, along = dx * h + dy * v; if (along < 6) continue;
      const gap = h ? Math.max(0, Math.max(r.top, a.top) - Math.min(r.bottom, a.bottom)) : Math.max(0, Math.max(r.left, a.left) - Math.min(r.right, a.right)), side = Math.abs(h ? dy : dx);
      if (h && gap > 30) continue; const s = along + gap * 3 + side * .35; if (s < bs) { bs = s; best = e; }
    }
    if (best) { mark(best); AU.play('tap', .18); if (best.dataset.a === 'node') best.click(); }
    else if (v) { const s = q('.scroll'); if (s) s.scrollBy({ top: v * 110, behavior: 'smooth' }); }
  }
  function go() { if (!cur || !cur.isConnected) { refocus(); return; } if (cur.dataset.a === 'node') { if (!press('.det .btn')) AU.play('deny', .3); return; } cur.click(); }
  function back() { if (G.state !== 'play') window.onAppBack(); }
  function tabs(d) {
    const t = [...$ui.querySelectorAll('[role=tab]')]; if (t.length) { const i = t.findIndex(e => e.getAttribute('aria-selected') === 'true'); t[(i + d + t.length) % t.length].click(); return; }
    press(d < 0 ? '[data-a=hprev]' : '[data-a=hnext]');
  }

  /* ---------- controller ---------- */
  function stick(i) { const x = gp.axes[i] || 0, y = gp.axes[i + 1] || 0, l = Math.hypot(x, y); if (l < DEAD) return { x: 0, y: 0 }; const m = Math.min(1, (l - DEAD) / (.9 - DEAD)); return { x: x / l * m, y: y / l * m }; }
  const down = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > .45));
  function poll(now) {
    requestAnimationFrame(poll); const l = navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected) : [];
    gp = l.find(p => p.buttons.some(b => b.pressed)) || l.find(p => gp && p.index === gp.index) || l[0] || null; hints(); if (!gp || document.hidden) return;
    const hit = i => down(i) && !prev[i], s = stick(0), r = stick(2);
    if (gp.buttons.some((b, i) => down(i)) || s.x || s.y || r.x || r.y) { use('pad'); }
    const any = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(hit); if (any.length) AU.unlock();
    if (G.state === 'play') {
      if (hit(0) || hit(1) || hit(4) || hit(5)) { const m = Input.vec(); dash(m.x, m.y); }
      if (hit(2) || hit(3) || hit(6) || hit(7)) ult();
      if (hit(9) || hit(8)) UI.pause();
    } else {
      const d = down(12) || s.y < -.5 ? 'up' : down(13) || s.y > .5 ? 'down' : down(14) || s.x < -.5 ? 'left' : down(15) || s.x > .5 ? 'right' : '';
      if (d && (d !== held || now > nextMove)) { nextMove = now + (d === held ? 95 : 340); move(d); } held = d;
      if (r.y) { const c = q('.scroll'); if (c) c.scrollTop += r.y * 16; }
      if (hit(0)) go(); else if (hit(1)) back(); else if (hit(2)) press('[data-a=reroll]'); else if (hit(3)) press('[data-a=ban]');
      else if (hit(4)) tabs(-1); else if (hit(5)) tabs(1); else if (hit(6)) press('[data-a=tdn]'); else if (hit(7)) press('[data-a=tup]');
      else if (hit(9) && G.state === 'pause') UI.resume();
    }
    for (let i = 0; i < 17; i++) prev[i] = down(i);
  }
  function ult() { if (!Weapons.ult() && P && P.ult < 100) AU.play('deny', .3); }
  addEventListener('gamepadconnected', () => use('pad'));
  addEventListener('gamepaddisconnected', () => { gp = null; if (mode === 'pad' && G.state === 'play') UI.pause(); });

  /* ---------- keyboard, also what the Deck sends in its keyboard layout ---------- */
  const DIR = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'TEXTAREA' || e.ctrlKey || e.metaKey || e.altKey) return; const d = DIR[e.code], act = /^(Space|Enter|Escape|KeyE|KeyR|KeyF|KeyQ)$/.test(e.code); if (!d && !act) return;
    if (!gp || mode !== 'pad') use('key'); if (G.state === 'play') return;
    if (d) { e.preventDefault(); move(d); return; }
    if (e.code === 'Escape' && G.state === 'pause') return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; AU.unlock();
    if (e.code === 'Space' || e.code === 'Enter') go(); else if (e.code === 'Escape' || e.code === 'KeyE') back(); else if (e.code === 'KeyR') press('[data-a=reroll]'); else if (e.code === 'KeyF') press('[data-a=ban]');
  }, true);
  addEventListener('pointerdown', () => use(''), true);

  /* ---------- button hints ---------- */
  function hints() {
    const g = mode === 'pad' ? G1 : G2, h = []; if (mode && G.state !== 'play') {
      if (q('.nd')) h.push([g.a, 'Buy']); else if (q('button')) h.push([g.a, 'Select']);
      if (q('[data-a=reroll]')) h.push([g.x, 'Reroll']); if (q('[data-a=ban]')) h.push([g.y, 'Delete']);
      if (q('[role=tab]')) h.push([g.lr, 'Tabs']); if (q('[data-a=hnext]')) h.push([g.lr, 'Pilot']); if (q('[data-a=tup]')) h.push([g.t, 'Threat']);
      if (q('[data-a=back],[data-a=menu]') || G.state === 'pause') h.push([g.b, G.state === 'pause' && !q('[data-a=back]') ? 'Resume' : 'Back']);
    }
    document.body.classList.toggle('inmenu', G.state !== 'play'); const k = h.map(x => x.join()).join('|'); if (k === barKey) return; barKey = k; bar.innerHTML = h.filter(x => x[0]).map(([b, t]) => `<span>${b.split(' ').map(c => `<b class="k${c}">${c}</b>`).join('')}${t}</span>`).join('');
  }
  requestAnimationFrame(poll);
  return {
    get on() { return !!mode; }, get mode() { return mode; },
    vec() { if (!gp || mode !== 'pad') return null; const s = stick(0); if (s.x || s.y) return s; const x = down(15) - down(14), y = down(13) - down(12), l = Math.hypot(x, y); return l ? { x: x / l, y: y / l } : null; },
    rumble(p) { const a = gp && mode === 'pad' && gp.vibrationActuator; if (!a) return; const n = Array.isArray(p) ? p.reduce((s, v) => s + v, 0) : p; a.playEffect('dual-rumble', { duration: clamp(n * 2.2, 40, 400), strongMagnitude: clamp(n / 90, .15, .9), weakMagnitude: clamp(n / 45, .25, 1) }).catch(() => { }); },
    say: (touch, pad, key) => mode === 'pad' ? pad : mode === 'key' ? key : touch
  };
})();
