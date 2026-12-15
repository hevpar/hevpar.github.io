(function () {
  'use strict';
  var filme = Array.prototype.slice.call(document.querySelectorAll('.film-reihe video[data-poster]'));
  function posterSetzen(v) {
    var webp = v.getAttribute('data-poster');
    if (!webp || v.getAttribute('poster')) return;
    var probe = new Image();
    probe.onload = function () { v.poster = webp; };
    probe.onerror = function () { v.poster = webp.replace(/\.webp$/, '.jpg'); };
    probe.src = webp;
  }
  if ('IntersectionObserver' in window) {
    var pio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { posterSetzen(e.target); pio.unobserve(e.target); } });
    }, { rootMargin: '1200px 0px' });
    filme.forEach(function (v) { pio.observe(v); });
  } else filme.forEach(posterSetzen);
})();
