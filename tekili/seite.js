import { T } from './i18n.js';
const $$ = s => [...document.querySelectorAll(s)];
document.documentElement.classList.remove('ohne-js');
function setSprache(s) {
  const sprache = T.titel[s] ? s : 'ku';
  document.documentElement.lang = sprache;
  $$('[data-i18n]').forEach(el => { const t = T[el.dataset.i18n]; if (t && t[sprache]) el.textContent = t[sprache]; });
  $$('[data-i18n-alt]').forEach(el => { const t = T[el.dataset.i18nAlt]; if (t && t[sprache]) el.alt = t[sprache]; });
  document.title = T[document.documentElement.dataset.titel || 'titel'][sprache];
  $$('[data-sprache]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sprache === sprache)));
  try { localStorage.setItem('tekili-ziman', sprache); } catch {  }
}
$$('[data-sprache]').forEach(b => b.addEventListener('click', () => setSprache(b.dataset.sprache)));
let start = 'ku';
try { start = localStorage.getItem('tekili-ziman') || 'ku'; } catch {  }
setSprache(start);
