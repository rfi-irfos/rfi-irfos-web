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
const hide = () => {
  if (closing || !full.open) return;
  closing = true;
  motion(true).finished.then(() => {
    full.close();
    if (tapped) from.blur();   // a finger leaves no focus ring behind; keyboard users keep theirs
    full.getAnimations({ subtree: true }).forEach(a => a.cancel());
    closing = false;
  });
};
document.querySelectorAll('[data-share]').forEach(el => el.addEventListener('click', e => {
  if (full.open) return;
  tapped = e.detail > 0;
  from = el;
  full.showModal();
  full.focus({ preventScroll: true });   // on the dialog itself, not on its button
  full.getAnimations({ subtree: true }).forEach(a => a.cancel());
  motion(false);
}));
full.addEventListener('click', hide);
full.addEventListener('cancel', e => { e.preventDefault(); hide(); });

// Our own pages: the camera flies into the tapped button, then the page loads. Social links stay plain,
// so the phone can still hand them to their apps.
const card = document.querySelector('.card');
let veil;
const reset = () => {
  veil?.remove();
  veil = undefined;
  card.getAnimations().forEach(a => { if (!(a instanceof CSSAnimation)) a.cancel(); });
  document.documentElement.classList.remove('zooming');
};
document.querySelectorAll('.app[href="https://rfi-irfos.com"], .btn[href="https://trust.rfi-irfos.com/"]').forEach(link => {
  link.addEventListener('click', e => {
    if (still.matches || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (veil) return;
    const [x, y] = middle(link), box = card.getBoundingClientRect();
    document.documentElement.classList.add('zooming');
    card.style.transformOrigin = `${x - box.left}px ${y - box.top}px`;
    card.animate([{ transform: 'none' }, { transform: `translate(${innerWidth / 2 - x}px,${innerHeight / 2 - y}px) scale(7)` }],
      { duration: 640, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' });
    veil = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'veil' }));
    veil.animate([{ opacity: 0 }, { opacity: 0, offset: .45 }, { opacity: 1 }], { duration: 640, fill: 'forwards' })
      .finished.then(() => location.assign(link.href));
  });
});
// back from that page (or from the in-app browser of the installed card): the card stands as before
addEventListener('pageshow', reset);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reset(); });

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
