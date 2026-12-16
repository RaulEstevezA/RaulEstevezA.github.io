/*
 * Contact page (contact/): button that copies the email address, for visitors
 * without a mail program. It stays hidden where the browser cannot copy.
 */
(function () {
  'use strict';

  var button = document.getElementById('copy-email');
  if (!button || !navigator.clipboard) return;

  var copyLabel = button.querySelector('[data-i18n="contact.copy"]');
  var copiedLabel = button.querySelector('[data-i18n="contact.copied"]');
  var timer;

  /**
   * Switch the button text between "Copy" and "Copied".
   * @param {boolean} copied Whether the address has just been copied.
   */
  function showCopied(copied) {
    copyLabel.hidden = copied;
    copiedLabel.hidden = !copied;
  }

  button.hidden = false;
  button.addEventListener('click', function () {
    navigator.clipboard.writeText(button.dataset.email).then(function () {
      showCopied(true);
      clearTimeout(timer);
      timer = setTimeout(showCopied, 2000, false);
    }, function () { /* Permission denied: the address is still visible and selectable. */ });
  });
})();
