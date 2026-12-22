'use strict';
/* Input, main loop, boot. */
const Input = (() => {
  const el = document.getElementById('touch'), st = document.getElementById('stick'), kn = st.firstChild, keys = {}; let id = null, bx = 0, by = 0, x = 0, y = 0, t0 = 0, ox = 0, oy = 0; const v = { x: 0, y: 0 }, R = 46;
  const place = () => { st.style.transform = `translate(${bx}px,${by}px)`; const dx = x - bx, dy = y - by; kn.style.transform = `translate(${dx}px,${dy}px)`; };
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); AU.unlock(); if (G.state !== 'play') return;
    if (id !== null) { const q = vec(); dash(q.x, q.y); return; } id = e.pointerId; bx = x = ox = e.clientX; by = y = oy = e.clientY; t0 = performance.now(); st.hidden = false; place();
  });
  const move = e => { if (e.pointerId !== id) return; x = e.clientX; y = e.clientY; const dx = x - bx, dy = y - by, l = hyp(dx, dy); if (l > R) { bx = x - dx / l * R; by = y - dy / l * R; } place(); };
  addEventListener('pointermove', move, { passive: true });
  const up = e => { if (e.pointerId !== id) return; const t = performance.now() - t0, dx = e.clientX - ox, dy = e.clientY - oy, l = hyp(dx, dy); id = null; st.hidden = true; if (G.state === 'play' && t < 210) { if (l > 26) dash(dx, dy); else if (l < 12) dash(0, 0); } };
  addEventListener('pointerup', up); addEventListener('pointercancel', e => { if (e.pointerId === id) { id = null; st.hidden = true; } });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => { if (e.repeat) return; AU.unlock(); keys[e.code] = 1; if (e.code === 'Space') { e.preventDefault(); const q = vec(); dash(q.x, q.y); } if (e.code === 'KeyE' || e.code === 'KeyQ') Weapons.ult(); if (e.code === 'Escape' || e.code === 'KeyP') { if (G.state === 'play') UI.pause(); else if (G.state === 'pause') UI.resume(); } if (/^Digit[1-4]$/.test(e.code)) UI.key(+e.code[5]); });
  addEventListener('keyup', e => keys[e.code] = 0); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
  function vec() { if (Input.bot) return Input.bot(); const pv = typeof Pad !== 'undefined' && Pad.vec(); if (pv) return pv; v.x = v.y = 0; if (id !== null) { const dx = x - bx, dy = y - by, l = hyp(dx, dy); if (l > 5) { const m = Math.min(1, (l - 3) / 22); v.x = dx / l * m; v.y = dy / l * m; } } else { v.x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); v.y = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0); const l = hyp(v.x, v.y); if (l > 1) { v.x /= l; v.y /= l; } } return v; }
  return { vec, reset() { id = null; st.hidden = true; }, bot: null };
})();

/* ---------- quality ---------- */
let fT = 0, fN = 0, autoQ = 2, slowN = 0, before = 0, capped = false;
function applyQuality() { const q = Save.d.set.q; GFX.keepCity = q === 'auto'; GFX.setQuality(q === 'auto' ? autoQ : +q); }
function measure(ms) { if (Save.d.set.q !== 'auto' || G.state !== 'play' || ms > 120 || capped) return; fT += ms; if (++fN < 80) return; const a = fT / fN; fT = fN = 0;
  /* If even the lowest setting did not speed things up, the device limits the frame rate (battery saver does), so go back up. */
  if (before && autoQ === 0) { if (a > 22 && a > before * .9) { capped = true; autoQ = 2; applyQuality(); return; } before = 0; }
  if (a > 22) { if (++slowN > 1 && autoQ > 0) { before = before || a; autoQ--; slowN = 0; applyQuality(); } } else slowN = 0; }

