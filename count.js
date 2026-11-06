/* amaris ct · visit counts for the studio site, through GoatCounter
   (goatcounter.com): no cookies, nothing stored in the browser, no IP
   addresses kept. It stays off until CODE is set.

   To switch it on: put the GoatCounter site code (the part before
   .goatcounter.com) in CODE, and add the GoatCounter section to privacy.html
   (the wording is in README.md) in the same change. */
(function () {
  var CODE = '';
  if (!CODE) return;
  var endpoint = 'https://' + CODE + '.goatcounter.com/count';
  window.goatcounter = window.goatcounter || {};
  window.goatcounter.endpoint = endpoint;
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.setAttribute('data-goatcounter', endpoint);
  document.head.appendChild(s);
})();
