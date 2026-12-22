'use strict';
/* Renderer. Every shape is one instanced quad: atlas sprites (line art baked at load into
   r = glow, g = white-hot core, b = fill) or procedural modes (ring, beam, slash, hole, bubble). */
const SP = {};
const cam = { x: 0, y: 0, w: 440, h: 900, sx: 0, sy: 0, zoom: 1, roll: 0 };

/* ---------- vector shapes, unit radius, facing +x ---------- */
const V = {
  pts(a, close = true) { const p = new Path2D(); a.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (close) p.closePath(); return p; },
  poly(n, r = 1, rot = 0) { const a = []; for (let i = 0; i < n; i++) a.push([Math.cos(rot + i / n * TAU) * r, Math.sin(rot + i / n * TAU) * r]); return V.pts(a); },
  star(n, a, b, rot = 0) { const o = []; for (let i = 0; i < n * 2; i++) { const r = i & 1 ? b : a, t = rot + i / n * PI; o.push([Math.cos(t) * r, Math.sin(t) * r]); } return V.pts(o); },
  circ(r, x = 0, y = 0) { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; },
  arc(r, a, b, x = 0, y = 0) { const p = new Path2D(); p.arc(x, y, r, a, b); return p; },
  mir(h) { return V.pts(h.concat(h.slice().reverse().filter(q => q[1] !== 0).map(q => [q[0], -q[1]]))); },
  spokes(n, a, b, rot = 0) { const p = new Path2D(); for (let i = 0; i < n; i++) { const t = rot + i / n * TAU, c = Math.cos(t), s = Math.sin(t); p.moveTo(c * a, s * a); p.lineTo(c * b, s * b); } return p; },
  many(n, f) { const p = new Path2D(); for (let i = 0; i < n; i++) p.addPath(f(i / n * TAU, i)); return p; }
};
/* name: [cell size, [op, path, width|alpha], ...]  op: s = stroke, f = fill, c = solid core fill */
const SPRITES = {
  /* ships */
  vesper: [128, ['f', V.mir([[1, 0], [-.3, .6], [-.85, .92], [-.5, 0]]), 1], ['s', V.mir([[1, 0], [-.3, .6], [-.85, .92], [-.5, 0]]), .09], ['s', V.mir([[.55, 0], [-.15, .26], [-.2, 0]]), .06]],
  ronin: [128, ['f', V.mir([[1, 0], [.15, .22], [-.25, 1], [-.35, .42], [-.9, .2], [-.7, 0]]), 1], ['s', V.mir([[1, 0], [.15, .22], [-.25, 1], [-.35, .42], [-.9, .2], [-.7, 0]]), .09], ['s', V.pts([[.6, 0], [-.5, 0]], false), .07]],
  volt: [128, ['f', V.mir([[1, 0], [.3, .3], [.45, .75], [-.35, .5], [-.15, .95], [-.85, .35], [-.5, 0]]), 1], ['s', V.mir([[1, 0], [.3, .3], [.45, .75], [-.35, .5], [-.15, .95], [-.85, .35], [-.5, 0]]), .08], ['c', V.circ(.13), 1]],
  hive: [128, ['f', V.poly(6, .72), 1], ['s', V.poly(6, .72), .09], ['s', V.poly(6, .32), .06], ['s', V.circ(.17, -.45, .82), .06], ['s', V.circ(.17, -.45, -.82), .06], ['s', V.pts([[.72, 0], [1, 0]], false), .09]],
  prism: [128, ['f', V.poly(3, 1), 1], ['s', V.poly(3, 1), .09], ['s', V.poly(3, .5, PI), .06], ['c', V.circ(.1), 1]],
  nullp: [128, ['f', V.circ(.55), 1], ['s', V.circ(.55), .1], ['s', V.pts([[.55, -.22], [1, 0], [.55, .22]], false), .08], ['s', V.pts([[-.38, .45], [-.8, .85], [-.1, .6]], false), .08], ['s', V.pts([[-.38, -.45], [-.8, -.85], [-.1, -.6]], false), .08], ['s', V.circ(.22), .05]],
  /* enemies */
  mote: [128, ['f', V.mir([[1, 0], [-.7, .8], [-.4, 0]]), 1], ['s', V.mir([[1, 0], [-.7, .8], [-.4, 0]]), .1], ['c', V.circ(.12, .1, 0), 1]],
  mite: [128, ['f', V.mir([[1, 0], [-.8, .62], [-.35, 0]]), 1], ['s', V.mir([[1, 0], [-.8, .62], [-.35, 0]]), .14]],
  weaver: [128, ['f', V.poly(4, .75), 1], ['s', V.poly(4, .75), .1], ['s', V.pts([[0, .75], [-.55, 1], [-.3, .4]], false), .08], ['s', V.pts([[0, -.75], [-.55, -1], [-.3, -.4]], false), .08], ['c', V.circ(.14), 1]],
  brute: [128, ['f', V.poly(6, 1), 1], ['s', V.poly(6, 1), .11], ['s', V.poly(6, .74, PI / 6), .05]],
  bruteIn: [128, ['s', V.poly(3, .9), .16], ['c', V.circ(.2), 1]],
  dasher: [128, ['f', V.mir([[1.05, 0], [.1, .34], [-.8, .7], [-.45, 0]]), 1], ['s', V.mir([[1.05, 0], [.1, .34], [-.8, .7], [-.45, 0]]), .09], ['s', V.pts([[.55, 0], [-.3, 0]], false), .07]],
  spitter: [128, ['f', V.poly(4, .85, PI / 4), 1], ['s', V.poly(4, .85, PI / 4), .1], ['s', V.pts([[.6, .2], [1.05, .2], [1.05, -.2], [.6, -.2]], false), .08], ['s', V.circ(.26), .07]],
  splitter: [128, ['f', V.poly(5, .95), 1], ['s', V.poly(5, .95), .1], ['s', V.spokes(5, .15, .95, 0), .05]],
  bomber: [128, ['f', V.circ(.6), 1], ['s', V.circ(.6), .1], ['s', V.spokes(8, .6, 1), .09], ['c', V.circ(.24), 1]],
  shielder: [128, ['f', V.poly(8, .8, PI / 8), 1], ['s', V.poly(8, .8, PI / 8), .09], ['s', V.pts([[-.35, 0], [.35, 0]], false), .09], ['s', V.pts([[0, -.35], [0, .35]], false), .09], ['s', V.arc(1, -.5, .5), .07], ['s', V.arc(1, PI - .5, PI + .5), .07]],
  wormH: [128, ['f', V.mir([[1, .28], [.2, .8], [-.7, .55], [-.7, 0]]), 1], ['s', V.mir([[1, .28], [.2, .8], [-.7, .55], [-.7, 0]]), .1], ['c', V.circ(.12, .3, .35), 1], ['c', V.circ(.12, .3, -.35), 1]],
  wormS: [128, ['f', V.mir([[.65, .5], [-.2, .85], [-.65, .4]]), 1], ['s', V.mir([[.65, .5], [-.2, .85], [-.65, .4]]), .1], ['s', V.pts([[-.1, -.5], [-.1, .5]], false), .07]],
  phantom: [128, ['f', V.pts([[.9, 0], [.3, .75], [-.4, .75], [-.9, .4], [-.45, .2], [-.9, 0], [-.45, -.2], [-.9, -.4], [-.4, -.75], [.3, -.75]]), 1], ['s', V.pts([[.9, 0], [.3, .75], [-.4, .75], [-.9, .4], [-.45, .2], [-.9, 0], [-.45, -.2], [-.9, -.4], [-.4, -.75], [.3, -.75]]), .08], ['s', V.pts([[.35, .3], [.1, .15]], false), .1], ['s', V.pts([[.35, -.3], [.1, -.15]], false), .1]],
  spinner: [128, ['f', V.star(4, 1, .38), 1], ['s', V.star(4, 1, .38), .09], ['s', V.circ(.22), .08]],
  node: [128, ['f', V.poly(6, 1, PI / 6), 1], ['s', V.poly(6, 1, PI / 6), .08], ['s', V.poly(3, .8), .07], ['s', V.poly(3, .8, PI), .07], ['c', V.circ(.16), 1]],
  mender: [128, ['f', V.circ(.85), 1], ['s', V.circ(.85), .09], ['s', V.pts([[-.45, 0], [.45, 0]], false), .16], ['s', V.pts([[0, -.45], [0, .45]], false), .16]],
  tether: [128, ['f', V.pts([[1, 0], [.3, .55], [-.6, .55], [-1, 0], [-.6, -.55], [.3, -.55]]), 1], ['s', V.pts([[1, 0], [.3, .55], [-.6, .55], [-1, 0], [-.6, -.55], [.3, -.55]]), .09], ['s', V.circ(.3), .08], ['c', V.circ(.1), 1]],
  skiff: [128, ['f', V.mir([[1.1, 0], [.3, .42], [-.8, .5], [-.95, .2], [-.6, 0]]), 1], ['s', V.mir([[1.1, 0], [.3, .42], [-.8, .5], [-.95, .2], [-.6, 0]]), .09], ['s', V.pts([[-.55, .85], [.35, .62]], false), .08], ['s', V.pts([[-.55, -.85], [.35, -.62]], false), .08], ['c', V.circ(.11, .25, 0), 1]],
  courier: [128, ['f', V.mir([[.95, .12], [.45, .26], [-.5, .2], [-.95, .5], [-.7, 0]]), 1], ['s', V.mir([[.95, .12], [.45, .26], [-.5, .2], [-.95, .5], [-.7, 0]]), .08], ['s', V.circ(.26, .7, .55), .08], ['s', V.circ(.26, .7, -.55), .08], ['s', V.pts([[.35, .5], [.35, -.5]], false), .07]],
  slag: [128, ['f', V.poly(7, .95), 1], ['s', V.poly(7, .95), .11], ['s', V.pts([[-.5, .55], [-.1, .1], [-.35, -.2], [.15, -.65]], false), .1], ['s', V.pts([[-.1, .1], [.55, .3]], false), .1], ['c', V.circ(.17, -.1, .05), 1]],
  acolyte: [128, ['f', V.mir([[1, 0], [.1, .38], [-.55, .95], [-.4, 0]]), 1], ['s', V.mir([[1, 0], [.1, .38], [-.55, .95], [-.4, 0]]), .08], ['s', V.arc(.78, 2.1, TAU - 2.1), .07], ['s', V.pts([[.55, 0], [-.35, 0]], false), .06], ['c', V.circ(.1, .1, 0), 1]],
  echo: [128, ['f', V.mir([[1, 0], [-.3, .6], [-.85, .92], [-.5, 0]]), 1], ['s', V.mir([[1, 0], [-.3, .6], [-.85, .92], [-.5, 0]]), .05], ['s', V.pts([[-.9, .3], [.8, .3]], false), .05], ['s', V.pts([[-.9, -.3], [.8, -.3]], false), .05], ['c', V.circ(.13, -.1, 0), 1]],
  /* bosses */
  crucA: [256, ['s', V.poly(8, 1), .05], ['s', V.poly(8, .84, PI / 8), .03], ['s', V.many(4, a => V.pts([[Math.cos(a - .16) * .92, Math.sin(a - .16) * .92], [Math.cos(a) * 1.2, Math.sin(a) * 1.2], [Math.cos(a + .16) * .92, Math.sin(a + .16) * .92]], false)), .06]],
  crucB: [256, ['f', V.poly(8, .92), 1], ['s', V.poly(8, .92), .06], ['s', V.poly(8, .62), .04], ['s', V.spokes(8, .62, .92), .04], ['c', V.circ(.3), 1], ['s', V.circ(.44), .05]],
  wardO: [256, ['s', V.many(6, a => V.arc(.95, a + .12, a + TAU / 6 - .12)), .07], ['s', V.many(6, a => V.pts([[Math.cos(a) * .82, Math.sin(a) * .82], [Math.cos(a) * 1.08, Math.sin(a) * 1.08]], false)), .05]],
  wardM: [256, ['f', V.poly(8, .9), 1], ['s', V.poly(8, .9), .05], ['s', V.poly(4, .9, PI / 4), .03], ['s', V.poly(4, .9), .03]],
  eye: [256, ['f', V.circ(.9), 1], ['s', V.circ(.9), .06], ['s', V.circ(.55, .15, 0), .05], ['c', V.circ(.25, .3, 0), 1]],
  ouroH: [256, ['f', V.mir([[1.05, 0], [.75, .4], [.15, .85], [-.5, .75], [-1, 1.05], [-.7, .3], [-.7, 0]]), 1], ['s', V.mir([[1.05, 0], [.75, .4], [.15, .85], [-.5, .75], [-1, 1.05], [-.7, .3], [-.7, 0]]), .055], ['s', V.pts([[.5, .3], [.05, .5]], false), .08], ['s', V.pts([[.5, -.3], [.05, -.5]], false), .08], ['s', V.pts([[.8, 0], [-.6, 0]], false), .03]],
  ouroS: [256, ['f', V.mir([[.7, .55], [-.1, .95], [-.45, .6], [-.8, .5]]), 1], ['s', V.mir([[.7, .55], [-.1, .95], [-.45, .6], [-.8, .5]]), .05], ['s', V.poly(4, .35), .05]],
  seraph: [256, ['f', V.mir([[1, 0], [.35, .25], [.1, .6], [-.5, 1.05], [-.35, .5], [-.8, .55], [-.45, .15], [-.45, 0]]), 1], ['s', V.mir([[1, 0], [.35, .25], [.1, .6], [-.5, 1.05], [-.35, .5], [-.8, .55], [-.45, .15], [-.45, 0]]), .05], ['s', V.circ(.2, .1, 0), .05], ['c', V.circ(.09, .1, 0), 1], ['s', V.arc(.32, -1.2, 1.2, .1, 0), .03]],
  reqA: [256, ['s', V.many(12, a => V.pts([[Math.cos(a) * .72, Math.sin(a) * .72], [Math.cos(a + .13) * 1.05, Math.sin(a + .13) * 1.05], [Math.cos(a + .26) * .72, Math.sin(a + .26) * .72]], false)), .04], ['s', V.circ(.7), .03]],
  reqB: [256, ['f', V.star(6, 1, .55), 1], ['s', V.star(6, 1, .55), .045], ['s', V.star(6, .7, .4, PI / 6), .03]],
  reqC: [256, ['f', V.poly(3, .95), 1], ['s', V.poly(3, .95), .06], ['s', V.circ(.4), .05], ['c', V.circ(.2), 1]],
  /* weapons */
  bolt: [128, ['c', V.pts([[.95, 0], [.5, .16], [-.8, .1], [-.95, 0], [-.8, -.1], [.5, -.16]]), 1], ['s', V.pts([[.8, 0], [-.8, 0]], false), .1]],
  blade: [128, ['f', V.pts([[1, .1], [.2, .42], [-.9, .3], [-.2, .05], [-.9, -.1], [.2, -.1]]), 1], ['s', V.pts([[1, .1], [.2, .42], [-.9, .3], [-.2, .05], [-.9, -.1], [.2, -.1]]), .08]],
  disc: [128, ['f', V.star(8, 1, .72), .7], ['s', V.star(8, 1, .72), .09], ['s', V.circ(.42), .08], ['c', V.circ(.12), 1]],
  missile: [128, ['f', V.mir([[1, 0], [.4, .28], [-.7, .28], [-1, .55], [-.8, 0]]), 1], ['s', V.mir([[1, 0], [.4, .28], [-.7, .28], [-1, .55], [-.8, 0]]), .11]],
  drone: [128, ['f', V.mir([[.9, 0], [.1, .35], [-.2, .95], [-.6, .3], [-.4, 0]]), 1], ['s', V.mir([[.9, 0], [.1, .35], [-.2, .95], [-.6, .3], [-.4, 0]]), .11], ['c', V.circ(.12), 1]],
  turret: [128, ['f', V.poly(6, .95), 1], ['s', V.poly(6, .95), .08], ['s', V.circ(.5), .06]],
  gun: [128, ['f', V.pts([[-.3, -.32], [1, -.16], [1, .16], [-.3, .32]]), 1], ['s', V.pts([[-.3, -.32], [1, -.16], [1, .16], [-.3, .32]]), .09]],
  mine: [128, ['f', V.circ(.5), 1], ['s', V.circ(.5), .1], ['s', V.many(3, a => V.arc(.85, a, a + 1.3)), .09], ['c', V.circ(.18), 1]],
  comet: [128, ['f', V.star(7, .95, .6), .8], ['s', V.star(7, .95, .6), .1], ['c', V.circ(.34), 1]],
  serpH: [128, ['f', V.mir([[1, 0], [.3, .5], [-.3, .95], [-.35, .4], [-.8, .3], [-.8, 0]]), 1], ['s', V.mir([[1, 0], [.3, .5], [-.3, .95], [-.35, .4], [-.8, .3], [-.8, 0]]), .09], ['c', V.circ(.1, .3, .2), 1], ['c', V.circ(.1, .3, -.2), 1]],
  serpS: [128, ['f', V.poly(4, .8), .8], ['s', V.poly(4, .8), .11]],
  crescent: [128, ['c', V.pts([[.55, -.95], [.92, -.45], [1, 0], [.92, .45], [.55, .95], [.72, .45], [.76, 0], [.72, -.45]]), 1], ['s', V.arc(.98, -1, 1), .05]],
  ebul: [128, ['f', V.circ(.8), 1], ['s', V.circ(.72), .2], ['c', V.circ(.42), 1]],
  eneedle: [128, ['f', V.poly(4, .9), 1], ['s', V.pts([[1, 0], [0, .42], [-1, 0], [0, -.42]]), .13], ['c', V.pts([[.6, 0], [0, .22], [-.6, 0], [0, -.22]]), 1]],
  /* pickups and world */
  gem: [128, ['f', V.pts([[0, -.95], [.62, 0], [0, .95], [-.62, 0]]), 1], ['s', V.pts([[0, -.95], [.62, 0], [0, .95], [-.62, 0]]), .13], ['c', V.pts([[0, -.4], [.24, 0], [0, .4], [-.24, 0]]), 1]],
  gemB: [128, ['f', V.poly(6, .9, PI / 6), 1], ['s', V.poly(6, .9, PI / 6), .11], ['s', V.poly(3, .5, -PI / 2), .1], ['c', V.circ(.16), 1]],
  med: [128, ['f', V.pts([[-.3, -.85], [.3, -.85], [.3, -.3], [.85, -.3], [.85, .3], [.3, .3], [.3, .85], [-.3, .85], [-.3, .3], [-.85, .3], [-.85, -.3], [-.3, -.3]]), 1], ['s', V.pts([[-.3, -.85], [.3, -.85], [.3, -.3], [.85, -.3], [.85, .3], [.3, .3], [.3, .85], [-.3, .85], [-.3, .3], [-.85, .3], [-.85, -.3], [-.3, -.3]]), .11]],
  magnet: [128, ['s', V.arc(.55, 0, PI, 0, .1), .3], ['s', V.pts([[-.55, .1], [-.55, -.7]], false), .3], ['s', V.pts([[.55, .1], [.55, -.7]], false), .3]],
  purge: [128, ['f', V.circ(.6), 1], ['s', V.circ(.6), .1], ['s', V.star(4, .95, .3, PI / 4), .07], ['c', V.circ(.2), 1]],
  lumen: [128, ['f', V.poly(6, .85, PI / 6), 1], ['s', V.poly(6, .85, PI / 6), .12], ['c', V.pts([[0, -.45], [.28, 0], [0, .45], [-.28, 0]]), 1]],
  cache: [128, ['f', V.poly(6, 1, PI / 6), 1], ['s', V.poly(6, 1, PI / 6), .09], ['s', V.pts([[0, 0], [0, 1]], false), .08], ['s', V.pts([[0, 0], [-.866, -.5]], false), .08], ['s', V.pts([[0, 0], [.866, -.5]], false), .08], ['c', V.circ(.14), 1]],
  crate: [128, ['f', V.poly(4, 1, PI / 4), 1], ['s', V.poly(4, 1, PI / 4), .08], ['s', V.poly(4, .55, PI / 4), .06], ['s', V.spokes(4, .55, 1, PI / 4), .05]],
  arrow: [128, ['c', V.mir([[.9, 0], [-.5, .65], [-.15, 0]]), 1], ['s', V.mir([[.9, 0], [-.5, .65], [-.15, 0]]), .08]],
  reticle: [128, ['s', V.many(4, a => V.arc(.85, a + .25, a + TAU / 4 - .25)), .08], ['s', V.spokes(4, .5, 1), .07]],
  crown: [128, ['s', V.many(3, a => V.arc(.95, a + .2, a + TAU / 3 - .2)), .07], ['s', V.many(3, a => V.pts([[Math.cos(a) * .85, Math.sin(a) * .85], [Math.cos(a) * 1.15, Math.sin(a) * 1.15]], false)), .1]],
  shard: [128, ['c', V.pts([[.9, 0], [-.6, .12], [-.9, 0], [-.6, -.12]]), 1], ['s', V.pts([[.8, 0], [-.8, 0]], false), .06]],
  tri: [128, ['s', V.poly(3, .85), .13]], hexo: [128, ['s', V.poly(6, .9), .09]]
};

