const buttons = document.querySelectorAll('[data-lang]');
const setLang = lang => {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-de]').forEach(el => { el.textContent = el.dataset[lang]; });
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
};
buttons.forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
setLang(navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en');

// Motion runs through element.animate(), so open and close look the same on every phone (CSS discrete
// transitions are missing in many of them and made the QR code pop in and out).
const still = matchMedia('(prefers-reduced-motion: reduce)');
const ease = 'cubic-bezier(.16,1,.3,1)';
const middle = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

// the QR code full screen grows out of the share button; any tap or Escape lets it fall back into it
const full = document.getElementById('qrfull');
const code = full.querySelector('img');
let from, closing = false, tapped = false;
const motion = reverse => {
  const [bx, by] = middle(from), [cx, cy] = middle(code);
  const run = (el, frames, ms) => el.animate(reverse ? [...frames].reverse() : frames,
    { duration: still.matches ? 1 : ms, easing: reverse ? 'cubic-bezier(.5,0,.2,1)' : ease, fill: 'both' });
  run(full, [{ opacity: 0 }, { opacity: 1 }], reverse ? 340 : 300);
  run(full.querySelector('.btn'), [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], reverse ? 220 : 520);
  return run(code, [{ transform: `translate(${bx - cx}px,${by - cy}px) scale(.12)`, opacity: 0 }, { transform: 'none', opacity: 1 }], reverse ? 340 : 520);
};
// A plain layer rather than <dialog>: the browser's own dialog moves the focus around on close and
// flashed a frame over the whole screen on phones.
const card0 = document.querySelector('.card');
const open = () => !full.hidden;
const hide = () => {
  if (closing || !open()) return;
  closing = true;
  motion(true).finished.then(() => {
    full.hidden = true;
    full.getAnimations({ subtree: true }).forEach(a => a.cancel());
    card0.inert = false;
    if (!tapped) from.focus();   // keyboard users get their place back
    closing = false;
  });
};
document.querySelectorAll('[data-share]').forEach(el => el.addEventListener('click', e => {
  if (open()) return;
  from = el;
  tapped = e.detail > 0;
  el.blur();
  full.hidden = false;
  card0.inert = true;
  if (!tapped) full.querySelector('.btn').focus();
  history.pushState({ qr: true }, '');   // so the phone's back gesture closes the code, not the card
  motion(false);
}));
const dismiss = () => { if (history.state?.qr) history.back(); else hide(); };
full.addEventListener('click', dismiss);
addEventListener('keydown', e => { if (e.key === 'Escape' && open()) dismiss(); });
addEventListener('popstate', hide);

// On phones every link dives in: the tapped button opens up into the whole screen, then its target loads.
// Only two finished layers move (a plain pane and the symbol), by transform and opacity alone, so the phone
// never has to redraw anything while it moves. Scaling the whole card stuttered (Simeon 2026-12-05).
// With a mouse the links stay as they are and open a new tab.
const card = document.querySelector('.card');
const phone = matchMedia('(hover:none) and (pointer:coarse)');
let veil, dive = [], timer;
const reset = () => {
  clearTimeout(timer);
  dive.forEach(a => a.cancel());
  dive = [];
  veil?.remove();
  veil = undefined;
};
// surface again: the same motion backwards
const surface = () => {
  if (!veil) return;
  clearTimeout(timer);
  dive.forEach(a => { a.updatePlaybackRate(1.3); a.reverse(); });
  const running = veil;
  Promise.all(dive.map(a => a.finished)).then(() => { if (veil === running) reset(); }, () => {});
};
const go = link => {
  const away = link.protocol === 'https:' && !link.download;
  if (away) location.assign(link.href);
  else {
    const a = Object.assign(document.createElement('a'), { href: link.href });
    if (link.download) a.download = link.download;   // an empty download attribute would break the mail link
    a.click();   // mail app or contact file: the card stays, so it comes back up
  }
  timer = setTimeout(surface, away ? 5000 : 500);
};
document.querySelectorAll('.app, .actions a.btn, footer a').forEach(link => {
  link.addEventListener('click', e => {
    if (!phone.matches || still.matches) return;
    e.preventDefault();
    if (veil) return;
    const r = link.getBoundingClientRect(), icon = link.querySelector('svg');
    veil = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'veil' }));
    const pane = veil.appendChild(document.createElement('i'));
    const timing = { duration: 460, easing: 'cubic-bezier(.4,0,.1,1)', fill: 'both' };
    dive = [
      pane.animate([
        { transform: `translate(${r.left - pane.offsetLeft}px,${r.top - pane.offsetTop}px) scale(${r.width / pane.offsetWidth},${r.height / pane.offsetHeight})`, opacity: 0 },
        { opacity: 1, offset: .3 },
        { transform: 'none', opacity: 1 }], timing),
      card.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(1.08)', opacity: 0 }], timing),
    ];
    if (icon) {
      // drawn once at its final size and scaled down to the tapped one, so it stays sharp
      const big = veil.appendChild(icon.cloneNode(true)), s = icon.getBoundingClientRect(), end = big.getBoundingClientRect();
      dive.push(big.animate([
        { transform: `translate(${s.left + s.width / 2 - end.left - end.width / 2}px,${s.top + s.height / 2 - end.top - end.height / 2}px) scale(${s.width / end.width})` },
        { transform: 'none' }], timing));
    }
    dive[0].finished.then(() => { if (dive[0]?.playbackRate > 0) go(link); }, () => {});
  });
});
// coming back (back button, or from the app or in-app browser that opened): the card surfaces
addEventListener('pageshow', e => { if (e.persisted) surface(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') surface(); });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

// "Add to home screen": Chrome/Android hands us beforeinstallprompt, iOS Safari has no such event and gets a hint.
// Hidden when installed; closing it keeps it away for 30 days. Same behaviour as on the website.
const box = document.getElementById('install');
const KEY = 'rfi-install-dismissed';
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let snoozed = false;
try { snoozed = Date.now() - Number(localStorage.getItem(KEY) || 0) < 30 * 864e5; } catch {}
const later = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch {} box.hidden = true; };
const offer = kind => { box.dataset.kind = kind; setTimeout(() => { box.hidden = false; }, 2500); };
if (!installed && !snoozed) {
  let prompt;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; offer('android'); });
  if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent)) offer('ios');
  addEventListener('appinstalled', () => { box.hidden = true; });
  box.querySelector('.add').addEventListener('click', async () => {
    await prompt.prompt();
    if ((await prompt.userChoice).outcome === 'dismissed') later(); else box.hidden = true;
  });
  box.querySelector('.later').addEventListener('click', later);
}
