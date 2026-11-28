/*
 * Fade of the site for the pages of this collection (personal_web_style patterns/fade-in.md).
 *
 * Loaded after the page's own script, which translates the page as soon as it runs:
 * - it shows the content hidden while it was being translated (html.i18n-pending, set in <head>);
 * - it fades the change of language as a change of page does. The page's own EN/ES buttons are left as they are:
 *   a click on one is held back and played again inside the transition, so the browser captures the texts already
 *   changed. Without support of the browser, or with reduced motion, the click goes through at once.
 */
(function () {
  'use strict';

  // The page's script has translated the page by now
  document.documentElement.classList.remove('i18n-pending');

  // True while a held-back click is played again inside the transition
  var replaying = false;

  document.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('[data-lang]');
    if (!button || replaying || !document.startViewTransition) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // The language already shown: nothing changes, so nothing fades
    if (button.getAttribute('aria-pressed') === 'true') return;

    // Captured on the document, before the button's own listeners run
    event.stopImmediatePropagation();
    event.preventDefault();
    document.startViewTransition(function () {
      replaying = true;
      try {
        // A new event, not button.click(): click() does nothing while the original click is still being dispatched
        button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      } finally {
        replaying = false;
      }
    });
  }, true);
}());
