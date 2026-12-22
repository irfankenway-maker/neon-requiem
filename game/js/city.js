'use strict';
/* The 3D city under the play plane, plus everything solid that stands on it: scenery, trains, debris.
   Every solid is one instanced box in true perspective. z = 0 is the play plane, + goes down to the street, - comes up at the camera.
   Dynamic lights (GFX.light) shade walls and roofs per pixel. */
const City = (() => {
  const BLK = 135, ST = 12, MAX = 520, DMAX = 260, NLM = 12, STREET = .56, UP = 700;
  let gl, prog, vao, vbo, dvbo, dvao, n = 0, dn = 0, style = 0, next = 0, rise = 1, key = '', on = true, T = 0;
  const sb = new Float32Array(MAX * ST), db = new Float32Array(DMAX * ST), smash = new Map(), cars = [], deb = [];
  const L = new Float32Array(NLM * 4), LC = new Float32Array(NLM * 4);
  const VS = `#version 300 es
precision highp float;layout(location=0) in vec4 c0;layout(location=1) in vec4 i0;layout(location=2) in vec4 i1;layout(location=3) in vec4 i2;
uniform vec4 uC;uniform float uR,Rise,T;out vec3 P;out vec2 uv;flat out vec3 N;flat out vec4 col;flat out vec4 inf;out float hh;
void main(){float k=i2.w,zb=i1.x,zt=i1.y;int f=int(c0.w+.5);
if(k<3.5){float d=length(i0.xy-uC.xy)/900.;float r=clamp(Rise*2.2-d-fract(i1.w*7.3)*.35,0.,1.);r=r*r*(3.-2.*r);if(k>2.5){float b=sin(T*.5+i1.w*40.)*.012;zb+=b;zt+=b;zb=mix(1.6,zb,r);zt=mix(1.7,zt,r);}else zt=mix(zb,zt,r);}
float c=cos(i1.z),s=sin(i1.z);vec2 l=c0.xy*i0.zw;vec2 w=i0.xy+vec2(l.x*c-l.y*s,l.x*s+l.y*c);float z=mix(zb,zt,c0.z);
vec3 nn=f==0?vec3(0.,0.,-1.):f==1?vec3(1.,0.,0.):f==2?vec3(-1.,0.,0.):f==3?vec3(0.,1.,0.):vec3(0.,-1.,0.);N=vec3(nn.x*c-nn.y*s,nn.x*s+nn.y*c,nn.z);
P=vec3(w,z);hh=(zb-zt)*${UP}.;uv=f==0?l:vec2(f<3?l.y:l.x,(zb-z)*${UP}.);col=vec4(i2.rgb,k);inf=vec4(i0.zw,i1.w,float(f));
vec2 q=w-uC.xy;float rc=cos(uR),rs=sin(uR);q=vec2(q.x*rc-q.y*rs,q.x*rs+q.y*rc);float W=1.+z;gl_Position=vec4(q.x*uC.z,-q.y*uC.w,((z+.5)/2.4*2.-1.)*W,W);}`;
  const FS = `#version 300 es
precision highp float;in vec3 P;in vec2 uv;flat in vec3 N;flat in vec4 col;flat in vec4 inf;in float hh;
uniform vec3 A,B,Bg;uniform float T,beat,Rise,Sty,Dim;uniform int NL;uniform vec4 Lp[${NLM}],Lc[${NLM}];out vec4 o;
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
void main(){int k=int(col.w+.5),f=int(inf.w+.5);float sd=inf.z,s=Sty;vec3 c=vec3(0.),alb=vec3(.3);
if(k==4){vec2 g=P.xy/${BLK}.;alb=vec3(.16);
 if(s<.5){float a=ns(P.xy*.012+vec2(T*.16,T*.07)),b=ns(P.xy*.03-vec2(T*.12,-T*.2));float r=pow(1.-abs(a+b*.6-.8),9.);c=Bg*2.2+A*r*.11+B*pow(ns(P.xy*vec2(.02,.004)+vec2(0.,T*.2)),5.)*.22;alb=vec3(.42);}
 else if(s<1.5){vec2 F=abs(fract(g-.5)-.5);float ry=floor(g.y+.5),rx=floor(g.x+.5),a=h(vec2(ry,3.)),b=h(vec2(rx,9.));float px=fract(g.x*.6*(a>.5?1.:-1.)-T*(.2+.2*a)+a*7.),py=fract(g.y*.6*(b>.5?1.:-1.)-T*(.2+.2*b)+b*7.);
  c=Bg*1.6+(A*.6+.3)*pow(px,14.)*exp(-F.y*F.y*2600.)*.7+(B*.7+.25)*pow(py,14.)*exp(-F.x*F.x*2600.)*.7+A*.05*exp(-min(F.x,F.y)*22.);}
 else if(s<2.5){float a=ns(P.xy*.011+T*.03),b=ns(P.xy*.027-vec2(T*.05,0.)+a*3.);float m=ss(.5,.62,a*.55+b*.5);float cr=pow(1.-abs(b*2.-1.),10.);c=Bg*1.4+vec3(1.,.30,.05)*(m*(.30+.12*sin(T+a*9.))+cr*.14);}
 else if(s<3.5){vec2 q=(fract(g)-.5);float r=length(q),a=atan(q.y,q.x);float ro=ss(.03,.0,abs(r-.32))+ss(.02,.0,abs(r-.2))+ss(.35,.9,cos(a*8.+T*.3))*step(.2,r)*step(r,.32)*.6;c=Bg*1.7+mix(A,B,h(floor(g)))*ro*.13*(.7+.5*beat);}
 else{float a=ns(P.xy*.009-T*.05),b=ns(P.xy*.02+a*4.);c=Bg*1.3+mix(A,B,.45)*pow(a*b*1.6,3.)*.16+B*pow(1.-abs(b*2.-1.),18.)*.13;}
 c*=ss(0.,.6,Rise);}
else if(k==5){c=col.rgb*(f==0?1.:.7);alb=vec3(0.);}
else if(k==6||k==7){alb=col.rgb*.8+.1;vec2 e=f==0?inf.xy-abs(uv):vec2(min((f<3?inf.y:inf.x)-abs(uv.x),99.),min(uv.y,hh-uv.y));float ed=min(e.x,e.y);c=col.rgb*(.10+(f==0?.10:0.))+col.rgb*ss(1.7,.5,ed)*.95;
 if(k==7&&f>0)c+=vec3(1.,.9,.7)*step(.35,fract(uv.x/9.))*ss(2.,3.,uv.y)*ss(hh-3.,hh-6.,uv.y)*.8;if(k==7&&f==0)c+=col.rgb*step(abs(uv.y),1.2)*.8;if(k==6&&f>0)c+=col.rgb*step(.5,fract(uv.y/11.-T*.4))*.12;}
else{vec3 nc=mix(A,B,step(.55,fract(sd*3.7)));
 if(f==0){vec2 e=inf.xy-abs(uv);float ed=min(e.x,e.y);c=Bg*2.6+nc*.035+nc*ss(2.4,.5,ed)*.62*(.75+.4*beat);
  if(k==0){float r=fract(sd*17.);if(r<.2){float q=length(uv);c+=nc*(ss(1.,.2,abs(q-min(inf.x,inf.y)*.55)))*.22;}else if(r<.5)c+=nc*ss(.35,.0,abs(fract(uv.x/9.)-.5))*step(4.,ed)*.07;else if(r<.6)c+=vec3(1.,.15,.15)*exp(-dot(uv,uv)*.25)*(.5+.5*sin(T*3.+sd*50.))*1.2;}
  if(k==1)c+=col.rgb*(.17+.10*step(.5,fract(uv.y/5.)));alb=vec3(.34);}
 else{float up=uv.y/max(hh,1.);c=Bg*(1.+1.4*up);alb=vec3(.4);float cx=min((f<3?inf.y:inf.x)-abs(uv.x),99.);
  if(k==0){vec2 g=vec2(uv.x/7.,uv.y/11.),id=floor(g),q=fract(g);float r=h(id+sd*91.+float(f)*13.);float w=step(.22,q.x)*step(q.x,.78)*step(.25,q.y)*step(q.y,.75)*step(3.,cx);float fl=r>.985?step(.5,fract(T*2.+r*77.)):1.;
   c+=mix(mix(vec3(1.,.78,.5),nc,.55),nc,step(.84,r))*w*step(.60,r)*fl*(.30+.62*step(.90,r))*(.4+.6*up);if(fract(sd*29.)>.7&&f==int(1.+fract(sd*41.)*3.99))c+=nc*step(abs(uv.x),2.6)*step(hh*.35,uv.y)*step(.12,fract(uv.y/16.))*.75;}
  if(k==1)c+=col.rgb*(.10+.10*step(.5,fract(uv.x/3.)))*(.5+up);
  if(k==2){float q=abs(fract(uv.x/13.)-.5);float ar=step(q,.2)*step(9.,uv.y)*step(uv.y,hh-7.);c+=nc*ar*(.05+.2*pow(fract(uv.y/70.-T*.22+sd),6.))*(1.+beat);}
  if(k==3)c+=A*pow(ns(vec2(uv.x*.2+sd*40.,uv.y*.08-T*.3)),5.)*.9;
  c+=nc*(ss(1.8,.3,cx)*.34+.05)*up;c*=.4+.6*ss(0.,60.,uv.y);}
 if(k==3)c+=A*.05;}
vec3 p=vec3(P.xy,P.z*${UP}.);vec3 li=vec3(0.);
for(int i=0;i<${NLM};i++){if(i>=NL)break;vec3 d=vec3(Lp[i].xy,-26.)-p;float r=Lp[i].z,l2=dot(d,d);float at=max(0.,1.-l2/(r*r));if(at<=0.)continue;li+=Lc[i].rgb*at*at*max(0.,dot(N,d)*inversesqrt(l2)*.85+.15);}
c+=li*alb*(k==4?.55:.95);
if(k<5){float fog=ss(-.05,.66,P.z);c=mix(c,Bg*1.7,fog*.5)*Dim;}
o=vec4(c,1.);}`;
  function init(g, mk) {
    gl = g; prog = mk(VS, FS); const v = []; const q = (f, a, b, c, d) => [a, b, c, b, d, c].forEach(p => v.push(p[0], p[1], p[2], f));
    q(0, [-1, -1, 1], [1, -1, 1], [-1, 1, 1], [1, 1, 1]); q(1, [1, -1, 0], [1, 1, 0], [1, -1, 1], [1, 1, 1]); q(2, [-1, -1, 0], [-1, 1, 0], [-1, -1, 1], [-1, 1, 1]); q(3, [-1, 1, 0], [1, 1, 0], [-1, 1, 1], [1, 1, 1]); q(4, [-1, -1, 0], [1, -1, 0], [-1, -1, 1], [1, -1, 1]);
    const cb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    const mkv = bytes => { const a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, ST * 4, i * 16); gl.vertexAttribDivisor(i + 1, 1); } gl.bindVertexArray(null); return [a, b]; };
    [vao, vbo] = mkv(sb.byteLength); [dvao, dvbo] = mkv(db.byteLength); key = '';
  }
  const hs = (x, y, k) => { const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  function put(b, i, x, y, hw, hh, zb, zt, rot, seed, c, kind) { i *= ST; b[i] = x; b[i + 1] = y; b[i + 2] = hw; b[i + 3] = hh; b[i + 4] = zb; b[i + 5] = zt; b[i + 6] = rot; b[i + 7] = seed; b[i + 8] = c[0]; b[i + 9] = c[1]; b[i + 10] = c[2]; b[i + 11] = kind; }
  const NOC = [0, 0, 0], CT = [[.9, .3, .15], [.1, .6, .8], [.85, .65, .15], [.25, .7, .4], [.7, .2, .55]];
  function add(x, y, hw, hh, zt, rot, sd, kind, c, zb = STREET) { if (n < MAX) put(sb, n++, x, y, hw, hh, zb, zt, rot, sd, c || NOC, kind); }
  /* one block of the current district */
  function block(bx, by) {
    const r = k => hs(bx, by, k + style * 31), x = (bx + .5) * BLK, y = (by + .5) * BLK, cut = smash.get(bx + ',' + by), h = z => cut ? lerp(STREET, z, .18 + .12 * r(77)) : z, sd = r(1), a = r(2);
    if (style === 0) { if (a < .3) return; if (a < .42) { add(x, y, 40, 40, h(.12 + r(3) * .2), 0, sd, 0); return; } add(x, y, 54, 50, .5, 0, sd, 1, [.1, .16, .22]); const m = 3 + (r(4) * 4 | 0); for (let i = 0; i < m; i++) add(x - 38 + (i % 4) * 25, y + (r(5 + i) - .5) * 46, 10, 24, h(.46 - .04 * (r(12 + i) * 4 | 0)), 0, r(20 + i), 1, CT[r(30 + i) * 5 | 0], .5); if (r(9) > .72) { add(x - 44, y, 4, 4, h(.14), 0, sd, 0); add(x + 4, y, 52, 3, h(.13), 0, sd, 1, CT[2], h(.15)); } }
    else if (style === 1) { const w = 34 + r(3) * 18, d = 34 + r(4) * 18, z = .05 + Math.pow(r(5), 1.6) * .36; if (a < .22) { for (let i = 0; i < 4; i++) add(x + (i & 1 ? 28 : -28), y + (i & 2 ? 28 : -28), 20, 20, h(.2 + r(6 + i) * .25), 0, r(10 + i), 0); return; } add(x, y, w, d, h(z + .1), 0, sd, 0); if (a > .4) add(x + (r(7) - .5) * 14, y + (r(8) - .5) * 14, w * .62, d * .62, h(z), 0, r(9), 0); if (a > .8) add(x, y, 2, 2, h(z - .03), 0, sd, 0); }
    else if (style === 2) { if (a < .16) return; if (a < .55) { add(x, y, 52, 26, h(.42), r(3) > .5 ? PI / 2 : 0, sd, 0); add(x + 20, y - 30, 9, 9, h(.08 + r(4) * .12), .78, r(5), 0); add(x - 24, y - 30, 7, 7, h(.12 + r(6) * .12), .78, r(7), 0); } else { add(x, y, 38, 38, h(.36 + r(4) * .08), 0, sd, 0); add(x, y, 24, 24, h(.22 + r(5) * .1), .78, r(6), 0); add(x + 46, y, 5, 46, h(.4), 0, r(8), 1, [.6, .2, .06]); } }
    else if (style === 3) { const t = .04 + r(3) * .2; add(x, y, 40, 40, h(t + .22), 0, sd, 2); add(x, y, 27, 27, h(t + .12), .78, r(4), 2); add(x, y, 13, 13, h(t + .04), 0, r(5), 2); add(x, y, 4, 4, h(t), .78, r(6), 2); if (a > .5) for (let i = 0; i < 4; i++) { const q = i * PI / 2 + PI / 4; add(x + Math.cos(q) * 62, y + Math.sin(q) * 62, 4, 15, h(.3), q, r(7 + i), 2); } }
    else { const m = 1 + (a * 3 | 0); for (let i = 0; i < m; i++) { const w = 12 + r(3 + i) * 34, z = .06 + r(8 + i) * .4; add(x + (r(13 + i) - .5) * 90, y + (r(18 + i) - .5) * 90, w, w * (.4 + r(23 + i) * .8), z, r(28 + i) * TAU, r(33 + i), 3, NOC, z + .05 + r(38 + i) * .16); } }
  }
  function build(cx, cy) {
    const z = cam.zoom, w = cam.w * (1 + STREET) / z / 2 + 40, h = cam.h * (1 + STREET) / z / 2 + 40, x0 = Math.floor((cx - w) / BLK), x1 = Math.floor((cx + w) / BLK), y0 = Math.floor((cy - h) / BLK), y1 = Math.floor((cy + h) / BLK), k = [x0, x1, y0, y1, style, smash.size].join();
    if (k === key) return false; key = k; n = 0; put(sb, n++, cx, cy, w * 1.6, h * 1.6, STREET, STREET, 0, 0, NOC, 4); for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) block(i, j); return true;
  }
  const uni = (e, u) => { gl.useProgram(prog.p); gl.uniform4f(u.uC, e.cx, e.cy, e.zx, e.zy); gl.uniform1f(u.uR, e.roll); gl.uniform1f(u.T, T); gl.uniform1f(u.Rise, rise); gl.uniform1f(u.Sty, style); gl.uniform1f(u.beat, GFX.fx.beat); gl.uniform1f(u.Dim, .92); gl.uniform3fv(u.A, GFX.pal.a); gl.uniform3fv(u.B, GFX.pal.b); gl.uniform3fv(u.Bg, GFX.pal.bg); gl.uniform1i(u.NL, e.nl); gl.uniform4fv(u.Lp, L); gl.uniform4fv(u.Lc, LC); };
  /* flying traffic between the towers */
  function traffic(dt) {
    while (cars.length < 26) cars.push({ x: cam.x + rnd(-600, 600), y: cam.y + rnd(-900, 900), a: (rndi(0, 3)) * PI / 2, v: rnd(70, 190), z: rnd(.16, .42), c: pick([[1, .25, .3], [.3, .9, 1], [1, .85, .6], [1, .3, .8]]) });
    for (const c of cars) { c.x += Math.cos(c.a) * c.v * dt; c.y += Math.sin(c.a) * c.v * dt; const w = cam.w * .85 + 60, h = cam.h * .85 + 60; if (c.x > cam.x + w) c.x -= 2 * w; if (c.x < cam.x - w) c.x += 2 * w; if (c.y > cam.y + h) c.y -= 2 * h; if (c.y < cam.y - h) c.y += 2 * h; box(c.x, c.y, 6, 1.7, c.z, c.z - .006, c.a, 0, c.c, 5); }
  }
  function box(x, y, hw, hh, zb, zt, rot, seed, c, kind) { if (dn < DMAX && Math.abs(x - cam.x) < cam.w && Math.abs(y - cam.y) < cam.h) put(db, dn++, x, y, hw, hh, zb, zt, rot, seed, c, kind); }
  function debris(x, y, c, m = 8, sp = 200, sz = 6) { for (let i = 0; i < m && deb.length < 110; i++) { const a = rnd(TAU), v = rnd(.3, 1) * sp; deb.push({ x: x + rnd(-6, 6), y: y + rnd(-6, 6), z: -.05, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: -rnd(.15, .6), r: rnd(TAU), w: rnd(-8, 8), s: sz * rnd(.4, 1.2), t: 0, c }); } }
  function stepDebris(dt) { for (let i = deb.length - 1; i >= 0; i--) { const d = deb[i]; d.t += dt; d.vz += 1.5 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.r += d.w * dt; if (d.z > STREET || d.t > 2.4) { deb[i] = deb[deb.length - 1]; deb.pop(); continue; } box(d.x, d.y, d.s, d.s * .7, d.z + d.s / UP * .8, d.z - d.s / UP * .8, d.r, 0, d.c, 6); } }
  return {
    init, box, debris, get style() { return style; }, get rise() { return rise; }, get count() { return [n, dn, deb.length]; }, set on(v) { on = v; }, get on() { return on; },
    /* the old district folds down, the new one grows */
    set(s, snap) { next = s; if (snap) { style = s; rise = 1; key = ''; smash.clear(); } },
    smash(x, y, r) { let m = 0; for (let j = Math.floor((y - r) / BLK); j <= Math.floor((y + r) / BLK); j++) for (let i = Math.floor((x - r) / BLK); i <= Math.floor((x + r) / BLK); i++) if (hyp((i + .5) * BLK - x, (j + .5) * BLK - y) < r + 60 && !smash.has(i + ',' + j) && smash.size < 300) { smash.set(i + ',' + j, 1); if (m++ < 5) debris((i + .5) * BLK, (j + .5) * BLK, GFX.pal.a.map(v => v * .5 + .2), 5, 160, 12); } },
    begin() { dn = 0; },
    step(dt) { T += dt; if (T > 3000) T = 0; if (next !== style) { rise -= dt * 1.3; if (rise <= 0) { rise = 0; style = next; key = ''; smash.clear(); } } else if (rise < 1) rise = Math.min(1, rise + dt * .55); if (on) traffic(dt); stepDebris(dt); },
    lights(a, m) { L.fill(0); LC.fill(0); const k = Math.min(a.length, m); for (let i = 0; i < k; i++) { const l = a[i]; L[i * 4] = l.x; L[i * 4 + 1] = l.y; L[i * 4 + 2] = l.r; LC[i * 4] = l.c[0] * l.a; LC[i * 4 + 1] = l.c[1] * l.a; LC[i * 4 + 2] = l.c[2] * l.a; } return k; },
    back(e) { if (!on) return; const re = build(e.cx, e.cy); uni(e, prog.u); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(vao); if (re) { gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sb, 0, n * ST); } gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, n); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null); },
    front(e) { if (!dn) return; uni(e, prog.u); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(dvao); gl.bindBuffer(gl.ARRAY_BUFFER, dvbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, db, 0, dn * ST); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, dn); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null); }
  };
})();