const GFX = (() => {
  const cv = document.getElementById('gl'); let gl, ok = false;
  let W = 0, H = 0, scale = 1, quality = 2, maxP = 1;
  const CAP = 9000, ST = 16, buf = new Float32Array(CAP * ST); let n = 0;
  let prog = {}, atlas, vaoQ, vboQ, vaoG, vboG, iboG, vaoF, fbo = {}, hdr;
  const pal = { a: [.1, .5, .7], b: [.8, .1, .5], bg: [.012, .01, .035] };
  const fx = { ab: 0, dmg: 0, flash: 0, low: 0, sat: 1, bloom: 1, beat: 0, fc: [1, 1, 1] };
  const rip = []; let T = 0;

  /* ---------- shaders ---------- */
  const H3 = '#version 300 es\nprecision highp float;precision highp int;\nfloat ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}vec2 ss(vec2 a,vec2 b,vec2 x){vec2 t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}\n';
  const QV = H3 + `layout(location=0) in vec2 q0;layout(location=1) in vec4 a0;layout(location=2) in vec4 a1;layout(location=3) in vec4 a2;layout(location=4) in vec4 a3;
uniform vec4 uC;uniform float uR;out vec2 q;out vec2 uv;flat out vec4 p;flat out vec4 col;flat out vec4 ex;
void main(){float c=cos(a3.x),s=sin(a3.x);vec2 l=q0*a0.zw;vec2 w=a0.xy+vec2(l.x*c-l.y*s,l.x*s+l.y*c)-uC.xy;
float rc=cos(uR),rs=sin(uR);w=vec2(w.x*rc-w.y*rs,w.x*rs+w.y*rc);
gl_Position=vec4(w.x*uC.z,-w.y*uC.w,0.,1.);q=q0;uv=a1.xy+(q0*.5+.5)*a1.zw;p=a1;col=a2;ex=a3;}`;
  const QF = H3 + `in vec2 q;in vec2 uv;flat in vec4 p;flat in vec4 col;flat in vec4 ex;uniform sampler2D tex;uniform float T;out vec4 o;
void main(){int m=int(ex.y+.5);float core=0.,glow=0.,fill=0.,occ=0.;
if(m==0){vec4 t=texture(tex,uv,-.5);float w=clamp(fwidth(t.g)*.75,.1,.5);glow=t.r;core=ss(.5-w,.5+w,t.g);fill=t.b*.34;occ=max(t.b,t.g);}
else if(m==1){float d=length(q),e=abs(d-p.x)/p.y;core=ss(1.,.3,e);glow=exp(-e*e*.22)*.7;float i=ss(p.x,p.x-.02,d);fill=i*p.z*(.25+.75*pow(d/p.x,3.));}
else if(m==2){float v=abs(q.y)*3.,e=ss(1.,1.-p.x,abs(q.x));float w=1.+p.y*.35*sin(q.x*p.z-T*38.);core=ss(.62*w,.22,v)*e;glow=exp(-v*v*.75)*e*.85;}
else if(m==3){float d=length(q),a=atan(q.y,q.x),k=a/p.x;float th=p.z*(1.-k*k);float e=(d-(.94-th))/max(th,.001);float in1=step(abs(k),1.)*ss(0.,.55,e)*ss(1.,.94,d);float tr=ss(-1.4,1.,k*p.w);
core=in1*pow(clamp(e,0.,1.),5.)*tr;glow=in1*tr*.9;fill=0.;}
else if(m==4){float d=length(q),a=atan(q.y,q.x);float s=.5+.5*sin(a*3.+log(d+.02)*9.+T*9.);float ring=exp(-pow((d-.36)/.035,2.));glow=(s*s*.9*ss(1.,.35,d)+.25*ss(1.,.5,d))*ss(.3,.4,d);core=ring;occ=ss(.38,.33,d);}
else if(m==5){float d=length(q);float r=ss(1.,.96,d);glow=pow(d,7.)*r*1.1+.06*r;core=ss(.045,.0,abs(d-.95))*.7;}
else if(m==6){float d=length(q),e=abs(d-p.x)/p.y,a=atan(q.y,q.x)/6.28318;float k=ss(.62,.55,abs(fract(a*p.z+T*p.w)-.5)*2.);core=ss(1.,.3,e)*k;glow=exp(-e*e*.3)*.6*k;}
else if(m==7){float d=length(q);glow=exp(-d*d*5.)*ss(1.,.7,d);core=0.;}
else if(m==9){float d=length(q);occ=exp(-d*d*2.6)*ss(1.,.6,d);}
else{float d=length(q);core=ss(.5,.2,d);glow=exp(-d*d*6.)*ss(1.,.7,d);}
vec3 c=mix(col.rgb,vec3(1.),ex.z);float a=col.a;
vec3 r=c*(glow*.62+fill)+(c*.45+.75)*core+ex.z*occ*.5;o=vec4(r*a,clamp(occ*ex.w,0.,1.)*a);}`;
  const GV = H3 + `layout(location=0) in vec4 a;layout(location=1) in float e;uniform vec4 uC;uniform float uR;out vec2 g;out vec2 w;out float en;
void main(){vec2 k=a.xy-uC.xy;float rc=cos(uR),rs=sin(uR);k=vec2(k.x*rc-k.y*rs,k.x*rs+k.y*rc);gl_Position=vec4(k.x*uC.z,-k.y*uC.w,0.,1.);g=a.zw;w=a.xy;en=e;}`;
  /* City floor: street lines with running lights, blocks with their own faint pattern. */
  const GF = H3 + `in vec2 g;in vec2 w;in float en;uniform vec3 A,B,Bg;uniform float T,beat,Ov;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec2 fw=fwidth(g);vec2 f=abs(fract(g-.5)-.5);vec2 l=ss(fw*1.2,fw*.2,f);float minor=max(l.x,l.y);
vec2 G=g/5.;vec2 FW=fw/5.;vec2 F=abs(fract(G-.5)-.5);vec2 L=ss(FW*2.2,FW*.6,F);vec2 Lg=exp(-F*F*700.);
float ry=floor(G.y+.5),rx=floor(G.x+.5);
float s1=h(vec2(ry,3.)),s2=h(vec2(rx,9.));
float px=fract(G.x*.13*(s1>.5?1.:-1.)-T*(.05+.09*s1)+s1*7.),py=fract(G.y*.13*(s2>.5?1.:-1.)-T*(.05+.09*s2)+s2*7.);
float tx=pow(px,26.)*Lg.y*.17,ty=pow(py,26.)*Lg.x*.17;
vec2 id=floor(G);float r=h(id);vec2 b=fract(G);vec2 bb=min(b,1.-b);float ed=min(bb.x,bb.y);
float pat=0.;if(r<.16)pat=ss(.02,.0,abs(fract(ed*7.)-.5)*.14)*step(.08,ed)*.5;
else if(r<.3)pat=ss(.6,.9,sin((b.x+b.y)*44.))*step(.1,ed)*.35;
else if(r<.42){vec2 c=fract(b*6.)-.5;pat=ss(.16,.06,length(c))*step(.1,ed)*.7;}
else if(r<.5)pat=ss(.012,.0,abs(length(b-.5)-.3))*.9+ss(.012,.0,abs(length(b-.5)-.18))*.5;
float tw=.55+.45*sin(T*(.4+r*1.2)+r*40.);
float neb=.5+.5*sin(w.x*.0031+T*.05+sin(w.y*.0023)*2.);float neb2=.5+.5*sin(w.y*.0027-T*.04+sin(w.x*.0019)*2.);
vec3 c=(Bg+Bg*neb*1.6+B*neb2*neb*.028+A*(1.-neb)*neb2*.026)*(1.-Ov);
float E=clamp(en,0.,2.5);
c+=A*minor*(.045*(1.-.7*Ov)+E*.5*(1.-.66*Ov))+mix(A,B,clamp(E*.7,0.,1.))*max(L.x,L.y)*((.17+.14*beat)*(1.-.68*Ov)+E*.9*(1.-.62*Ov))+A*max(Lg.x,Lg.y)*.03;
c+=mix(A,B,step(.6,r))*pat*tw*(.075+.07*beat)*(1.-Ov);
c+=((A*.6+.5)*tx*1.5+(B*.7+.4)*ty*1.5)*(1.-.7*Ov);o=vec4(c,1.);}`;
  const FV = H3 + `out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}`;
  const DF = H3 + `in vec2 v;uniform sampler2D tex;uniform vec2 px;uniform float th;out vec4 o;void main(){vec3 c=texture(tex,v).rgb*4.;c+=texture(tex,v+px).rgb+texture(tex,v-px).rgb+texture(tex,v+vec2(px.x,-px.y)).rgb+texture(tex,v+vec2(-px.x,px.y)).rgb;c/=8.;c=max(c-th,0.);o=vec4(min(c,vec3(6.)),1.);}`;
  const UF = H3 + `in vec2 v;uniform sampler2D tex;uniform vec2 px;uniform float k;out vec4 o;void main(){vec3 c=texture(tex,v+vec2(-px.x*2.,0.)).rgb+texture(tex,v+vec2(px.x*2.,0.)).rgb+texture(tex,v+vec2(0.,px.y*2.)).rgb+texture(tex,v+vec2(0.,-px.y*2.)).rgb;
c+=2.*(texture(tex,v+px).rgb+texture(tex,v-px).rgb+texture(tex,v+vec2(px.x,-px.y)).rgb+texture(tex,v+vec2(-px.x,px.y)).rgb);o=vec4(c/12.*k,1.);}`;
  const CF = H3 + `in vec2 v;uniform sampler2D tex,blm;uniform vec4 rp[4];uniform float asp,ab,dmg,flash,low,sat,bl,T,sl;uniform vec3 fc;out vec4 o;
void main(){vec2 u=v;for(int i=0;i<4;i++){vec4 r=rp[i];if(r.w>0.){vec2 d=(v-r.xy)*vec2(1.,asp);float l=length(d);float k=(l-r.z)/.055;u+=normalize(d+1e-5)*vec2(1.,1./asp)*exp(-k*k)*r.w*k*.62;}}
vec2 cc=v-.5;float r2=dot(cc,cc);vec2 ca=cc*ab*.02;
vec3 c=vec3(texture(tex,u+ca).r,texture(tex,u).g,texture(tex,u-ca).b);vec3 b=vec3(texture(blm,u+ca*2.).r,texture(blm,u).g,texture(blm,u-ca*2.).b);
if(sl>0.){vec2 e=1./vec2(textureSize(tex,0));vec3 n=(texture(tex,u+vec2(e.x,0.)).rgb+texture(tex,u-vec2(e.x,0.)).rgb+texture(tex,u+vec2(0.,e.y)).rgb+texture(tex,u-vec2(0.,e.y)).rgb)*.25;c=max(c+clamp(c-n,-.4,.4)*.55,0.);}c+=b*bl;c=1.-exp(-c*1.35);
float L=dot(c,vec3(.3,.55,.15));c=mix(vec3(L),c,sat);
float vg=ss(.95,.25,r2*1.7);c*=mix(.42,1.,vg);
float ed=ss(.1,.42,r2);c+=vec3(1.,.05,.16)*ed*(dmg*.9+low*(.22+.14*sin(T*7.)));
c+=fc*flash*(1.-.4*r2);c*=1.-sl*.05*step(.5,fract(gl_FragCoord.y*.25));
c+=(fract(sin(dot(gl_FragCoord.xy+T,vec2(12.9898,78.233)))*43758.5)-.5)*.018;o=vec4(c,1.);}`;

  function mk(vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error(gl.getProgramInfoLog(p));
    const u = {}; const c = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < c; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }

  /* ---------- atlas ---------- */
  function bakeAtlas() {
    const S = 2048, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.globalCompositeOperation = 'lighter'; x.lineJoin = 'round'; x.lineCap = 'round';
    let bx = 0, by = 0, sx = 0, sy = S - 128;
    const place = sz => { let q; if (sz === 256) { q = [bx, by]; bx += 256; if (bx >= S) { bx = 0; by += 256; } } else { q = [sx, sy]; sx += 128; if (sx >= S) { sx = 0; sy -= 128; } } return q; };
    const reg = (name, q, sz) => { const i = 1.5; SP[name] = { u: (q[0] + i) / S, v: (q[1] + i) / S, s: (sz - 2 * i) / S, k: 1 / .62 * (sz - 2 * i) / sz }; };
    for (const name in SPRITES) {
      const [sz, ...ops] = SPRITES[name], q = place(sz); reg(name, q, sz);
      x.save(); x.beginPath(); x.rect(q[0], q[1], sz, sz); x.clip(); x.translate(q[0] + sz / 2, q[1] + sz / 2); const k = sz / 2 * .62; x.scale(k, k);
      for (const [op, path, w] of ops) {
        if (op === 'f') { x.fillStyle = `rgba(0,0,255,${w})`; x.fill(path); }
        else {
          const lw = op === 's' ? w : .05;
          for (let i = 1; i <= 12; i++) { x.strokeStyle = `rgba(255,0,0,${.085 * (1 - i / 14)})`; x.lineWidth = lw + i * i * .0062 + i * .018; x.stroke(path); }
          x.strokeStyle = x.fillStyle = '#0f0'; if (op === 's') { x.lineWidth = lw; x.stroke(path); } else x.fill(path);
        }
      }
      x.restore();
    }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 78px Orbitron, sans-serif';
    for (const ch of '0123456789k!+') {
      const q = place(128); reg('c' + ch, q, 128); const cx = q[0] + 64, cy = q[1] + 67;
      x.save(); x.beginPath(); x.rect(q[0], q[1], 128, 128); x.clip();
      for (let i = 1; i <= 7; i++) { x.strokeStyle = `rgba(255,0,0,${.13 * (1 - i / 9)})`; x.lineWidth = i * 4.5; x.strokeText(ch, cx, cy); }
      x.strokeStyle = 'rgba(0,0,255,1)'; x.lineWidth = 10; x.strokeText(ch, cx, cy); x.fillStyle = '#0f0'; x.fillText(ch, cx, cy); x.restore();
    }
    atlas = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, atlas);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 3); gl.generateMipmap(gl.TEXTURE_2D);
  }

  /* ---------- warp grid ---------- */
  const CELL = 27, GB = 64, GN = GB * GB, gdx = new Float32Array(GN), gdy = new Float32Array(GN), gvx = new Float32Array(GN), gvy = new Float32Array(GN), gid = new Int32Array(GN).fill(-999999);
  let gw = 0, gh = 0, gx0 = 0, gy0 = 0, gv = new Float32Array(0), gridOn = true;
  const gi = (x, y) => ((y & 63) << 6) | (x & 63);
  function gridSize() {
    gw = Math.min(62, Math.ceil(cam.w / CELL) + 7); gh = Math.min(62, Math.ceil(cam.h / CELL) + 7); gv = new Float32Array(gw * gh * 5);
    const ix = new Uint16Array((gw - 1) * (gh - 1) * 6); let k = 0;
    for (let y = 0; y < gh - 1; y++) for (let x = 0; x < gw - 1; x++) { const a = y * gw + x; ix[k++] = a; ix[k++] = a + 1; ix[k++] = a + gw; ix[k++] = a + 1; ix[k++] = a + gw + 1; ix[k++] = a + gw; }
    gl.bindVertexArray(vaoG); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, iboG); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, vboG); gl.bufferData(gl.ARRAY_BUFFER, gv.byteLength, gl.DYNAMIC_DRAW); gl.bindVertexArray(null);
  }
  function gridStep(dt) {
    gx0 = Math.floor(cam.x / CELL) - (gw >> 1); gy0 = Math.floor(cam.y / CELL) - (gh >> 1);
    const k = 62, damp = Math.exp(-5.2 * dt);
    for (let y = gy0; y < gy0 + gh; y++) for (let x = gx0; x < gx0 + gw; x++) {
      const i = gi(x, y), id = x * 7919 + y; if (gid[i] !== id) { gid[i] = id; gdx[i] = gdy[i] = gvx[i] = gvy[i] = 0; }
    }
    for (let y = gy0; y < gy0 + gh; y++) for (let x = gx0; x < gx0 + gw; x++) {
      const i = gi(x, y), a = gi(x - 1, y), b = gi(x + 1, y), c = gi(x, y - 1), d = gi(x, y + 1);
      const mx = (gdx[a] + gdx[b] + gdx[c] + gdx[d]) * .25 - gdx[i], my = (gdy[a] + gdy[b] + gdy[c] + gdy[d]) * .25 - gdy[i];
      gvx[i] = (gvx[i] + (mx * 260 - gdx[i] * k) * dt) * damp; gvy[i] = (gvy[i] + (my * 260 - gdy[i] * k) * dt) * damp;
    }
    let o = 0;
    for (let y = gy0; y < gy0 + gh; y++) for (let x = gx0; x < gx0 + gw; x++) {
      const i = gi(x, y); let dx = gdx[i] += gvx[i] * dt, dy = gdy[i] += gvy[i] * dt; const m = Math.sqrt(dx * dx + dy * dy);
      if (m > 46) { dx = gdx[i] = dx / m * 46; dy = gdy[i] = dy / m * 46; }
      gv[o++] = x * CELL + dx; gv[o++] = y * CELL + dy; gv[o++] = x; gv[o++] = y; gv[o++] = m * .075;
    }
  }
  function force(x, y, rad, f) {
    const a = Math.max(gx0, Math.floor((x - rad) / CELL)), b = Math.min(gx0 + gw - 1, Math.ceil((x + rad) / CELL)), c = Math.max(gy0, Math.floor((y - rad) / CELL)), d = Math.min(gy0 + gh - 1, Math.ceil((y + rad) / CELL));
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) {
      const dx = i * CELL - x, dy = j * CELL - y, l = Math.sqrt(dx * dx + dy * dy); if (l > rad) continue;
      const k = gi(i, j), g = f * (1 - l / rad) / (l + 6); gvx[k] += dx * g; gvy[k] += dy * g;
    }
  }

  /* ---------- targets ---------- */
  function target(w, h) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R11F_G11F_B10F, w, h, 0, gl.RGB, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { f, t, w, h };
  }
  const drop = t => { if (t) { gl.deleteFramebuffer(t.f); gl.deleteTexture(t.t); } };
  const Q = [[.5, 3, .4], [.7, 4, .65], [1, 5, 1], [1, 5, 1.3]];
  function resize() {
    if (!ok) return; const cw = innerWidth || 390, ch = innerHeight || 800, dpr = clamp(devicePixelRatio || 1, 1, 3), q = Q[quality];
    scale = Math.max(dpr * q[0], Math.min(dpr, 1.2)); const cap = 3.8e6 * q[0]; if (scale * cw * scale * ch > cap) scale = Math.sqrt(cap / (cw * ch));
    W = Math.max(2, Math.round(cw * scale)); H = Math.max(2, Math.round(ch * scale)); cv.width = W; cv.height = H; maxP = q[2];
    const asp = clamp(cw / ch, .4, 2.4); cam.w = Math.sqrt(405000 * asp); cam.h = cam.w / (cw / ch);
    drop(fbo.s); (fbo.b || []).forEach(drop); fbo.s = target(W, H); if (fbo.z) gl.deleteRenderbuffer(fbo.z); fbo.z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, fbo.z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, fbo.z); fbo.b = []; let w = W, h = H;
    for (let i = 0; i < q[1]; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); fbo.b.push(target(w, h)); }
    gridSize();
  }
  function setQuality(q) { q = clamp(q, 0, 3); if (q !== quality) { quality = q; resize(); } }

  function init() {
    gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', depth: false, stencil: false }); if (!gl) return false;
    hdr = !!gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
    prog = { q: mk(QV, QF), g: mk(GV, GF), d: mk(FV, DF), u: mk(FV, UF), c: mk(FV, CF) };
    bakeAtlas(); City.init(gl, mk);
    vaoQ = gl.createVertexArray(); gl.bindVertexArray(vaoQ); const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    vboQ = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vboQ); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, ST * 4, i * 16); gl.vertexAttribDivisor(i + 1, 1); }
    vaoG = gl.createVertexArray(); gl.bindVertexArray(vaoG); vboG = gl.createBuffer(); iboG = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vboG);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);
    gl.bindVertexArray(null); vaoF = gl.createVertexArray(); fbo = {}; ok = true; resize(); return true;
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; });
  cv.addEventListener('webglcontextrestored', () => init());

  /* ---------- pushing shapes ---------- */
  function raw(x, y, hw, hh, p0, p1, p2, p3, c, a, rot, mode, white, occ) {
    if (n >= CAP) return; const o = n++ * ST;
    buf[o] = x; buf[o + 1] = y; buf[o + 2] = hw; buf[o + 3] = hh; buf[o + 4] = p0; buf[o + 5] = p1; buf[o + 6] = p2; buf[o + 7] = p3;
    buf[o + 8] = c[0]; buf[o + 9] = c[1]; buf[o + 10] = c[2]; buf[o + 11] = a; buf[o + 12] = rot; buf[o + 13] = mode; buf[o + 14] = white; buf[o + 15] = occ;
  }
  const seen = (x, y, r) => Math.abs(x - cam.x) < cam.w * .5 / cam.zoom + r + 14 && Math.abs(y - cam.y) < cam.h * .5 / cam.zoom + r + 14;
  function spr(s, x, y, r, rot, c, a = 1, occ = 0, white = 0, ry = 1) { if (!seen(x, y, r * 2)) return; const k = r * s.k; raw(x, y, k, k * ry, s.u, s.v, s.s, s.s, c, a, rot, 0, white, occ); }
  function ring(x, y, r, w, c, a = 1, fill = 0) { if (!seen(x, y, r)) return; const h = r + w * 4; raw(x, y, h, h, r / h, w / h, fill, 0, c, a, 0, 1, 0, 0); }
  function dash(x, y, r, w, c, a, count, spin) { const h = r + w * 4; raw(x, y, h, h, r / h, w / h, count, spin, c, a, 0, 6, 0, 0); }
  function beam(x0, y0, x1, y1, w, c, a = 1, noise = 0) { const dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy) || 1, h = l / 2 + w; raw((x0 + x1) / 2, (y0 + y1) / 2, h, w * 3, Math.min(1, w * 1.2 / h), noise, l * .05, 0, c, a, Math.atan2(dy, dx), 2, 0, 0); }
  function slash(x, y, r, rot, half, th, c, a, dir = 1) { raw(x, y, r, r, half, 0, th, dir, c, a, rot, 3, 0, 0); }
  function hole(x, y, r, c, a) { raw(x, y, r, r, 0, 0, 0, 0, c, a, 0, 4, 0, 1); }
  function bubble(x, y, r, c, a) { if (seen(x, y, r)) raw(x, y, r, r, 0, 0, 0, 0, c, a, 0, 5, 0, 0); }
  function shade(x, y, r, a) { raw(x, y, r, r, 0, 0, 0, 0, pal.bg, a, 0, 9, 0, 1); }
  function glow(x, y, r, c, a) { if (seen(x, y, r)) raw(x, y, r, r, 0, 0, 0, 0, c, a, 0, 7, 0, 0); }
  function dot(x, y, r, c, a) { if (seen(x, y, r)) raw(x, y, r, r, 0, 0, 0, 0, c, a, 0, 8, 0, 0); }
  function text(str, x, y, s, c, a) { let px = x - (str.length - 1) * s * .52; for (const ch of str) { const g = SP['c' + ch]; if (g) raw(px, y, s, s, g.u, g.v, g.s, g.s, c, a, 0, 0, 0, .8); px += s * (ch === '1' ? .9 : 1.04); } }
  function ripple(x, y, k = 1, sp = 1) { if (rip.length > 3) rip.shift(); rip.push({ x, y, t: 0, k, sp }); }

  /* ---------- frame ---------- */
  function use(p, t) { gl.useProgram(p.p); if (t) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u.tex, 0); } return p.u; }
  const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3), rp = new Float32Array(16);
  function begin() { n = 0; lit.length = 0; City.begin(); }
  /* dynamic lights: strongest first, as many as the quality level allows */
  const lit = [], NLQ = [3, 5, 8, 12]; function light(x, y, r, c, a = 1) { if (lit.length < 90 && a > .02 && Math.abs(x - cam.x) < cam.w * .6 + r && Math.abs(y - cam.y) < cam.h * .6 + r) lit.push({ x, y, r, c, a }); }
  /* one tile of a sprite's body, for enemies that break apart */
  function piece(s, i, j, m, x, y, h, rot, c, a, white) { if (!seen(x, y, h * 2)) return; const u = s.s * .62 / m; raw(x, y, h, h, s.u + s.s * .19 + i * u, s.v + s.s * .19 + j * u, u, u, c, a, rot, 0, white, .8); }
  /* long shadow cast away from a light */
  function cast(x, y, r, len, rot, a) { raw(x + Math.cos(rot) * len * .5, y + Math.sin(rot) * len * .5, len * .5 + r, r, 0, 0, 0, 0, pal.bg, a, rot, 9, 0, 1); }
  function end(dt, S) {
    if (!ok || gl.isContextLost()) return; T += dt; if (T > 3600) T = 0;
    const cx = cam.x + cam.sx, cy = cam.y + cam.sy, zx = 2 / cam.w * cam.zoom, zy = 2 / cam.h * cam.zoom;
    gridStep(Math.min(dt, .033)); const city = quality > 0 || api.keepCity; City.on = city; City.step(dt); lit.sort((a, b) => b.a * b.r - a.a * a.r); const nl = City.lights(lit, NLQ[quality]), env = { cx, cy, zx, zy, roll: cam.roll, nl };
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.s.f); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND);
    gl.clearColor(pal.bg[0], pal.bg[1], pal.bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); City.back(env); if (city) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }
    let u = use(prog.g); gl.uniform4f(u.uC, cx, cy, zx, zy); gl.uniform1f(u.uR, cam.roll); gl.uniform3fv(u.A, pal.a); gl.uniform3fv(u.B, pal.b); gl.uniform3fv(u.Bg, pal.bg); gl.uniform1f(u.T, T); gl.uniform1f(u.beat, fx.beat); gl.uniform1f(u.Ov, city ? 1 : 0);
    gl.bindVertexArray(vaoG); gl.bindBuffer(gl.ARRAY_BUFFER, vboG); gl.bufferSubData(gl.ARRAY_BUFFER, 0, gv); gl.drawElements(gl.TRIANGLES, (gw - 1) * (gh - 1) * 6, gl.UNSIGNED_SHORT, 0); gl.disable(gl.BLEND); City.front(env);
    if (n) {
      u = use(prog.q, atlas); gl.uniform4f(u.uC, cx, cy, zx, zy); gl.uniform1f(u.uR, cam.roll); gl.uniform1f(u.T, T);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vaoQ); gl.bindBuffer(gl.ARRAY_BUFFER, vboQ);
      gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf, 0, n * ST); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(vaoF); const B = fbo.b; let src = fbo.s;
    u = use(prog.d); B.forEach((b, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(u.px, 1 / src.w, 1 / src.h); gl.uniform1f(u.th, i ? 0 : .1); tri(); src = b; });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); u = use(prog.u);
    for (let i = B.length - 1; i > 0; i--) { const s = B[i], d = B[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.uniform2f(u.px, .5 / s.w, .5 / s.h); gl.uniform1f(u.k, .82); tri(); }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    u = use(prog.c, fbo.s.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B[0].t); gl.uniform1i(u.blm, 1); gl.activeTexture(gl.TEXTURE0);
    rp.fill(0); for (let i = rip.length - 1; i >= 0; i--) { const r = rip[i]; r.t += dt * r.sp; if (r.t > .75) { rip.splice(i, 1); continue; } }
    rip.forEach((r, i) => { rp[i * 4] = .5 + (r.x - cx) * zx / 2; rp[i * 4 + 1] = .5 - (r.y - cy) * zy / 2; rp[i * 4 + 2] = r.t * 1.5; rp[i * 4 + 3] = .05 * r.k * (1 - r.t / .75) * S.fx; });
    gl.uniform4fv(u.rp, rp); gl.uniform1f(u.asp, H / W); gl.uniform1f(u.ab, fx.ab * S.fx); gl.uniform1f(u.dmg, fx.dmg); gl.uniform1f(u.flash, fx.flash * (S.flash ? 1 : .15)); gl.uniform1f(u.low, fx.low); gl.uniform1f(u.sat, fx.sat);
    gl.uniform1f(u.bl, fx.bloom * (.26 + .36 * S.fx)); gl.uniform1f(u.T, T); gl.uniform1f(u.sl, quality > 0 ? 1 : 0); gl.uniform3fv(u.fc, fx.fc); tri(); gl.bindVertexArray(null);
    fx.ab *= Math.exp(-5 * dt); fx.dmg *= Math.exp(-4 * dt); fx.flash *= Math.exp(-7 * dt); fx.beat *= Math.exp(-6 * dt);
  }
  const api = { keepCity: false, shade, light, piece, cast, init, resize, begin, end, spr, ring, dash, beam, slash, hole, bubble, glow, dot, text, ripple, force, seen, setQuality, pal, fx, get quality() { return quality; }, get pk() { return maxP; }, get count() { return n; }, get time() { return T; } };
  return api;
})();
