'use strict';
/* Installable web app: offline worker, install button, Android back button. */
const App = (() => {
  const alone = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const DESK = /Electron/.test(navigator.userAgent);
  let ask = null, armed = false;

  if (!DESK && 'serviceWorker' in navigator && isSecureContext) {
    // A new version downloads in the background and is switched on at the next launch, never mid-run.
    const had = !!navigator.serviceWorker.controller; let swap = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && swap) { swap = false; location.reload(); } });
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(r => {
      if (r.waiting && had && G.state !== 'play') { swap = true; r.waiting.postMessage('update'); }
      // Already open when a new version arrives: switch over while the main menu is showing, never mid-run.
      const ready = () => { if (!r.waiting || !had || swap) return; if (document.querySelector('.home') && G.state !== 'play') { swap = true; r.waiting.postMessage('update'); } };
      setInterval(ready, 1500);
      let last = Date.now(); addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 6e5) { last = Date.now(); r.update().catch(() => { }); } });
    }).catch(e => console.warn('Offline mode is unavailable:', e));
  }

  addEventListener('beforeinstallprompt', e => { ask = e; });
  addEventListener('appinstalled', () => { ask = null; keep(); });
  // Ask the browser not to clear the save when storage runs low.
  function keep() { try { navigator.storage.persist().catch(() => { }); } catch (e) { } }

  // Installed on Android, the back button pauses or goes back a screen instead of closing the game.
  if (!DESK && alone()) {
    keep();
    addEventListener('pointerup', () => { if (!armed) { armed = true; history.pushState({ game: 1 }, ''); } });
    addEventListener('popstate', () => { armed = false; if (window.onAppBack()) { armed = true; history.pushState({ game: 1 }, ''); } });
  }

  return {
    /* Settings row. Empty once the game is installed. */
    row() {
      if (DESK) return `<div class="opt"><span>${window.UPDATE_READY ? 'Update ready. It starts next time you open the game' : 'Neon Requiem for desktop'}</span><button class="btn cut" data-a="exit">Quit game</button></div>`; if (alone()) return '';
      const how = ios ? 'In Safari, tap Share, then Add to Home Screen' : 'Full screen, with its own icon. Works offline';
      return `<div class="opt"><span>Install the game<small id="how">${how}</small></span>${ios ? '' : '<button class="btn cut" data-a="inst">Install</button>'}</div>`;
    },
    async install() {
      const h = document.getElementById('how');
      if (!ask) { if (h) h.textContent = 'Open your browser menu and choose Install app or Add to Home screen'; return; }
      const e = ask; ask = null; e.prompt(); const c = await e.userChoice;
      if (h) h.textContent = c.outcome === 'accepted' ? 'Installing. Look for the icon on your home screen' : 'Not installed. You can also install from the browser menu';
    }
  };
})();
