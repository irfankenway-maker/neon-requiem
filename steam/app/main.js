// Desktop shell for Neon Requiem. The game page itself has no network access; only update.js goes online, to look for a newer version.
const { app, BrowserWindow, protocol, session, powerSaveBlocker } = require('electron');
const fs = require('fs'), path = require('path'), update = require('./update.js');
let cur = { version: 0, root: path.join(__dirname, 'game') };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required'); // a controller press does not count as a tap
app.commandLine.appendSwitch('ignore-gpu-blocklist');

async function serve(req) {
  const p = decodeURIComponent(new URL(req.url).pathname), f = path.normalize(path.join(cur.root, p === '/' ? 'index.html' : p));
  if (!f.startsWith(cur.root + path.sep)) return new Response('', { status: 403 });
  try { return new Response(await fs.promises.readFile(f), { headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } }); } catch (e) { return new Response('', { status: 404 }); }
}

let win;
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) win.focus(); });
  app.whenReady().then(() => {
    const data = app.getPath('userData'); cur = update.pick(data, __dirname);
    protocol.handle('app', serve);
    session.defaultSession.webRequest.onBeforeRequest((d, cb) => cb({ cancel: !/^(app|devtools|blob|data):/.test(d.url) }));
    win = new BrowserWindow({ width: 1280, height: 800, fullscreen: !process.argv.includes('--windowed'), backgroundColor: '#05040c', autoHideMenuBar: true, title: 'Neon Requiem', icon: path.join(cur.root, 'icons/icon-512.png'), webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
    win.setMenu(null);
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', (e, u) => { if (!u.startsWith('app://game/')) e.preventDefault(); });
    powerSaveBlocker.start('prevent-display-sleep');
    const flush = () => session.defaultSession.flushStorageData(); // Steam can close games abruptly, so save to disk often
    setInterval(flush, 5000); win.on('close', flush);
    const js = c => win.webContents.executeJavaScript(c).catch(() => false);
    win.webContents.on('did-finish-load', async () => {
      const ok = await js("typeof UI === 'object' && !!document.querySelector('#ui button')");
      if (!ok && !cur.downloaded) return console.log('game did not start');
      if (!ok) { update.reject(data, cur); cur = update.pick(data, __dirname); win.loadURL('app://game/'); return; }
      console.log('game running', cur.version);
      update.check(data, cur).then(got => { if (got) js('window.UPDATE_READY = true'); }).catch(e => console.log('update:', e.message)); // offline is fine
    });
    win.loadURL('app://game/');
  });
  app.on('window-all-closed', () => app.quit());
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => app.quit());
}
