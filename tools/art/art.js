/* Steam library artwork, drawn in code. draw(kind) paints one piece on the page canvas. */
const TAU = Math.PI * 2, CY = '#3df5ff', MG = '#ff2e88', GO = '#ffc84d', LI = '#8dff5a', VI = '#a45cff', RE = '#ff3b4e', BL = '#4d8dff';
let seed = 7; const R = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const poly = (n, r = 1, o = 0) => Array.from({ length: n }, (_, i) => [Math.cos(o + i / n * TAU) * r, Math.sin(o + i / n * TAU) * r]);
const mir = a => [...a, ...a.slice(1, -1).reverse().map(([x, y]) => [x, -y])];
const HULL = mir([[1, 0], [-.3, .6], [-.85, .92], [-.5, 0]]), CORE = mir([[.55, 0], [-.15, .26], [-.2, 0]]);
const FOES = [
  c => [[poly(3, 1)], [poly(3, .45, Math.PI)]], c => [[poly(4, .95)], [poly(4, .42)]], c => [[poly(6, 1)], [poly(6, .6, .52)]], c => [[poly(5, .95)], [poly(5, .4, Math.PI)]],
  c => [[poly(8, .9, .39)], [poly(4, .5, .78)]], c => [[mir([[1, 0], [.1, .3], [-.7, .9], [-.35, 0]])], [mir([[.4, 0], [-.1, .2], [-.1, 0]])]],
  c => [[Array.from({ length: 8 }, (_, i) => { const r = i % 2 ? .4 : 1, a = i / 8 * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; })], [poly(4, .2)]]
];
const FC = [MG, VI, GO, '#ff7a3d', RE, BL, '#ff5ad0'];

