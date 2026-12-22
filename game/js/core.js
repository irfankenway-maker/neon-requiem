'use strict';
/* Neon Requiem - shared helpers and the save file. */
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[(Math.random() * a.length) | 0];
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const hyp = (x, y) => Math.sqrt(x * x + y * y);
const easeOut = t => 1 - (1 - t) * (1 - t) * (1 - t);
const easeBack = t => { const c = 1.70158; t -= 1; return 1 + (c + 1) * t * t * t + c * t * t; };
const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const fmt = n => { n = Math.round(n); return n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(n >= 1e5 ? 0 : 1) + 'k' : String(n); };
const clock = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; }
function wpick(items, w) { let s = 0; for (const i of items) s += w(i); let r = Math.random() * s; for (const i of items) { r -= w(i); if (r <= 0) return i; } return items[items.length - 1]; }

/* ---------- save ---------- */
const SAVE_KEY = 'neon-requiem-v1';
const Save = {
  d: null, cloud: null, cloudBusy: false, cloudDirty: false,
  fresh() {
    return {
      v: 1, at: 0, lumen: 0, tree: {}, heroes: { vesper: 1 }, hero: 'vesper', threat: 0, threatMax: 0,
      missions: {}, seenW: {}, evos: {}, seenE: {}, relics: {}, run: null, tut: 0, fus: {}, bond: {}, sig: 0, tok: 2, drink: null, ending: 0,
      st: { runs: 0, wins: 0, kills: 0, time: 0, best: 0, bestKills: 0, bestCombo: 0, bosses: 0, elites: 0, evos: 0, dashes: 0, grazes: 0, caches: 0, beacons: 0, lumen: 0, ults: 0, maxLevel: 0 },
      set: { music: .7, sfx: .8, fx: 1, shake: .8, nums: 1, vib: 1, flash: 1, q: 'auto', side: 'right' }
    };
  },
  merge(raw) {
    const f = this.fresh();
    if (!raw || typeof raw !== 'object') return f;
    const o = Object.assign(f, raw); const g = this.fresh();
    o.st = Object.assign(g.st, raw.st); o.set = Object.assign(g.set, raw.set);
    if (!o.heroes || !o.heroes.vesper) o.heroes = Object.assign({ vesper: 1 }, o.heroes);
    return o;
  },
  load() {
    let raw = null; try { raw = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { }
    this.d = this.merge(raw); return this.d;
  },
  commit() {
    this.d.at = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.d)); } catch (e) { }
    this.push();
  },
  /* Private per-player copy in the artifact's store, so progress follows the account. Absent in the app build. */
  async linkCloud(onNewer) {
    try {
      if (!window.claude || !window.claude.use) return;
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      if (!db || !user) return; const id = await user.id(); if (!id) return;
      const doc = db.doc('data/users/' + id + '/save');
      const s = await doc.get();
      if (s.metadata && s.metadata.fromCache && !s.exists) return;
      this.cloud = doc;
      if (s.exists) {
        const c = JSON.parse(s.data().json);
        if (c && c.at > (this.d.at || 0)) { this.d = this.merge(c); try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.d)); } catch (e) { } onNewer(); return; }
      }
      if (this.d.at) this.push();
    } catch (e) { }
  },
  async push() {
    if (!this.cloud) return; if (this.cloudBusy) { this.cloudDirty = true; return; }
    this.cloudBusy = true;
    try { await this.cloud.set({ json: JSON.stringify(this.d) }); } catch (e) { }
    setTimeout(() => { this.cloudBusy = false; if (this.cloudDirty) { this.cloudDirty = false; this.push(); } }, 4000);
  },
  exportCode() { return 'NR1.' + btoa(unescape(encodeURIComponent(JSON.stringify(Object.assign({}, this.d, { run: null }))))); },
  importCode(s) {
    try {
      s = s.trim(); if (!s.startsWith('NR1.')) return false;
      const o = JSON.parse(decodeURIComponent(escape(atob(s.slice(4))))); if (!o || o.v !== 1) return false;
      this.d = this.merge(o); this.commit(); return true;
    } catch (e) { return false; }
  }
};
Save.load();
const buzz = p => { if (Save.d.set.vib && typeof Pad !== 'undefined') Pad.rumble(p); if (Save.d.set.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } };
