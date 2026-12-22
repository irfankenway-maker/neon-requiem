// Copies game/ to dist/ and gives the offline worker its file list. Run: npm run build
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const SRC = path.join(__dirname, 'game'), OUT = path.join(__dirname, 'dist');
const skip = f => /^dev-/.test(path.basename(f)) || path.basename(f).startsWith('.');
const list = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? list(path.join(d, e.name)) : [path.join(d, e.name)]);

fs.rmSync(OUT, { recursive: true, force: true });
const files = {};
for (const f of list(SRC).filter(f => !skip(f)).sort()) {
  const rel = path.relative(SRC, f).split(path.sep).join('/'), to = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(f, to);
  if (rel === 'sw.js') continue;
  files[rel === 'index.html' ? '/' : '/' + rel] = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 12);
}
const sw = path.join(OUT, 'sw.js'), code = fs.readFileSync(sw, 'utf8');
if (!code.includes('{/*FILES*/}')) throw new Error('sw.js has no file list marker');
fs.writeFileSync(sw, code.replace('{/*FILES*/}', JSON.stringify(files, null, 1)));
console.log(`dist/ ready: ${Object.keys(files).length} files`);
