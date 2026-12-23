/* Mono — интерактивность сайта: без внешних зависимостей. */
(function () {
  'use strict';

  var docEl = document.documentElement;
  var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- Шапка, полоса прогресса, активный пункт меню ---------- */
  var header = document.getElementById('header');
  var progress = document.getElementById('progress');
  var nav = document.getElementById('nav');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  var sections = [];
  navLinks.forEach(function (a) {
    var id = a.getAttribute('href').slice(1);
    var el = document.getElementById(id);
    if (el) sections.push({ id: id, el: el, link: a });
  });

  function updateActiveNav() {
    var y = (window.pageYOffset || docEl.scrollTop) + 150;
    var current = null;
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].el.offsetTop <= y) current = sections[i];
    }
    // Если дошли до самого низа — подсвечиваем последний раздел
    if (window.innerHeight + window.pageYOffset >= docEl.scrollHeight - 4 && sections.length) {
      current = sections[sections.length - 1];
    }
    sections.forEach(function (s) {
      s.link.classList.toggle('is-active', current === s);
    });
  }

  function onScroll() {
    var y = window.pageYOffset || docEl.scrollTop;
    if (header) header.classList.toggle('is-scrolled', y > 8);
    if (progress) {
      var max = docEl.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progress.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }
    updateActiveNav();
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      onScroll();
    });
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Появление элементов при прокрутке ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  function finishReveal(el) {
    // После завершения анимации снимаем классы, чтобы не мешать hover-переходам
    window.setTimeout(function () {
      el.classList.remove('reveal', 'in');
      el.style.removeProperty('--d');
    }, 1000);
  }
  function showReveal(el) {
    el.classList.add('in');
    finishReveal(el);
  }
  if (!('IntersectionObserver' in window) || reduced) {
    revealEls.forEach(function (el) { el.classList.remove('reveal'); el.classList.remove('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        var el = entry.target;
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(function () { showReveal(el); });
        });
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Плавный наклон окна в герое за курсором ---------- */
  var stage = document.querySelector('.hero-art');
  var win = document.getElementById('heroWindow');
  if (stage && win && !reduced && window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    var baseRX = 4, baseRY = -7;
    function tick() {
      cx += (tx - cx) * 0.09;
      cy += (ty - cy) * 0.09;
      win.style.transform = 'rotateX(' + (baseRX + cy * 5).toFixed(3) + 'deg) rotateY(' + (baseRY + cx * 7).toFixed(3) + 'deg)';
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) {
        raf = window.requestAnimationFrame(tick);
      } else {
        raf = null;
      }
    }
    function kick() { if (!raf) raf = window.requestAnimationFrame(tick); }
    stage.addEventListener('pointermove', function (e) {
      var r = stage.getBoundingClientRect();
      if (!r.width || !r.height) return;
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
      kick();
    });
    stage.addEventListener('pointerleave', function () { tx = 0; ty = 0; kick(); });
  }

  /* ---------- Галерея разделов (вкладки) ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('.gpanel'));
  var gTitle = document.getElementById('galleryTitle');
  var gCount = document.getElementById('galleryCount');
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function selectTab(i, focus) {
    if (!tabs.length) return;
    if (i < 0) i = tabs.length - 1;
    if (i >= tabs.length) i = 0;
    tabs.forEach(function (t, idx) {
      var on = idx === i;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (p, idx) {
      var on = idx === i;
      if (on) {
        p.hidden = false;
        p.classList.remove('is-active');
        void p.offsetWidth; // перезапуск CSS-анимации
        p.classList.add('is-active');
      } else {
        p.hidden = true;
        p.classList.remove('is-active');
      }
    });
    var active = tabs[i];
    if (gTitle) gTitle.textContent = 'Mono — ' + active.textContent.replace(/\s+/g, ' ').trim();
    if (gCount) gCount.textContent = pad2(i + 1) + ' / ' + pad2(tabs.length);
    if (focus) active.focus();
  }
  tabs.forEach(function (t, idx) {
    t.addEventListener('click', function () { selectTab(idx, false); });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); selectTab(idx + 1, true); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); selectTab(idx - 1, true); }
      else if (e.key === 'Home') { e.preventDefault(); selectTab(0, true); }
      else if (e.key === 'End') { e.preventDefault(); selectTab(tabs.length - 1, true); }
    });
  });

  /* ---------- Копирование SHA-256 ---------- */
  var copyBtn = document.getElementById('copyHash');
  var hashVal = document.getElementById('hashValue');
  var copyStatus = document.getElementById('copyStatus');
  if (copyBtn && hashVal) {
    var copyTimer = null;
    copyBtn.addEventListener('click', function () {
      var text = hashVal.getAttribute('data-hash') || hashVal.textContent;
      var label = copyBtn.querySelector('.copy-label');
      function done() {
        copyBtn.classList.add('is-done');
        if (label) label.textContent = 'Скопировано';
        if (copyStatus) copyStatus.textContent = 'SHA-256 скопирован в буфер обмена';
        if (copyTimer) window.clearTimeout(copyTimer);
        copyTimer = window.setTimeout(function () {
          copyBtn.classList.remove('is-done');
          if (label) label.textContent = 'Копировать';
          if (copyStatus) copyStatus.textContent = '';
        }, 1800);
      }
      function fallback() {
        try {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          var ok = document.execCommand('copy');
          document.body.removeChild(ta);
          if (ok) done();
        } catch (err) { /* буфер обмена недоступен */ }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else {
        fallback();
      }
    });
  }

  /* ---------- FAQ: одновременно открыт один вопрос ---------- */
  var faqItems = Array.prototype.slice.call(document.querySelectorAll('.faq details'));
  faqItems.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      faqItems.forEach(function (other) { if (other !== d) other.open = false; });
    });
  });

  /* ---------- Мобильное меню ---------- */
  var burger = document.getElementById('burger');
  function closeNav() {
    if (!nav || !burger) return;
    nav.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
  }
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = !nav.classList.contains('open');
      nav.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    });
    nav.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== nav) {
        if (t.tagName === 'A') { closeNav(); break; }
        t = t.parentNode;
      }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeNav(); });
    document.addEventListener('click', function (e) {
      if (!nav.classList.contains('open')) return;
      if (nav.contains(e.target) || burger.contains(e.target)) return;
      closeNav();
    });
  }
})();
