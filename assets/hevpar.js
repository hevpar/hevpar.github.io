(function () {
  'use strict';
  var html = document.documentElement;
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
    intro.hidden = false;
    var gone = false;
    var end = function () {
      if (gone) return;
      gone = true;
      intro.classList.add('is-gone');
      window.setTimeout(function () {
        html.classList.remove('destpek-on');
        intro.hidden = true;
      }, still ? 320 : 380);
      document.removeEventListener('keydown', end);
    };
    window.setTimeout(end, still ? 700 : 1150);
    intro.addEventListener('click', end);
    document.addEventListener('keydown', end);
  }
  var status = document.getElementById('copy-status');
  function say(msg) {
    if (!status) return;
    status.textContent = '';
    window.setTimeout(function () { status.textContent = msg; }, 30);
  }
  function copyText(text, done) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else fallbackCopy(text, done);
  }
  function fallbackCopy(text, done) {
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
      copyText(src.textContent.trim(), function () {
        var msg = t('dl_copied') || 'OK';
        flashButton(b, msg);
        say(msg);
      });
    });
  });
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