function make(kind) {
  const [W, H] = { capsule: [600, 900], wide: [920, 430], hero: [3840, 1240], logo: [1280, 720] }[kind], K = kind === 'hero' ? 1 : 2, cv = document.createElement('canvas'); cv.width = W * K; cv.height = H * K; document.body.replaceChildren(cv); const g = cv.getContext('2d', { willReadFrequently: true }); g.scale(K, K); g.lineJoin = g.lineCap = 'round';
  const path = (p, x, y, s, a = 0, open) => { const c = Math.cos(a), n = Math.sin(a); g.beginPath(); p.forEach(([u, v], i) => { const X = x + (u * c - v * n) * s, Y = y + (u * n + v * c) * s; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); if (!open) g.closePath(); };
  const neon = (col, w, glow = 1, al = 1) => { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = col; g.shadowColor = col; g.globalAlpha = .55 * al; g.lineWidth = w * 1.5; g.shadowBlur = w * 9 * glow * K; g.stroke(); g.globalAlpha = al; g.shadowBlur = w * 3 * glow * K; g.lineWidth = w; g.stroke(); g.shadowBlur = 0; g.strokeStyle = '#fff'; g.globalAlpha = .8 * al; g.lineWidth = w * .36; g.stroke(); g.restore(); };
  const orb = (x, y, r, col, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, col + '00'); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
  const foe = (x, y, s, a, k, al = 1) => { const [o, i] = FOES[k](), c = FC[k]; path(o[0], x, y, s, a); g.save(); g.globalAlpha = .82 * al; g.fillStyle = '#0a0520'; g.fill(); g.globalAlpha = .28 * al; g.fillStyle = c; g.fill(); g.restore(); neon(c, Math.max(1.3, s * .085), 1, al); path(i[0], x, y, s, a); neon(c, Math.max(.9, s * .05), .6, al * .85); };
  const ship = (x, y, s, a) => { orb(x, y, s * 2.8, CY, .4); path(HULL, x, y, s, a); g.save(); g.shadowColor = '#02020a'; g.shadowBlur = s * .5 * K; const q = g.createLinearGradient(x, y - s, x, y + s); q.addColorStop(0, '#0f6d8c'); q.addColorStop(1, '#060d28'); g.fillStyle = q; g.fill(); g.restore(); neon(CY, s * .085, 1.2); path(CORE, x, y, s, a); g.save(); g.fillStyle = '#eaffff'; g.shadowColor = CY; g.shadowBlur = s * .4 * K; g.fill(); g.restore(); };
  const word = (t, x, y, px, col, al = 'center') => { g.save(); g.font = `900 ${px}px Orb`; g.textAlign = al; g.textBaseline = 'alphabetic'; g.lineWidth = px * .2; g.strokeStyle = '#05040cd0'; g.shadowColor = '#05040c'; g.shadowBlur = px * .35 * K; g.strokeText(t, x, y); g.globalCompositeOperation = 'lighter'; g.shadowColor = col; g.fillStyle = col; for (const b of [.75, .38, .16]) { g.shadowBlur = px * b * K; g.globalAlpha = .75; g.fillText(t, x, y); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.shadowBlur = px * .06 * K; g.fillStyle = '#fff'; g.fillText(t, x, y); g.restore(); };
  if (kind === 'logo') { word('NEON', 640, 330, 250, MG); word('REQUIEM', 640, 545, 184, CY); return; }

  const L = { capsule: { hz: 640, cx: 300, by: 372, br: 176, sx: 300, sy: 672, ss: 74, tilt: 0 }, wide: { hz: 322, cx: 690, by: 172, br: 118, sx: 690, sy: 342, ss: 46, tilt: 0 }, hero: { hz: 905, cx: 2440, by: 470, br: 372, sx: 2440, sy: 985, ss: 138, tilt: 0 } }[kind], U = L.br / 176;
  /* sky */
  let q = g.createLinearGradient(0, 0, 0, L.hz); q.addColorStop(0, '#05030f'); q.addColorStop(.5, '#170a3a'); q.addColorStop(.85, '#4a0f5e'); q.addColorStop(1, '#8a1763'); g.fillStyle = q; g.fillRect(0, 0, W, L.hz);
  for (let i = 0; i < W * H / 2600; i++) { g.globalAlpha = R(.15, .8); g.fillStyle = R() < .7 ? '#dfe6ff' : '#ff9ad0'; const s = R(.5, 1.7) * Math.max(1, U * .8); g.fillRect(R(W), R(L.hz * .75), s, s); } g.globalAlpha = 1;
  /* sun */
  orb(L.cx, L.by, L.br * 2.6, MG, .5); g.save(); g.beginPath(); g.arc(L.cx, L.by, L.br * 1.12, 0, TAU); g.clip(); q = g.createLinearGradient(0, L.by - L.br, 0, L.by + L.br * 1.1); q.addColorStop(0, '#ffcf5a'); q.addColorStop(.45, '#ff5f6a'); q.addColorStop(1, '#d11a83'); g.fillStyle = q; g.fillRect(L.cx - 2 * L.br, L.by - 2 * L.br, 4 * L.br, 4 * L.br); g.fillStyle = '#3a0b50'; for (let i = 0; i < 8; i++) { const h = (3 + i * 1.9) * U; g.globalAlpha = .75; g.fillRect(L.cx - 2 * L.br, L.by + L.br * (.12 + i * .135), 4 * L.br, h); } g.restore();
  /* skyline, two layers */
  for (const [col, hmin, hmax, wmin, wmax, win, rim] of [['#2a0c4c', 60, 190, 22, 60, .18, '#ff2e8855'], ['#0c0522', 25, 125, 26, 74, .3, '#3df5ff66']]) { for (let x = -20; x < W;) { const w = R(wmin, wmax) * U, d = Math.min(1, Math.abs(x + w / 2 - L.cx) / (L.br * 1.7)), h = R(hmin, hmax) * U * (.3 + .8 * d); g.fillStyle = col; g.fillRect(x, L.hz - h, w + 1, h + 1); if (R() < .3) g.fillRect(x + w * .45, L.hz - h - R(12, 40) * U, 2.4 * U, 42 * U); g.fillStyle = rim; g.fillRect(x, L.hz - h, w, 1.3 * U); for (let wy = L.hz - h + 7 * U; wy < L.hz - 6 * U; wy += 8 * U) for (let wx = x + 5 * U; wx < x + w - 5 * U; wx += 7 * U) if (R() < win) { g.globalAlpha = R(.35, .95); g.fillStyle = [CY, MG, GO, '#cfe0ff'][R(4) | 0]; g.fillRect(wx, wy, 2.6 * U, 3.4 * U); } g.globalAlpha = 1; x += w + R(-2, 5) * U; } }
  /* floor */
  q = g.createLinearGradient(0, L.hz, 0, H); q.addColorStop(0, '#43105c'); q.addColorStop(.25, '#160734'); q.addColorStop(1, '#05030f'); g.fillStyle = q; g.fillRect(0, L.hz, W, H - L.hz);
  g.save(); g.beginPath(); g.rect(0, L.hz, W, H - L.hz); g.clip(); for (let i = -60; i <= 60; i++) { g.beginPath(); g.moveTo(L.cx + i * 22 * U, L.hz); g.lineTo(L.cx + i * 150 * U, L.hz + 260 * U * 1.1); neon(i % 4 ? BL : MG, 1.1 * U, .5, i % 4 ? .5 : .85); } for (let i = 1; i < 13; i++) { const y = L.hz + Math.pow(i / 12, 2.1) * 290 * U; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); neon(i % 3 ? BL : MG, 1.1 * U, .5, .6); } g.restore();
  g.beginPath(); g.moveTo(0, L.hz); g.lineTo(W, L.hz); neon(MG, 2.4 * U, 1.6);
  /* the boss: the Requiem */
  const bx = L.cx, by = L.by, T = poly(3, L.br * 1.02, -Math.PI / 2);
  for (const [r, c, d] of [[1.36, MG, 24], [1.55, VI, 9]]) { g.save(); g.setLineDash([d * U, d * .8 * U]); g.beginPath(); g.arc(bx, by, L.br * r, 0, TAU); neon(c, 2 * U, 1, .8); g.restore(); }
  path(T, bx, by + L.br * .12, 1); g.fillStyle = '#09031ef2'; g.fill(); neon(MG, 7 * U, 1.3); path(T, bx, by + L.br * .12, .74); neon(VI, 3 * U, 1);
  const ey = by + L.br * .16; orb(bx, ey, L.br * .75, RE, .7); g.beginPath(); g.ellipse(bx, ey, L.br * .36, L.br * .2, 0, 0, TAU); g.fillStyle = '#1a0212'; g.fill(); neon(RE, 4.4 * U, 1.3); g.beginPath(); g.arc(bx, ey, L.br * .125, 0, TAU); g.fillStyle = '#fff'; g.fill(); neon(GO, 4 * U, 1.6);
  /* beam */
  const tip = L.sy - L.ss, bh = by + L.br * .66; for (const [w, c, a, b] of [[34, CY, .22, 26], [17, CY, .5, 16], [6.5, '#ffffff', 1, 8]]) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = c; g.shadowColor = CY; g.shadowBlur = b * U * K; g.fillRect(bx - w * U / 2, bh, w * U, tip - bh); g.restore(); }
  orb(bx, bh, 46 * U, '#ffffff', .9); orb(bx, bh, 120 * U, CY, .5); for (let i = 0; i < 26; i++) { const a = R(TAU), r = R(12, 34) * U, r2 = r + R(10, 56) * U; g.beginPath(); g.moveTo(bx + Math.cos(a) * r, bh + Math.sin(a) * r); g.lineTo(bx + Math.cos(a) * r2, bh + Math.sin(a) * r2); neon(R() < .6 ? CY : GO, R(1, 2.4) * U, 1); }
  /* shockwave on the floor and the swarm */
  for (const [r, a] of [[2.1, .95], [3.1, .55], [4.4, .28]]) { g.beginPath(); g.ellipse(L.sx, L.sy + L.ss * .25, L.ss * r, L.ss * r * .3, 0, 0, TAU); neon(CY, 3 * U, 1.3, a); }
  const put = [], n = kind === 'hero' ? 120 : kind === 'wide' ? 60 : 54; for (let t = 0; t < 6000 && put.length < n; t++) {
    const x = R(-20, W + 20), y = R(H * .08, H + 10), s = R(12, 36) * (kind === 'capsule' ? 1 : .85) * U * (.6 + .8 * Math.max(0, (y - L.hz * .4) / H)), d = Math.hypot(x - L.sx, (y - L.sy) * 1.2), e = Math.hypot(x - bx, y - by); if (d < L.ss * 2.7 || e < L.br * 1.42 || Math.abs(x - bx) < 60 * U && y > by && y < L.sy) continue; if (kind === 'wide' && x < 500) { if (y > 70 && y < 372) continue; } if (kind === 'capsule' && y > 742 && s > 0) continue; if (kind === 'hero' && x < 1500 && y > 480 && y < 1080 && R() < .85) continue; if (put.some(p => Math.hypot(p[0] - x, p[1] - y) < (p[2] + s) * 1.35)) continue; put.push([x, y, s]);
    const a = Math.atan2(L.sy - y, L.sx - x); g.beginPath(); g.moveTo(x - Math.cos(a) * s * 1.2, y - Math.sin(a) * s * 1.2); g.lineTo(x - Math.cos(a) * s * 3.4, y - Math.sin(a) * s * 3.4); neon(FC[put.length % 7], s * .06, 1, .45); foe(x, y, s, a, put.length % 7);
  }
  for (let i = 0; i < 90; i++) { const a = R(TAU), d = R(1.6, 7) * L.ss; orb(L.sx + Math.cos(a) * d, L.sy + Math.sin(a) * d * .55, R(3, 9) * U, [CY, GO, MG][i % 3], .95); }
  g.beginPath(); g.moveTo(L.sx, L.sy + L.ss * .5); g.lineTo(L.sx, L.sy + L.ss * 1.35); neon(CY, 12 * U, 1.5, .9); ship(L.sx, L.sy, L.ss, -Math.PI / 2);
  /* finish */
  q = g.createRadialGradient(L.cx, H * .5, Math.min(W, H) * .45, L.cx, H * .5, Math.max(W, H) * .75); q.addColorStop(0, '#00000000'); q.addColorStop(1, '#02010acc'); if (kind !== 'capsule') { g.fillStyle = q; g.fillRect(0, 0, W, H); }
  if (kind === 'capsule') { q = g.createLinearGradient(0, 715, 0, 900); q.addColorStop(0, '#05030f00'); q.addColorStop(.4, '#05030fd8'); q.addColorStop(1, '#05030f'); g.fillStyle = q; g.fillRect(0, 700, W, 200); word('NEON', 300, 818, 92, MG); word('REQUIEM', 300, 880, 67.5, CY); }
  if (kind === 'wide') { q = g.createLinearGradient(0, 0, 560, 0); q.addColorStop(0, '#05030fe0'); q.addColorStop(.75, '#05030f90'); q.addColorStop(1, '#05030f00'); g.fillStyle = q; g.fillRect(0, 0, 560, H); word('NEON', 38, 218, 120, MG, 'left'); word('REQUIEM', 38, 306, 88, CY, 'left'); }
  if (kind === 'hero') { q = g.createLinearGradient(0, 0, 1700, 0); q.addColorStop(0, '#05030fb0'); q.addColorStop(1, '#05030f00'); g.fillStyle = q; g.fillRect(0, 0, 1700, H); }
}
document.fonts.load('900 40px Orb', 'NEON').then(() => { make(location.hash.slice(1)); document.title = 'ready'; });
