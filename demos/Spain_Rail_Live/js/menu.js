/**
 * Menu page: lets the visitor choose which operators the map shows and requests,
 * and presents the technical write-up of the project in a dialog.
 */
import { SOURCES } from './config.js';
import { loadEnabledSources, renderSourceOptions } from './sources.js';

const hint = document.getElementById('source-hint');
const total = Object.keys(SOURCES).length;
const languageGroup = document.querySelector('.home-language');
const languageButtons = [...languageGroup.querySelectorAll('button')];
const translations = [...document.querySelectorAll('[data-en]')].map((element) =>
  ({ element, es: element.textContent, en: element.dataset.en }));
const labelTranslations = [...document.querySelectorAll('[data-en-label]')].map((element) =>
  ({ element, es: element.getAttribute('aria-label'), en: element.dataset.enLabel }));
const englishSources = {
  renfe: 'Renfe · High-speed, long- and medium-distance',
  cercanias: 'Renfe · Cercanías and Rodalies',
  fgc: 'FGC',
};
let language = 'es';
let selection = loadEnabledSources();

// The map is still reachable with no operator selected, but the visitor is told why it is empty.
function updateHint(ids) {
  selection = ids;
  if (language === 'en') {
    hint.textContent = ids.length
      ? `${ids.length} of ${total} operators selected`
      : 'Select an operator to see trains on the map.';
    return;
  }
  hint.textContent = ids.length
    ? ids.length + ' de ' + total + (total === 1 ? ' operador seleccionado' : ' operadores seleccionados')
    : 'Ningún operador seleccionado: el mapa se abrirá sin trenes.';
}

renderSourceOptions(document.getElementById('source-options'), updateHint, { detailed: true });

function applyLanguage(next) {
  language = next;
  document.documentElement.lang = next;
  document.querySelector('meta[name="description"]').content = next === 'en'
    ? 'Live map of Renfe and FGC trains, with delays, routes and next stops.'
    : 'Mapa en vivo de los trenes de Renfe y FGC, con retrasos, recorridos y próximas paradas.';
  languageGroup.setAttribute('aria-label', next === 'en' ? 'Language' : 'Idioma');
  for (const button of languageButtons) {
    button.setAttribute('aria-pressed', String(button.lang === next));
  }
  for (const translation of translations) translation.element.textContent = translation[next];
  for (const translation of labelTranslations) translation.element.setAttribute('aria-label', translation[next]);
  for (const card of document.querySelectorAll('#source-options .source-card')) {
    const id = card.querySelector('input').value;
    card.querySelector('strong').textContent = next === 'en'
      ? englishSources[id] ?? SOURCES[id].label : SOURCES[id].label;
  }
  updateHint(selection);
}

let stored;
try {
  stored = localStorage.getItem('lang');
} catch {
  // Language selection is available for this visit even without storage.
}
applyLanguage(stored === 'en' || stored === 'es' ? stored
  : navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en');

for (const button of languageButtons) {
  button.addEventListener('click', () => {
    if (language === button.lang) return;
    try {
      localStorage.setItem('lang', button.lang);
    } catch {
      // The visible page still changes language.
    }
    const update = () => applyLanguage(button.lang);
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(update);
    } else {
      update();
    }
  });
}

// Session key that records that the project write-up has been shown. Every demo of the
// portfolio shares the github.io origin, so the key carries the project name.
const ABOUT_SEEN_KEY = 'spain-rail-live:about-seen';

/**
 * Tells whether the project write-up still has to open on its own in this tab, and marks it
 * as shown. Coming back from the map, reloading or returning from another page of the
 * portfolio does not open it again; the header button always does.
 * @returns {boolean} true the first time in the tab's session, and whenever storage is blocked.
 */
function firstVisitInSession() {
  try {
    if (sessionStorage.getItem(ABOUT_SEEN_KEY)) return false;
    sessionStorage.setItem(ABOUT_SEEN_KEY, '1');
  } catch {
    // Storage is blocked: showing it again is safer than never showing it.
  }
  return true;
}

// The project write-up opens on its own once per session and from the header button.
const about = document.getElementById('about');
document.getElementById('about-open').addEventListener('click', () => about.showModal());
// A click on the backdrop lands on the dialog itself, since its content fills an inner wrapper.
about.addEventListener('click', (event) => {
  if (event.target === about) about.close();
});

if (firstVisitInSession()) about.showModal();
