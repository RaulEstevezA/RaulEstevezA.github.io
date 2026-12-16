// Without JavaScript the links remain visible at every width.
(function () {
  const toggle = document.querySelector('.menu-toggle');
  const nav = toggle.closest('nav');
  toggle.hidden = false;

  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!expanded));
  });

  nav.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.focus();
    }
  });
})();
