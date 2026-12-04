const buttons = document.querySelectorAll('[data-lang]');
const setLang = lang => {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-de]').forEach(el => { el.textContent = el.dataset[lang]; });
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
};
buttons.forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
setLang(navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en');

// the QR code full screen; any tap or Escape closes it again
const full = document.getElementById('qrfull');
document.querySelectorAll('[data-share]').forEach(el => el.addEventListener('click', () => full.showModal()));
full.addEventListener('click', () => full.close());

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
