(function () {
  var d = document.documentElement;
  var langs = ['ku', 'ckb', 'de', 'en', 'fr', 'nl', 'ca', 'it', 'sv', 'el'];
  var q = location.search;
  var z = null;
  d.classList.add('js');
  if (d.getAttribute('data-rupel') === 'destpek') {
    var ziele = {
      daxistin: 'daxistin.html', tekili: 'tekili.html', bawer: 'tekili.html#bawer', besop: 'besop.html',
      besdar: 'besdar.html', agahdar: 'besdar.html#agahdar', bixebite: 'besdar.html#bixebite',
      'projeya-te': 'besdar.html#projeya-te', pistgiri: 'besdar.html#pistgiri', fergeh: 'fergeh.html', nav: 'derbare.html'
    };
    var h = location.hash.slice(1);
    if (h && Object.prototype.hasOwnProperty.call(ziele, h)) {
      var ziel = ziele[h].split('#');
      location.replace(ziel[0] + q + (ziel[1] ? '#' + ziel[1] : ''));
      return;
    }
  }
  try {
    z = (q.match(/[?&]ziman=([a-z]{2,3})(?:&|$)/) || [])[1] || localStorage.getItem('hevpar-ziman');
  } catch (e) {}
  if (z && langs.indexOf(z) > 0) {
    d.lang = z;
    d.dir = z === 'ckb' ? 'rtl' : 'ltr';
    d.classList.add('lang-loading');
    window.setTimeout(function () { d.classList.remove('lang-loading'); }, 1500);
  }
  try {
    if (!d.hasAttribute('data-bes') && !/[?&]destpek=0(?:&|$)/.test(q) && !sessionStorage.getItem('hevpar-destpek')) {
      d.classList.add('destpek-on', 'destpek-was');
    }
  } catch (e) {}
})();
