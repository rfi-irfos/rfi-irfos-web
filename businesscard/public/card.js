const buttons = document.querySelectorAll('[data-lang]');
const setLang = lang => {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-de]').forEach(el => { el.textContent = el.dataset[lang]; });
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
};
buttons.forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
setLang(navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
