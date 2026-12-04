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
