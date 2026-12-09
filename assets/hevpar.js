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
    document.querySelectorAll('.key').forEach(function (k) {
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
    fit();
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
  var langBox = document.querySelector('.lang');
  var langBtn = langBox && langBox.querySelector('.lang__btn');
  var sheet = langBox && langBox.querySelector('.lang__sheet');
  var items = langBox ? Array.prototype.slice.call(langBox.querySelectorAll('.lang__list button')) : [];
  function openMenu() {
    sheet.hidden = false;
    sheet.classList.add('is-open');
    langBtn.setAttribute('aria-expanded', 'true');
    var cur = langBox.querySelector('[aria-current="true"]') || items[0];
    cur.focus();
  }
  function closeMenu(focusBtn) {
    if (sheet.hidden) return;
    sheet.hidden = true;
    sheet.classList.remove('is-open');
    langBtn.setAttribute('aria-expanded', 'false');
    if (focusBtn) langBtn.focus();
  }
  if (langBtn && sheet) {
    langBtn.addEventListener('click', function () {
      if (sheet.hidden) openMenu(); else closeMenu(true);
    });
    items.forEach(function (b, i) {
      b.addEventListener('click', function () {
        setLang(b.getAttribute('data-lang'), true);
        closeMenu(true);
      });
      b.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (i + 1) % items.length;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (i - 1 + items.length) % items.length;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = items.length - 1;
        if (n !== null) { e.preventDefault(); items[n].focus(); }
      });
    });
    sheet.querySelector('.lang__close').addEventListener('click', function () { closeMenu(true); });
    langBox.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); }
    });
    langBox.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !langBox.contains(e.relatedTarget)) closeMenu(false);
    });
    document.addEventListener('click', function (e) {
      if (!langBox.contains(e.target)) closeMenu(false);
    });
  }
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
    window.setTimeout(end, still ? 700 : 940);
    intro.addEventListener('click', end);
    document.addEventListener('keydown', end);
  }
  var input = document.getElementById('binivise-input');
  var word = document.querySelector('.binivise__peyv');
  var stage = document.querySelector('.binivise__stage');
  var caretPos = { a: 0, b: 0 };
  function fit() {
    if (!word || !stage) return;
    var w = stage.clientWidth;
    var h = stage.clientHeight;
    if (!w) return;
    var max = Math.min(Math.max(h * 0.95, 72), window.innerWidth < 700 ? 150 : 240);
    word.style.fontSize = max + 'px';
    var wide = word.scrollWidth;
    if (wide > w) word.style.fontSize = Math.max(24, Math.floor(max * (w / wide) * 0.98)) + 'px';
  }
  function show() {
    var v = input.value.replace(/\s+/g, ' ').trim();
    word.textContent = v || 'Hevpar';
    fit();
  }
  function remember() {
    caretPos.a = input.selectionStart == null ? input.value.length : input.selectionStart;
    caretPos.b = input.selectionEnd == null ? caretPos.a : input.selectionEnd;
  }
  if (input && word) {
    caretPos.a = caretPos.b = input.value.length;
    ['keyup', 'click', 'select', 'input', 'focus'].forEach(function (ev) { input.addEventListener(ev, remember); });
    input.addEventListener('input', show);
    document.querySelectorAll('.key').forEach(function (k) {
      k.addEventListener('mousedown', function (e) { e.preventDefault(); });
      k.addEventListener('click', function () {
        var ch = k.getAttribute('data-tip');
        var v = input.value;
        if (v.length - (caretPos.b - caretPos.a) >= input.maxLength) return;
        input.value = v.slice(0, caretPos.a) + ch + v.slice(caretPos.b);
        caretPos.a = caretPos.b = caretPos.a + ch.length;
        if (document.activeElement === input) input.setSelectionRange(caretPos.a, caretPos.b);
        show();
      });
    });
    if (input.form) input.form.addEventListener('submit', function (e) { e.preventDefault(); });
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(stage);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    show();
  }
  var parts = document.querySelectorAll('[data-reveal], .foot__mark');
  if ('IntersectionObserver' in window && !still) {
    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.transitionDelay = Math.min(n, 3) * 80 + 'ms';
        n += 1;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    parts.forEach(function (el) { io.observe(el); });
  } else {
    parts.forEach(function (el) { el.classList.add('is-in'); });
  }
  var ticker = document.querySelector('.ticker code');
  if (ticker) ticker.innerHTML = ticker.innerHTML + '\n' + ticker.innerHTML + '\n';
  var loops = document.querySelectorAll('.hero__kod, .drift');
  if ('IntersectionObserver' in window) {
    var lo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle('is-running', e.isIntersecting); });
    });
    loops.forEach(function (el) { lo.observe(el); });
  }
  function typeOut(pre) {
    var code = pre.querySelector('code');
    if (!code) return;
    var copy = code.cloneNode(true);
    copy.classList.add('typed');
    copy.setAttribute('aria-hidden', 'true');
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
    var caret = document.createElement('span');
    caret.className = 'caret';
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
        item.node.parentNode.insertBefore(caret, item.node.nextSibling);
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
  if (betel && !still && window.innerHeight >= 520) {
    var track = betel.querySelector('.betel__track');
    var clock = betel.querySelector('.betel__time');
    var ticking = false;
    betel.classList.add('is-live');
    betel.setAttribute('data-at', '1');
    var update = function () {
      ticking = false;
      var r = track.getBoundingClientRect();
      var span = r.height - window.innerHeight;
      var p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      var at = p < 0.34 ? 1 : p < 0.67 ? 2 : 3;
      if (betel.getAttribute('data-at') !== String(at)) betel.setAttribute('data-at', String(at));
      if (clock) {
        var s = at === 1 ? 0 : at === 3 ? 7 : Math.round((p - 0.34) / 0.33 * 7);
        clock.textContent = '0:0' + Math.min(7, Math.max(0, s));
      }
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }
  var status = document.getElementById('copy-status');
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
  function copyText(text, done) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else fallbackCopy(text, done);
  }
  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.className = 'sr-only';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) {}
    ta.remove();
  }
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.getAttribute('aria-disabled') === 'true') return;
      var src = document.getElementById(b.getAttribute('data-copy'));
      if (!src) return;
      copyText(src.textContent.trim(), function () {
        var before = b.textContent;
        var msg = t('dl_copied') || 'OK';
        b.textContent = msg;
        b.classList.add('is-done');
        if (status) status.textContent = msg;
        window.setTimeout(function () {
          b.classList.remove('is-done');
          var key = b.getAttribute('data-i18n');
          b.textContent = (key && t(key)) || before;
        }, 1600);
      });
    });
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[aria-disabled="true"]');
    if (a) e.preventDefault();
  });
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
  window.addEventListener('resize', fit);
  setLang(lang, false);
})();
