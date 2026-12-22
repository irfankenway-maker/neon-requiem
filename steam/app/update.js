// Keeps the game files current. The zip holds one copy of the game; newer copies are downloaded in the background
// to the save folder and used from the next launch. The runtime itself is not touched.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFile } = require('child_process');
const BASE = 'https://github.com/irfankenway-maker/neon-requiem/releases/download/steam-deck/';
const readV = f => { try { return +JSON.parse(fs.readFileSync(f, 'utf8')).version || 0; } catch (e) { return 0; } };
const dirOf = data => path.join(data, 'updates'), complete = d => fs.existsSync(path.join(d, 'index.html'));

// The newest usable copy: a downloaded one, or the one that came in the zip.
function pick(data, app) {
  let best = { version: readV(path.join(app, 'build.json')), root: path.join(app, 'game') };
  let names = []; try { names = fs.readdirSync(dirOf(data)); } catch (e) { }
  for (const n of names) if (/^\d+$/.test(n) && +n > best.version && complete(path.join(dirOf(data), n)) && !fs.existsSync(path.join(dirOf(data), n + '.bad'))) best = { version: +n, root: path.join(dirOf(data), n), downloaded: true };
  return best;
}
// A copy that will not start is marked so it is never tried again.
function reject(data, cur) { if (cur.downloaded) fs.writeFileSync(path.join(dirOf(data), cur.version + '.bad'), ''); }

async function check(data, cur, base = BASE) {
  const get = async f => { const r = await fetch(base + f, { cache: 'no-store', signal: AbortSignal.timeout(180000) }); if (!r.ok) throw new Error(f + ' ' + r.status); return Buffer.from(await r.arrayBuffer()); };
  const m = JSON.parse(await get('game.json')), v = +m.version, U = dirOf(data);
  if (!Number.isSafeInteger(v) || v <= cur.version || fs.existsSync(path.join(U, v + '.bad')) || complete(path.join(U, String(v)))) return false;
  const b = await get('game.tar.gz'); if (crypto.createHash('sha256').update(b).digest('hex') !== m.sha256) throw new Error('checksum');
  const tmp = path.join(U, 'part'); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  const z = path.join(U, 'part.tar.gz'); fs.writeFileSync(z, b);
  await new Promise((ok, no) => execFile('tar', ['-xzf', z, '-C', tmp], e => e ? no(e) : ok())); fs.rmSync(z);
  if (!complete(tmp)) throw new Error('incomplete'); fs.renameSync(tmp, path.join(U, String(v)));
  for (const n of fs.readdirSync(U)) if (/^\d+$/.test(n) && +n !== v && +n !== cur.version) fs.rmSync(path.join(U, n), { recursive: true, force: true });
  return true;
}
module.exports = { pick, reject, check };
