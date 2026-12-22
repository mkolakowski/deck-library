/* Shared by every page: turns on offline use, loads new versions quietly, and marks the current nav link. */
"use strict";
const APP = {
  standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
  ios: /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  prompt: null,
  nav(name){ for (const a of document.querySelectorAll('.shell nav a')) a.dataset.n === name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); },
  message(text, label, run){
    let el = document.getElementById('appmsg');
    if (!el){ el = document.createElement('div'); el.id = 'appmsg'; el.setAttribute('role', 'status'); document.body.append(el); }
    const s = document.createElement('span'), b = document.createElement('button');
    s.textContent = text; b.textContent = label; b.onclick = () => { el.remove(); run?.(); };
    el.replaceChildren(s, b);
  }
};
addEventListener('beforeinstallprompt', e => { e.preventDefault(); APP.prompt = e; dispatchEvent(new Event('app-installable')); });
addEventListener('appinstalled', () => { APP.prompt = null; dispatchEvent(new Event('app-installable')); });
if ('serviceWorker' in navigator && location.protocol !== 'file:'){
  /* A new version is saved but this page is the old one: swap quietly when the app is put away or brought back,
     never while it's being looked at. The tracker keeps its game in cookies, so a reload loses nothing. */
  let waiting = false;
  const swap = () => { if (waiting) location.reload(); };
  navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'updated'){ waiting = true; if (document.hidden) swap(); } });
  document.addEventListener('visibilitychange', swap);
  addEventListener('pageshow', e => { if (e.persisted) swap(); });
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  if (APP.standalone) navigator.storage?.persist?.().catch(() => {});
}
