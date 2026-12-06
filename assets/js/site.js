/* Аркана Опера — поведение страниц: шапка, слайдшоу, карусель, вопросы,
   подписка, покупка билета и сертификата. Без зависимостей. */
(function () {
  'use strict';

  var reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function money(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽'; }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function seatsWord(n) { return n === 1 ? 'место' : (n >= 2 && n <= 4 ? 'места' : 'мест'); }
  function setText(name, value, root) {
    $$('[data-bind="' + name + '"]', root).forEach(function (el) { el.textContent = value; });
  }

  /* ---------- Шапка главной ---------- */
  function initHeader() {
    var hdr = $('.hdr-main') || $('.hdr');
    if (!hdr) return;
    var hero = document.getElementById('hero');
    var ticking = false;
    function update() {
      ticking = false;
      var solid = hero ? hero.getBoundingClientRect().bottom <= 90 : window.scrollY > 300;
      hdr.classList.toggle('is-solid', solid);
    }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();

    var btn = $('.hdr-menu', hdr);
    var menu = document.getElementById('mobileMenu');
    if (btn && menu) {
      btn.addEventListener('click', function () {
        var open = menu.hasAttribute('hidden');
        if (open) menu.removeAttribute('hidden'); else menu.setAttribute('hidden', '');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        hdr.classList.toggle('is-menu', open);
      });
      $$('a', menu).forEach(function (a) {
        a.addEventListener('click', function () {
          menu.setAttribute('hidden', '');
          btn.setAttribute('aria-expanded', 'false');
          hdr.classList.remove('is-menu');
        });
      });
    }
  }

  /* ---------- Слайдшоу первого экрана ---------- */
  function initHero() {
    var slides = $$('.hero-slide');
    if (slides.length < 2 || reduced) return;
    var cur = 0;
    setInterval(function () {
      slides[cur].classList.remove('is-active');
      slides[cur].setAttribute('aria-hidden', 'true');
      cur = (cur + 1) % slides.length;
      slides[cur].classList.add('is-active');
      slides[cur].setAttribute('aria-hidden', 'false');
    }, 6500);
  }

  /* ---------- Карусель ---------- */
  function initCarousel(root) {
    var slides = $$('.car-slide', root);
    var dots = $$('.car-dot', root);
    var counter = $('.car-counter', root);
    var n = slides.length;
    if (!n) return;
    var cur = 0;
    var paused = false;
    var timer = null;
    var touchX = null;

    function show(i) {
      cur = ((i % n) + n) % n;
      slides.forEach(function (s, k) {
        s.classList.toggle('is-active', k === cur);
        s.setAttribute('aria-hidden', k === cur ? 'false' : 'true');
      });
      dots.forEach(function (d, k) {
        d.classList.toggle('is-active', k === cur);
        d.setAttribute('aria-current', k === cur ? 'true' : 'false');
      });
      if (counter) counter.textContent = pad(cur + 1) + ' / ' + pad(n);
    }
    function start() {
      clearInterval(timer);
      if (reduced) return;
      timer = setInterval(function () { if (!paused) show(cur + 1); }, 5500);
    }
    function go(i) { show(i); start(); }

    $$('[data-dir]', root).forEach(function (b) {
      b.addEventListener('click', function () { go(cur + Number(b.getAttribute('data-dir'))); });
    });
    dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); }); });
    root.addEventListener('mouseenter', function () { paused = true; });
    root.addEventListener('mouseleave', function () { paused = false; });
    root.addEventListener('touchstart', function (e) {
      touchX = e.touches && e.touches[0] ? e.touches[0].clientX : null;
      paused = true;
    }, { passive: true });
    root.addEventListener('touchend', function (e) {
      var t = e.changedTouches && e.changedTouches[0];
      if (touchX !== null && t) {
        var dx = t.clientX - touchX;
        if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1));
      }
      touchX = null;
      paused = false;
    });
    show(0);
    start();
  }

  /* ---------- Вопросы и ответы ---------- */
  function initFaq(list) {
    var items = $$('.faq-item', list);
    items.forEach(function (item) {
      var q = $('.faq-q', item);
      var panel = $('.faq-panel', item);
      q.addEventListener('click', function () {
        var willOpen = !item.classList.contains('is-open');
        items.forEach(function (other) {
          other.classList.remove('is-open');
          $('.faq-q', other).setAttribute('aria-expanded', 'false');
          $('.faq-panel', other).setAttribute('aria-hidden', 'true');
        });
        if (willOpen) {
          item.classList.add('is-open');
          q.setAttribute('aria-expanded', 'true');
          panel.setAttribute('aria-hidden', 'false');
        }
      });
    });
  }

  /* ---------- Подписка ---------- */
  function initSubscribe(box) {
    var form = $('.sub-form', box);
    var done = $('.sub-done', box);
    var btn = $('.sub-btn', box);
    if (!form || !done || !btn) return;
    btn.addEventListener('click', function () {
      form.setAttribute('hidden', '');
      done.removeAttribute('hidden');
    });
  }

  /* ---------- Сертификат ---------- */
  function initCertificate(root) {
    // Категории совпадают с категориями события «Подарочный сертификат» в Ticketscloud:
    // «Сертификат · Первый ряд / Категория A / B / C» (цена = цена места) и «Конверт с сургучной печатью» (500 ₽).
    var cats = [
      { price: 3000, rows: 'первый ряд', tc: 'Сертификат · Первый ряд' },
      { price: 2500, rows: 'ряды 2–3', tc: 'Сертификат · Категория A' },
      { price: 2000, rows: 'ряды 4–6', tc: 'Сертификат · Категория B' },
      { price: 1750, rows: 'ряды 7–10', tc: 'Сертификат · Категория C' }
    ];
    var formats = [
      { name: 'Электронный', price: 0 },
      { name: 'В конверте с сургучной печатью', price: 500 }
    ];
    var qtyNotes = ['', 'на одного гостя', 'вечер на двоих', 'на троих', 'на четверых', 'на пятерых', 'на шестерых'];
    var state = { cat: 2, qty: 2, fmt: 1 };

    function select(sel, attr, val) {
      $$(sel, root).forEach(function (b) {
        var on = Number(b.getAttribute(attr)) === val;
        b.classList.toggle('is-selected', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function render() {
      var c = cats[state.cat], f = formats[state.fmt], q = state.qty;
      var nominal = c.price * q;
      select('.opt-nom', 'data-i', state.cat);
      select('.opt-qty', 'data-q', q);
      select('.opt-fmt', 'data-i', state.fmt);
      var seats = q + ' ' + seatsWord(q);
      setText('qtyNote', seats + ' · ' + qtyNotes[q] + ' · ' + money(c.price) + ' × ' + q + ' = ' + money(nominal), root);
      setText('nominalShort', seats + ' · ' + c.rows + ' · ' + money(nominal), root);
      setText('nominalPrice', money(nominal), root);
      setText('formatName', f.name, root);
      setText('formatPrice', f.price ? '+ ' + money(f.price) : '0 ₽', root);
      setText('total', money(nominal + f.price), root);
      setText('tcName', '«' + c.tc + '» — ' + q + ' шт.' + (f.price ? ' и «Конверт с сургучной печатью» — 1 шт.' : ''), root);
    }

    $$('.opt-nom', root).forEach(function (b) {
      b.addEventListener('click', function () { state.cat = Number(b.getAttribute('data-i')); render(); });
    });
    $$('.opt-qty', root).forEach(function (b) {
      b.addEventListener('click', function () { state.qty = Number(b.getAttribute('data-q')); render(); });
    });
    $$('.opt-fmt', root).forEach(function (b) {
      b.addEventListener('click', function () { state.fmt = Number(b.getAttribute('data-i')); render(); });
    });
    render();
  }


  /* ---------- Cookies и Метрика: запуск только после согласия ---------- */
  function initCookies() {
    var KEY = 'ao_cookies', v = null;
    try { v = localStorage.getItem(KEY); } catch (e) {}
    function save(val) { try { localStorage.setItem(KEY, val); } catch (e) {} }
    $$('[data-cookie-reset]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        try { localStorage.removeItem(KEY); } catch (er) {}
        location.reload();
      });
    });
    if (v === 'yes' || v === 'no') return;
    var box = document.createElement('div');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Согласие на cookies');
    box.style.cssText = 'font-family:"Helvetica Neue","Golos Text",Helvetica,Arial,sans-serif;position:fixed;left:16px;right:16px;bottom:16px;z-index:200;max-width:560px;margin:0 auto;' +
      'padding:18px 20px;background:#1C174A;color:#ECEBE7;font-size:14px;line-height:1.5;box-shadow:0 8px 30px rgba(0,0,0,.25)';
    box.innerHTML = '<p style="margin:0">Мы используем cookies и сервис Яндекс Метрика, чтобы понимать, как посетители пользуются сайтом. ' +
      'Метрика включится, только если вы согласитесь. Подробнее — в <a href="./privacy.html#cookies" style="color:#47BBE8">политике обработки персональных данных</a>.</p>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px">' +
      '<button type="button" data-c="yes" style="height:40px;padding:0 20px;background:#ECEBE7;color:#1C174A;border:1px solid #ECEBE7;font-size:14px;cursor:pointer">Принять</button>' +
      '<button type="button" data-c="no" style="height:40px;padding:0 20px;background:transparent;color:#ECEBE7;border:1px solid #ECEBE7;font-size:14px;cursor:pointer">Отказаться</button></div>';
    document.body.appendChild(box);
    $$('button[data-c]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var ok = b.getAttribute('data-c') === 'yes';
        save(ok ? 'yes' : 'no');
        if (ok && typeof window.aoLoadMetrika === 'function') window.aoLoadMetrika();
        box.parentNode.removeChild(box);
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initHeader();
    initHero();
    $$('.carousel').forEach(initCarousel);
    $$('.faq-list').forEach(initFaq);
    $$('.sub-box').forEach(initSubscribe);
    $$('.cert-order').forEach(initCertificate);
    initCookies();
  });
})();
