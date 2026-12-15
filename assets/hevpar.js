(function () {
  'use strict';
  var html = document.documentElement;
  if (window.top !== window.self) {
    html.style.display = 'none';
    try { window.top.location = window.self.location.href; } catch (e) {  }
    return;
  }
  var LANGS = ['ku', 'ckb', 'de', 'en', 'fr', 'nl', 'ca', 'it', 'sv', 'el'];
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var strings = {};
  var lang = LANGS.indexOf(html.lang) > -1 ? html.lang : 'ku';
  var MAIL = 'hevpar@protonmail.com';
  var extra = /^[a-z]+$/.test(html.getAttribute('data-ziman') || '') ? html.getAttribute('data-ziman') : null;
  var english = {};
  window.hevparStrings = function (code, table) {
    var into = strings[code] || (strings[code] = {});
    var mark = table._en;
    var en = english[code] || (english[code] = {});
    Object.keys(table).forEach(function (k) {
      if (k === '_en') return;
      into[k] = table[k];
      if (mark === '*' || (Array.isArray(mark) && mark.indexOf(k) > -1)) en[k] = true;
    });
  };
  function t(key) {
    var table = strings[lang] || {};
    if (table[key] != null) return table[key];
    var ku = strings.ku || {};
    return ku[key] != null ? ku[key] : null;
  }
  var loaded = {};
  function loadFile(src, done) {
    if (loaded[src]) { done(); return; }
    var s = document.createElement('script');
    s.src = src;
    s.onload = function () { loaded[src] = true; done(); };
    s.onerror = done;
    document.head.appendChild(s);
  }
  function load(code, done) {
    loadFile('assets/ziman/' + code + '.js', function () {
      if (!extra) { done(); return; }
      loadFile('assets/ziman/' + extra + '/' + code + '.js', done);
    });
  }
  function markEnglish(el, key) {
    var isEn = english[lang] && english[lang][key] && strings[lang] && strings[lang][key] != null;
    if (isEn && (!el.hasAttribute('lang') || el.hasAttribute('data-en'))) {
      el.setAttribute('lang', 'en');
      el.setAttribute('dir', 'ltr');
      el.setAttribute('data-en', '');
    } else if (!isEn && el.hasAttribute('data-en')) {
      el.removeAttribute('lang');
      el.removeAttribute('dir');
      el.removeAttribute('data-en');
    }
  }
  function apply() {
    html.lang = lang;
    html.dir = lang === 'ckb' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-chk-save]').forEach(function (el) {
      el.textContent = (t('chk_save') || '{f}').replace('{f}', el.getAttribute('data-chk-save'));
    });
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      var v = t(key);
      if (v == null) return;
      if (/_html$/.test(key)) el.innerHTML = v;
      else el.textContent = v;
      markEnglish(el, key);
    });
    document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
        var p = pair.split(':');
        if (p.length !== 2) return;
        var v = t(p[1].trim());
        if (v != null) el.setAttribute(p[0].trim(), v);
      });
    });
    document.querySelectorAll('.tip__key').forEach(function (k) {
      var word = t('bin_key');
      if (word) k.setAttribute('aria-label', word + ' ' + k.getAttribute('data-tip'));
    });
    var code = document.querySelector('.lang__code');
    if (code) code.textContent = lang === 'ckb' ? 'SO' : lang.toUpperCase();
    var btn = document.querySelector('.lang__btn');
    var current = document.querySelector('.lang__list [data-lang="' + lang + '"]');
    if (btn && current) btn.setAttribute('aria-label', (t('lang_label') || 'Ziman') + ': ' + current.textContent);
    document.querySelectorAll('.lang__list [data-lang]').forEach(function (b) {
      if (b.getAttribute('data-lang') === lang) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    markPlaceholders();
    updatePreview();
    html.classList.remove('lang-loading');
  }
  function setLang(code, save) {
    if (LANGS.indexOf(code) < 0) code = 'ku';
    if (save) { try { localStorage.setItem('hevpar-ziman', code); } catch (e) {} }
    load(code, function () {
      lang = strings[code] ? code : 'ku';
      apply();
    });
  }
  var sheets = [];
  function setupSheet(box, btnSel, itemSel) {
    if (!box) return null;
    var btn = box.querySelector(btnSel);
    var sheet = box.querySelector('.sheet');
    if (!btn || !sheet) return null;
    var items = Array.prototype.slice.call(box.querySelectorAll(itemSel));
    var api = {};
    api.open = function () {
      sheets.forEach(function (s) { if (s !== api) s.close(false); });
      sheet.hidden = false;
      sheet.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
      var cur = sheet.querySelector('[aria-current]') || items[0];
      if (cur) cur.focus();
    };
    api.close = function (focusBtn) {
      if (sheet.hidden) return;
      sheet.hidden = true;
      sheet.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      if (focusBtn) btn.focus();
    };
    btn.addEventListener('click', function () {
      if (sheet.hidden) api.open(); else api.close(true);
    });
    items.forEach(function (b, i) {
      b.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (i + 1) % items.length;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (i - 1 + items.length) % items.length;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = items.length - 1;
        if (n !== null) { e.preventDefault(); items[n].focus(); }
      });
    });
    var closer = sheet.querySelector('.sheet__close');
    if (closer) closer.addEventListener('click', function () { api.close(true); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !sheet.hidden) { e.preventDefault(); api.close(true); }
    });
    box.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !box.contains(e.relatedTarget)) api.close(false);
    });
    document.addEventListener('click', function (e) {
      if (!sheet.contains(e.target) && !btn.contains(e.target)) api.close(false);
    });
    sheets.push(api);
    return api;
  }
  var langApi = setupSheet(document.querySelector('.lang'), '.lang__btn', '.lang__list button');
  setupSheet(document.querySelector('.menu'), '.menu__btn', '.menu__list a');
  document.querySelectorAll('.lang__list [data-lang]').forEach(function (b) {
    b.addEventListener('click', function () {
      setLang(b.getAttribute('data-lang'), true);
      if (langApi) langApi.close(true);
    });
  });
  var intro = document.getElementById('destpek');
  if (intro && html.classList.contains('destpek-on')) {
    try { sessionStorage.setItem('hevpar-destpek', '1'); } catch (e) {}
    var film = intro.querySelector('.destpek__film');
    var start = intro.querySelector('.destpek__start');
    var tekeve = intro.querySelector('.destpek__tekeve');
    var derbas = intro.querySelector('.destpek__derbas');
    var farbe = document.querySelector('meta[name="theme-color"]');
    var farbeVorher = farbe ? farbe.getAttribute('content') : null;
    var TYP_WEBM = 'video/webm; codecs="vp9, opus"';
    var TYP_MP4 = 'video/mp4; codecs="avc1.64002A, mp4a.40.2"';
    var mitFilm = !still && film && start && tekeve && typeof film.canPlayType === 'function' &&
      !!(film.canPlayType(TYP_WEBM) || film.canPlayType(TYP_MP4));
    var stumm = [];
    var gone = false;
    var wacht = 0;
    var frist = 0;
    var posterDa = false;
    var fokusAufSeite = function () {
      var main = document.getElementById('naverok');
      var a = document.activeElement;
      if (!main || (a && a !== document.body && a !== intro && !intro.contains(a))) return;
      main.setAttribute('tabindex', '-1');
      main.addEventListener('blur', function () { main.removeAttribute('tabindex'); }, { once: true });
      try { main.focus({ preventScroll: true }); } catch (e) { main.focus(); }
    };
    var taste = function (e) {
      if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); schliessen(false); }
    };
    var sichtbar = function () {
      if (document.visibilityState === 'visible') { document.removeEventListener('visibilitychange', sichtbar); los(); }
    };
    var schliessen = function (sofort) {
      if (gone) return;
      gone = true;
      window.clearTimeout(wacht);
      window.clearTimeout(frist);
      document.removeEventListener('keydown', taste);
      document.removeEventListener('visibilitychange', sichtbar);
      if (film && !film.paused) film.pause();
      intro.classList.add('is-gone');
      html.classList.remove('destpek-offen', 'destpek-was');
      stumm.forEach(function (el) { el.removeAttribute('inert'); });
      if (farbe && farbeVorher) farbe.setAttribute('content', farbeVorher);
      var fertig = function () {
        fokusAufSeite();
        html.classList.remove('destpek-on');
        intro.hidden = true;
        if (film) {
          while (film.firstChild) film.removeChild(film.firstChild);
          film.removeAttribute('poster');
          film.load();
        }
      };
      if (sofort) fertig();
      else window.setTimeout(fertig, still ? 320 : 620);
    };
    var wachen = function () {
      window.clearTimeout(wacht);
      wacht = window.setTimeout(function () { schliessen(false); }, 4000);
    };
    var abspielen = function (nachTipp) {
      var p;
      film.muted = false;
      wachen();
      try { p = film.play(); } catch (e) { schliessen(true); return; }
      if (p && typeof p.then === 'function') {
        p.then(null, function (err) {
          if (gone) return;
          if (!nachTipp && err && err.name === 'NotAllowedError') {
            window.clearTimeout(wacht);
            start.hidden = false;
          } else schliessen(true);
        });
      }
    };
    var los = function () {
      frist = window.setTimeout(function () {
        if (film.error || film.networkState === 3 || film.readyState < 1 || (film.readyState < 2 && !posterDa)) schliessen(true);
      }, 2500);
      abspielen(false);
    };
    if (!still && !mitFilm) {
      html.classList.remove('destpek-on', 'destpek-was');
    } else {
      try {
      intro.hidden = false;
      html.classList.add('destpek-offen');
      Array.prototype.forEach.call(document.body.children, function (el) {
        if (el !== intro && el.tagName !== 'SCRIPT' && !el.hasAttribute('inert')) { el.setAttribute('inert', ''); stumm.push(el); }
      });
      if (farbe) farbe.setAttribute('content', '#020905');
      try { intro.focus({ preventScroll: true }); } catch (e) { intro.focus(); }
      document.addEventListener('keydown', taste);
      if (derbas) derbas.addEventListener('click', function () { schliessen(false); });
      window.addEventListener('pageshow', function (e) { if (e.persisted) schliessen(true); });
      if (!mitFilm) {
        window.setTimeout(function () { schliessen(false); }, 800);
      } else {
        var mark = intro.querySelector('.destpek__mark');
        if (mark) mark.hidden = true;
        var name = 'assets/media/intro-' + (window.innerWidth / window.innerHeight < 1 ? '9x16' : '16x9');
        var poster = new Image();
        poster.onload = function () { posterDa = true; };
        poster.src = name + '.webp';
        film.setAttribute('poster', name + '.webp');
        [['webm', TYP_WEBM], ['mp4', TYP_MP4]].forEach(function (q, i, alle) {
          var s = document.createElement('source');
          s.type = q[1];
          s.src = name + '.' + q[0];
          if (i === alle.length - 1) s.addEventListener('error', function () { schliessen(true); });
          film.appendChild(s);
        });
        film.addEventListener('error', function () { schliessen(true); });
        film.addEventListener('timeupdate', function () { if (!film.paused && !gone) wachen(); });
        film.addEventListener('ended', function () {
          window.clearTimeout(wacht);
          window.setTimeout(function () { schliessen(false); }, 300);
        });
        tekeve.addEventListener('click', function () {
          if (derbas) { try { derbas.focus({ preventScroll: true }); } catch (e) { derbas.focus(); } }
          start.hidden = true;
          abspielen(true);
        });
        film.hidden = false;
        film.preload = 'auto';
        film.load();
        if (document.visibilityState === 'hidden') document.addEventListener('visibilitychange', sichtbar);
        else los();
      }
      } catch (e) { schliessen(true); }
    }
  }
  var status = document.getElementById('copy-status');
  function say(msg, where) {
    var box = (where && document.getElementById(where)) || status;
    if (!box) return;
    box.textContent = '';
    window.setTimeout(function () { box.textContent = msg; }, 30);
  }
  function copyText(text, done, failed) {
    if (navigator.clipboard && window.isSecureContext) {
      var settled = false;
      var timer = window.setTimeout(function () {
        if (settled) return;
        settled = true;
        fallbackCopy(text, done, failed);
      }, 1200);
      navigator.clipboard.writeText(text).then(function () {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        done();
      }, function () {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        fallbackCopy(text, done, failed);
      });
    } else fallbackCopy(text, done, failed);
  }
  function selectText(el) {
    try {
      var range = document.createRange();
      range.selectNodeContents(el);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (e) {}
  }
  function fallbackCopy(text, done, failed) {
    var before = document.activeElement;
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.className = 'sr-only';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
    if (before && before.focus) before.focus();
    if (ok) done();
    else if (failed) failed();
  }
  function isPlaceholder(s) { return /\{\{[A-Z_]+\}\}/.test(s); }
  function markPlaceholders() {
    document.querySelectorAll('[data-copy]').forEach(function (b) {
      var src = document.getElementById(b.getAttribute('data-copy'));
      if (src && isPlaceholder(src.textContent)) b.setAttribute('aria-disabled', 'true');
    });
    document.querySelectorAll('a[href]').forEach(function (a) {
      if (isPlaceholder(a.getAttribute('href'))) a.setAttribute('aria-disabled', 'true');
    });
  }
  function flashButton(b, msg) {
    var before = b.textContent;
    b.textContent = msg;
    b.classList.add('is-done');
    window.clearTimeout(b.hevparTimer);
    b.hevparTimer = window.setTimeout(function () {
      b.classList.remove('is-done');
      var key = b.getAttribute('data-i18n');
      b.textContent = (key && t(key)) || before;
    }, 1600);
  }
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.getAttribute('aria-disabled') === 'true') return;
      var src = document.getElementById(b.getAttribute('data-copy'));
      if (!src) return;
      var where = b.getAttribute('data-status');
      copyText(b.getAttribute('data-copy-text') || src.textContent.trim(), function () {
        var msg = t('dl_copied') || 'OK';
        flashButton(b, msg);
        say(msg, where);
      }, function () {
        selectText(src);
        say(t('copy_select') || '', where);
      });
    });
  });
  if (/\.onion$/.test(location.hostname)) {
    document.querySelectorAll('.tor__hint').forEach(function (el) { el.hidden = true; });
    document.querySelectorAll('.tor__here').forEach(function (el) { el.hidden = false; });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[aria-disabled="true"]');
    if (a) e.preventDefault();
  });
  var tipInput = document.getElementById('tip-input');
  if (tipInput) {
    var caret = { a: tipInput.value.length, b: tipInput.value.length };
    var remember = function () {
      caret.a = tipInput.selectionStart == null ? tipInput.value.length : tipInput.selectionStart;
      caret.b = tipInput.selectionEnd == null ? caret.a : tipInput.selectionEnd;
    };
    ['keyup', 'click', 'select', 'input', 'focus'].forEach(function (ev) { tipInput.addEventListener(ev, remember); });
    document.querySelectorAll('.tip__key').forEach(function (k) {
      k.addEventListener('mousedown', function (e) { if (document.activeElement === tipInput) e.preventDefault(); });
      k.addEventListener('click', function () {
        var ch = k.getAttribute('data-tip');
        var v = tipInput.value;
        if (v.length - (caret.b - caret.a) < tipInput.maxLength) {
          tipInput.value = v.slice(0, caret.a) + ch + v.slice(caret.b);
          caret.a = caret.b = caret.a + ch.length;
          if (document.activeElement === tipInput) tipInput.setSelectionRange(caret.a, caret.b);
        }
        copyText(ch, function () {
          var msg = t('tip_copied') || 'OK';
          k.setAttribute('data-done', msg);
          k.classList.add('is-done');
          window.clearTimeout(k.hevparTimer);
          k.hevparTimer = window.setTimeout(function () { k.classList.remove('is-done'); }, 1200);
          say(ch + ': ' + msg);
        });
      });
    });
    var all = document.querySelector('.tip__all');
    if (all) all.addEventListener('click', function () {
      var word = tipInput.value.trim();
      if (!word) { say(t('tip_empty') || ''); tipInput.focus(); return; }
      copyText(word, function () {
        var msg = t('dl_copied') || 'OK';
        flashButton(all, msg);
        say(word + ': ' + msg);
      });
    });
    var clear = document.querySelector('.tip__clear');
    if (clear) clear.addEventListener('click', function () {
      tipInput.value = '';
      caret.a = caret.b = 0;
      tipInput.focus();
      say(t('tip_cleared') || '');
    });
  }
  function typeOut(pre) {
    var code = pre.querySelector('code');
    if (!code) return;
    var copy = code.cloneNode(true);
    copy.classList.add('typed');
    copy.setAttribute('aria-hidden', 'true');
    copy.querySelectorAll('[data-i18n]').forEach(function (el) { el.removeAttribute('data-i18n'); });
    var walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
    var nodes = [];
    var total = 0;
    var node;
    while ((node = walker.nextNode())) {
      var host = node.parentNode.closest ? node.parentNode.closest('[data-pause]') : null;
      nodes.push({ node: node, text: node.nodeValue, pause: host });
      total += node.nodeValue.length;
      node.nodeValue = '';
    }
    var caretEl = document.createElement('span');
    caretEl.className = 'caret';
    pre.classList.add('typing-live');
    pre.appendChild(copy);
    var speed = Math.max(1, Math.round(total / 110));
    var i = 0;
    var pos = 0;
    var waitUntil = 0;
    function step(now) {
      if (now < waitUntil) { window.requestAnimationFrame(step); return; }
      var budget = speed;
      while (budget > 0 && i < nodes.length) {
        var item = nodes[i];
        if (pos === 0 && item.pause && !item.pause.hevparDone) {
          item.pause.hevparDone = true;
          waitUntil = now + (parseInt(item.pause.getAttribute('data-pause'), 10) || 300);
          break;
        }
        var rest = item.text.slice(pos);
        var lead = rest.match(/^[ \t]+/);
        var take = lead ? lead[0].length : Math.min(budget, rest.length);
        pos += take;
        if (!lead) budget -= take;
        item.node.nodeValue = item.text.slice(0, pos);
        if (item.node.parentNode) item.node.parentNode.insertBefore(caretEl, item.node.nextSibling);
        if (pos >= item.text.length) { i += 1; pos = 0; }
      }
      if (i < nodes.length) window.requestAnimationFrame(step);
      else window.setTimeout(function () {
        pre.classList.remove('typing-live');
        copy.remove();
      }, 1400);
    }
    window.requestAnimationFrame(step);
  }
  var typeBlocks = document.querySelectorAll('[data-type] pre');
  if (typeBlocks.length && 'IntersectionObserver' in window && !still) {
    var to = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        to.unobserve(e.target);
        typeOut(e.target);
      });
    }, { threshold: 0.45 });
    typeBlocks.forEach(function (p) { to.observe(p); });
  }
  var betel = document.querySelector('.betel[data-scene]');
  var panel = betel && betel.querySelector('.betel__panel');
  if (betel && panel && !still && 'IntersectionObserver' in window && window.requestAnimationFrame) {
    var DUR = [1700, 3000, 1300];
    var STARTS = [0, DUR[0], DUR[0] + DUR[1]];
    var TOTAL = DUR[0] + DUR[1] + DUR[2];
    var steps = betel.querySelectorAll('.betel__step');
    var fills = betel.querySelectorAll('.betel__fill');
    var clock = betel.querySelector('.betel__time');
    var again = betel.querySelector('.betel__again');
    var elapsed = 0;
    var last = 0;
    var playing = false;
    var done = false;
    var inView = false;
    var raf = 0;
    var render = function (ms) {
      var at = ms < STARTS[1] ? 1 : ms < STARTS[2] ? 2 : 3;
      if (betel.getAttribute('data-at') !== String(at)) betel.setAttribute('data-at', String(at));
      steps.forEach(function (s, i) {
        var p = Math.min(1, Math.max(0, (ms - STARTS[i]) / DUR[i]));
        s.classList.toggle('is-on', i + 1 === at && ms < TOTAL);
        s.classList.toggle('is-past', p >= 1);
        if (fills[i]) fills[i].style.transform = 'scaleX(' + p.toFixed(3) + ')';
      });
      if (clock) {
        var sec = at === 1 ? 0 : at === 3 ? 3 : Math.min(3, Math.floor((ms - STARTS[1]) / 1000));
        clock.textContent = '0:0' + sec;
      }
    };
    var finish = function () {
      playing = false;
      done = true;
      elapsed = TOTAL;
      render(TOTAL);
      betel.classList.remove('is-playing');
      betel.classList.add('is-done', 'was-done');
    };
    var tick = function (now) {
      if (!playing) return;
      elapsed += Math.min(100, now - last);
      last = now;
      if (elapsed >= TOTAL) { finish(); return; }
      render(elapsed);
      raf = window.requestAnimationFrame(tick);
    };
    var play = function () {
      if (done || playing) return;
      playing = true;
      betel.classList.add('is-playing');
      last = window.performance.now();
      raf = window.requestAnimationFrame(tick);
    };
    var pause = function () {
      if (!playing) return;
      playing = false;
      window.cancelAnimationFrame(raf);
      betel.classList.remove('is-playing');
    };
    betel.classList.add('is-live');
    render(0);
    var marks = [];
    for (var m = 0; m <= 20; m += 1) marks.push(m / 20);
    new IntersectionObserver(function (entries) {
      var e = entries[entries.length - 1];
      var need = Math.min(e.boundingClientRect.height, window.innerHeight) * 0.6;
      inView = e.isIntersecting && e.intersectionRect.height >= need - 1;
      if (inView) play(); else pause();
    }, { threshold: marks }).observe(panel);
    if (again) again.addEventListener('click', function () {
      done = false;
      elapsed = 0;
      betel.classList.remove('is-done');
      render(0);
      play();
    });
  }
  var LIVE_MAX = 300000000;
  var HEX = '0123456789abcdef';
  var canCheck = !!(window.fetch && window.crypto && window.crypto.subtle && window.isSecureContext &&
    window.Uint8Array && window.Blob && window.URL && URL.createObjectURL && window.ReadableStream && window.Promise);
  var blobUrls = [];
  function hexOf(buf) {
    var a = new Uint8Array(buf), out = '';
    for (var i = 0; i < a.length; i++) out += HEX[a[i] >> 4] + HEX[a[i] & 15];
    return out;
  }
  function node(tag, cls, key) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (key) { n.setAttribute('data-i18n', key); n.textContent = t(key) || ''; }
    return n;
  }
  function wait(ms) { return new Promise(function (ok) { window.setTimeout(ok, ms); }); }
  function mbText(n) { return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + ' MB'; }
  function scramble(cells) {
    if (still) return function () {};
    var timer = window.setInterval(function () {
      cells.forEach(function (c) { c.textContent = HEX[(Math.random() * 16) | 0]; });
    }, 60);
    cells.forEach(function (c) { c.className = 'chk__c is-spin'; });
    return function () { window.clearInterval(timer); };
  }
  function lockIn(cells, have, want) {
    var groups = 8, per = cells.length / groups;
    function setGroup(g) {
      for (var i = g * per; i < (g + 1) * per; i++) {
        var ch = have.charAt(i);
        cells[i].textContent = ch || '·';
        cells[i].className = 'chk__c ' + (ch && ch === want.charAt(i) ? 'is-ok' : 'is-bad');
      }
    }
    if (still) { for (var g = 0; g < groups; g++) setGroup(g); return Promise.resolve(); }
    return new Promise(function (ok) {
      var g = 0;
      (function next() {
        setGroup(g++);
        if (g < groups) window.setTimeout(next, 95); else window.setTimeout(ok, 220);
      })();
    });
  }
  function badge(good) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 48 48');
    svg.setAttribute('width', '48');
    svg.setAttribute('height', '48');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', 'chk__badge');
    var ring = document.createElementNS(ns, 'circle');
    ring.setAttribute('cx', '24'); ring.setAttribute('cy', '24'); ring.setAttribute('r', '22');
    ring.setAttribute('class', 'chk__ring');
    var mark = document.createElementNS(ns, 'path');
    mark.setAttribute('d', good ? 'M14 25 L21 32 L35 17' : 'M16 16 L32 32 M32 16 L16 32');
    mark.setAttribute('class', 'chk__mark');
    svg.appendChild(ring);
    svg.appendChild(mark);
    return svg;
  }
  function checkDownload(link, panel, want, total, href) {
    if (panel.getAttribute('data-state') === 'run') return;
    var name = decodeURIComponent(href.split('/').pop().split(/[?#]/)[0]);
    panel.textContent = '';
    panel.className = 'chk';
    panel.setAttribute('data-state', 'run');
    panel.hidden = false;
    var head = node('div', 'chk__head');
    head.appendChild(node('p', 'chk__title', 'chk_title'));
    var file = node('p', 'chk__file');
    file.dir = 'ltr';
    file.textContent = name;
    head.appendChild(file);
    panel.appendChild(head);
    var steps = node('ol', 'chk__steps');
    function step(key) {
      var li = node('li', 'chk__step');
      var dot = node('span', 'chk__dot');
      dot.setAttribute('aria-hidden', 'true');
      li.appendChild(dot);
      li.appendChild(node('span', 'chk__label', key));
      steps.appendChild(li);
      return li;
    }
    var stLoad = step('chk_load'), stHash = step('chk_hash'), stCmp = step('chk_cmp');
    var num = node('span', 'chk__num');
    num.dir = 'ltr';
    stLoad.appendChild(num);
    panel.appendChild(steps);
    var bar = node('div', 'chk__bar');
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', '100');
    bar.setAttribute('aria-valuenow', '0');
    bar.setAttribute('data-i18n-attr', 'aria-label:chk_bar');
    bar.setAttribute('aria-label', t('chk_bar') || '');
    var fill = node('span', 'chk__fill');
    bar.appendChild(fill);
    panel.appendChild(bar);
    var grid = node('div', 'chk__hash');
    grid.dir = 'ltr';
    grid.setAttribute('aria-hidden', 'true');
    var cells = [];
    for (var i = 0; i < 64; i++) {
      var c = node('span', 'chk__c');
      c.textContent = '·';
      grid.appendChild(c);
      cells.push(c);
    }
    panel.appendChild(grid);
    var result = node('div', 'chk__result');
    panel.appendChild(result);
    var live = node('p', 'sr-only');
    live.setAttribute('aria-live', 'polite');
    panel.appendChild(live);
    var acts = node('div', 'chk__acts');
    var cancel = node('button', 'pill pill--soft pill--small', 'chk_cancel');
    cancel.type = 'button';
    acts.appendChild(cancel);
    panel.appendChild(acts);
    function announce(text) {
      live.textContent = '';
      window.setTimeout(function () { live.textContent = text; }, 30);
    }
    function setStep(li, state) {
      li.classList.remove('is-now', 'is-done', 'is-bad');
      if (state) li.classList.add(state);
    }
    var ctrl = window.AbortController ? new AbortController() : null;
    var stopped = false;
    var buf = null, got = 0, over = false, frame = 0;
    cancel.addEventListener('click', function () {
      stopped = true;
      if (ctrl) ctrl.abort();
    });
    function paint() {
      frame = 0;
      var pct = Math.min(100, Math.floor(got * 100 / total));
      fill.style.setProperty('width', pct + '%');
      bar.setAttribute('aria-valuenow', String(pct));
      num.textContent = pct + ' % · ' + mbText(got) + ' / ' + mbText(total);
    }
    function finish(cls) {
      panel.removeAttribute('data-state');
      panel.classList.add(cls);
      buf = null;
    }
    function success() {
      setStep(stCmp, 'is-done');
      var blob = new Blob([buf], { type: /\.apk$/i.test(name) ? 'application/vnd.android.package-archive' : 'application/octet-stream' });
      finish('is-ok');
      var url = URL.createObjectURL(blob);
      blobUrls.push(url);
      var top = node('div', 'chk__verdict');
      top.appendChild(badge(true));
      top.appendChild(node('p', 'chk__say', 'chk_ok'));
      result.appendChild(top);
      result.appendChild(node('p', 'chk__text', 'chk_ok_text'));
      result.appendChild(node('p', 'chk__note', 'chk_note'));
      var save = node('a', 'pill pill--sun');
      save.href = url;
      save.download = name;
      save.textContent = (t('chk_save') || '{f}').replace('{f}', name);
      save.setAttribute('data-chk-save', name);
      acts.textContent = '';
      acts.hidden = false;
      acts.appendChild(save);
      announce((t('chk_ok') || '') + ' ' + (t('chk_ok_text') || ''));
      save.click();
    }
    function bad() {
      setStep(stCmp, 'is-bad');
      finish('is-bad');
      var warn = node('div', 'chk__alert');
      warn.setAttribute('role', 'alert');
      var top = node('div', 'chk__verdict');
      top.appendChild(badge(false));
      top.appendChild(node('p', 'chk__say', 'chk_bad'));
      warn.appendChild(top);
      warn.appendChild(node('p', 'chk__text', 'chk_bad_text'));
      result.appendChild(warn);
      acts.hidden = true;
    }
    function failed() {
      [stLoad, stHash, stCmp].forEach(function (li) { if (li.classList.contains('is-now')) setStep(li, 'is-bad'); });
      finish('is-fail');
      if (stopped) {
        result.appendChild(node('p', 'chk__text', 'chk_cancelled'));
        acts.hidden = true;
        announce(t('chk_cancelled') || '');
        return;
      }
      result.appendChild(node('p', 'chk__text', 'chk_fail'));
      var direct = node('a', 'pill pill--sun', 'chk_direct');
      direct.href = link.getAttribute('href');
      direct.setAttribute('download', '');
      acts.textContent = '';
      acts.hidden = false;
      acts.appendChild(direct);
      announce(t('chk_fail') || '');
    }
    setStep(stLoad, 'is-now');
    paint();
    announce(t('chk_load') || '');
    panel.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
    try { buf = new Uint8Array(total); } catch (e) { failed(); return; }
    fetch(href, { cache: 'no-store', credentials: 'same-origin', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        if (!r.ok || !r.body) throw new Error('http');
        var reader = r.body.getReader();
        function pump() {
          return reader.read().then(function (x) {
            if (x.done) return;
            var v = x.value;
            if (got + v.length > total) { over = true; reader.cancel(); return; }
            buf.set(v, got);
            got += v.length;
            if (!frame) frame = window.requestAnimationFrame(paint);
            return pump();
          });
        }
        return pump();
      })
      .then(function () {
        paint();
        acts.hidden = true;
        setStep(stLoad, 'is-done');
        setStep(stHash, 'is-now');
        announce(t('chk_hash') || '');
        grid.classList.add('is-scan');
        var stop = scramble(cells);
        var hashing = over ? Promise.resolve(null) : crypto.subtle.digest('SHA-256', got === total ? buf : buf.subarray(0, got));
        return Promise.all([hashing, wait(still ? 0 : 1100)]).then(function (res) {
          stop();
          grid.classList.remove('is-scan');
          return res[0] ? hexOf(res[0]) : '';
        }, function (err) { stop(); grid.classList.remove('is-scan'); throw err; });
      })
      .then(function (have) {
        setStep(stHash, 'is-done');
        setStep(stCmp, 'is-now');
        announce(t('chk_cmp') || '');
        return lockIn(cells, have, want).then(function () { return have; });
      })
      .then(function (have) {
        if (have === want && got === total && !over) success();
        else bad();
      })
      .catch(function () { failed(); });
  }
  if (canCheck) {
    document.querySelectorAll('a[data-check]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        var code = document.getElementById(a.getAttribute('data-check'));
        var panel = document.getElementById(a.getAttribute('data-panel'));
        var want = code ? code.textContent.trim().toLowerCase() : '';
        var total = parseInt(a.getAttribute('data-bytes'), 10);
        var url;
        try { url = new URL(a.getAttribute('href'), location.href); } catch (err) { return; }
        if (!panel || !/^[0-9a-f]{64}$/.test(want) || !(total > 0) || total > LIVE_MAX || url.origin !== location.origin) return;
        e.preventDefault();
        checkDownload(a, panel, want, total, url.href);
      });
    });
    window.addEventListener('pagehide', function () {
      blobUrls.forEach(function (u) { URL.revokeObjectURL(u); });
      blobUrls = [];
    });
  }
  function mailto(subject, body) {
    return 'mailto:' + MAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }
  var notify = document.getElementById('agahdar');
  if (notify) {
    notify.addEventListener('submit', function (e) {
      e.preventDefault();
      var field = notify.querySelector('[name="email"]');
      if (!field.checkValidity()) { field.reportValidity(); return; }
      var body = (t('notify_body') || '') + '\n' + field.value.trim() + '\n';
      window.location.href = mailto('Agahdarî / Newsletter', body);
    });
  }
  var join = document.getElementById('bixebite');
  var preview = join && join.querySelector('.mail');
  function joinBody() {
    var picked = [];
    join.querySelectorAll('[name="skill"]:checked').forEach(function (c) {
      picked.push(c.nextElementSibling.textContent.trim());
    });
    var project = join.querySelector('[name="proje"]').value.trim();
    var lines = [(t('with_mail_skills') || '') + ':'];
    lines.push(picked.length ? picked.map(function (p) { return '  ' + p; }).join('\n') : '  ' + (t('with_mail_none') || '…'));
    lines.push('');
    lines.push((t('with_mail_project') || '') + ': ' + (project || (t('with_mail_none') || '…')));
    return lines.join('\n');
  }
  function updatePreview() {
    if (!preview) return;
    preview.querySelector('.mail__subject').textContent = t('with_mail_subject') || '';
    preview.querySelector('.mail__body').textContent = joinBody();
  }
  if (join) {
    preview.hidden = false;
    join.addEventListener('change', updatePreview);
    join.addEventListener('input', updatePreview);
    join.addEventListener('submit', function (e) {
      e.preventDefault();
      window.location.href = mailto(t('with_mail_subject') || 'Hevpar', joinBody() + '\n');
    });
  }
  setLang(lang, false);
})();