/* ---------- title scene ---------- */
const deco = Array.from({ length: 16 }, (_, i) => ({ k: ['mote', 'weaver', 'brute', 'splitter', 'spinner', 'phantom', 'dasher', 'shielder'][i % 8], x: rnd(-260, 260), y: rnd(-480, 480), a: rnd(TAU), r: rnd(9, 20), s: rnd(8, 22), w: rnd(-.6, .6) })); let mT = 0, mR = 2;
function drawMenu(dt) {
  mT += dt; cam.x += 14 * dt; cam.y -= 22 * dt; mR -= dt; if (mR <= 0) { mR = rnd(1.4, 3); const x = cam.x + rnd(-180, 180), y = cam.y + rnd(-380, 380); GFX.force(x, y, 160, rnd(380, 800)); }
  for (const d of deco) { d.x += Math.cos(d.a) * d.s * dt; d.y += Math.sin(d.a) * d.s * dt; const w = cam.w / 2 + 40, h = cam.h / 2 + 40; if (d.x > w) d.x = -w; if (d.x < -w) d.x = w; if (d.y > h) d.y = -h; if (d.y < -h) d.y = h; const c = colr(ENEMIES[d.k].col); GFX.spr(SP[d.k], cam.x + d.x, cam.y + d.y, d.r, mT * d.w + d.a, c, .42, .5); }
  const id = UI.heroView, H = HEROES[id], c = colr(H.col), own = Save.d.heroes[id]; UI.swapT = Math.min(1, UI.swapT + dt * 3.2); const k = easeBack(UI.swapT), x = cam.x + cam.w * UI.ship.x, z = UI.ship.s, y = cam.y + cam.h * UI.ship.y + Math.sin(mT * 1.6) * 6 * z, R = 52 * k * z * (own ? 1 : .9), al = own ? 1 : .38;
  GFX.glow(x, y, 170 * z, c, .32 * al); GFX.dash(x, y, 92 * k * z, 1.3, c, .5 * al, 24, .03); GFX.ring(x, y, (78 * k + GFX.fx.beat * 8) * z, 1.1, c, .55 * al, .05); GFX.dash(x, y, 112 * k * z, 1, C_MAG, .35 * al, 8, -.05);
  const f = (30 + rnd(14)) * z; GFX.beam(x, y + R * .55, x, y + R * .55 + f, 7 * z, c, .8 * al); GFX.spr(SP[id], x, y, R, -PI / 2 + Math.sin(mT * .9) * .12, c, al, 1, 0, 1 - Math.abs(Math.sin(mT * .9)) * .1); if (Math.random() < .8) part(2, x + rnd(-8, 8), y + R * .8, rnd(-14, 14), rnd(80, 170), rnd(4, 8), .8, c, .8 * al, 1);
  for (let i = PT.a.length - 1; i >= 0; i--) { const p = PT.a[i]; p.t -= dt; if (p.t <= 0) { PT.drop(i); continue; } p.x += p.vx * dt; p.y += p.vy * dt; const q = p.t / p.life; if (p.k === 2) GFX.dot(p.x, p.y, p.r * (.4 + q), p.c, q * p.a * .8); }
}

/* ---------- loop ---------- */
let lastT = 0, saveT = 0;
function frame(now) {
  requestAnimationFrame(frame); const ms = now - lastT; lastT = now; if (document.hidden) return; const dt = clamp(ms / 1000, .001, .066); measure(ms); palStep(dt); if (AU.beat()) GFX.fx.beat = 1; GFX.begin();
  try {
    if (G.state === 'play') { const n = dt > .034 ? 2 : 1; for (let i = 0; i < n && G.state === 'play'; i++) step(dt / n, Input.vec()); if (run && G.state === 'play') UI.tut(dt); saveT += dt; if (saveT > 15) { saveT = 0; if (run && P && !P.dead && !run.over_ && !run.cine && !(run.winT > 0)) { Save.d.run = packRun(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(Save.d)); } catch (e) { } } } }
    shakeStep(dt); if (run && P) { drawWorld(); UI.tick(); } else drawMenu(dt);
  } catch (e) { if (!frame.err) { frame.err = e; console.error(e); } }
  GFX.end(dt, Save.d.set);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.state === 'play') UI.pause(); AU.sleep(); } else { lastT = performance.now(); AU.wake(); } });
let rsT = 0; addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(() => { GFX.resize(); UI.place(); }, 60); });
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
/* Android app shell calls this for the back button. Returns true when handled. */
window.onAppBack = () => { if (G.state === 'play') { UI.pause(); return true; } if (G.state === 'pause') { UI.resume(); return true; } const b = document.querySelector('[data-a=back],[data-a=menu]'); if (b) { b.click(); return true; } return false; };

(async function boot() {
  try { await Promise.race([Promise.all([document.fonts.load('800 78px Orbitron', '0123'), document.fonts.load('600 17px Rajdhani', 'abc')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) { }
  let good = false; try { good = GFX.init(); } catch (e) { console.error(e); } if (!good) { document.querySelector('.boot p').textContent = 'This browser cannot run WebGL 2, which the game needs. Try the latest Chrome.'; return; }
  applyQuality(); setAct(0, true); UI.menu(); requestAnimationFrame(t => { lastT = t; frame(t); }); AU.load(); Save.linkCloud(() => { UI.refresh(); AU.vol(); applyQuality(); });
})();
