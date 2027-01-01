/*
 * Внутренний компас — интерактив лендинга.
 * Колесо эмоций, график, дыхательная практика, меню и появление секций.
 */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var scene = window.CompassScene || {
    setMood: function () {},
    setBreath: function () {},
    refresh: function () {}
  };
  var $ = function (selector, context) {
    return (context || document).querySelector(selector);
  };
  var $$ = function (selector, context) {
    return Array.prototype.slice.call((context || document).querySelectorAll(selector));
  };

  /* ------------------------------------------------------------------ */
  /* Эмоции                                                              */
  /* ------------------------------------------------------------------ */

  var EMOTIONS = {
    joy: {
      index: '01',
      name: 'Радость',
      color: '#f2bd6b',
      rgb: '242,189,107',
      palette: ['#f4c56d', '#ee8f70', '#a48ee8'],
      text: 'Тепло и расширение. Заметьте, что именно даёт вам этот подъём.',
      prompt: 'Что сейчас заряжает вас больше всего?'
    },
    trust: {
      index: '02',
      name: 'Доверие',
      color: '#a5d6b6',
      rgb: '165,214,182',
      palette: ['#a6dfb9', '#6cc1bb', '#e3c876'],
      text: 'Ощущение опоры. Хороший момент, чтобы заметить, кому и чему вы открыты.',
      prompt: 'На что вы можете опереться прямо сейчас?'
    },
    fear: {
      index: '03',
      name: 'Страх',
      color: '#b7a7e8',
      rgb: '183,167,232',
      palette: ['#b9a9ef', '#849ce6', '#e0a5d2'],
      text: 'Тело сжимается, внимание цепляется за угрозу. Начните с медленного выдоха.',
      prompt: 'Какой один маленький шаг вернёт чувство опоры?'
    },
    surprise: {
      index: '04',
      name: 'Удивление',
      color: '#f2d39a',
      rgb: '242,211,154',
      palette: ['#f4d390', '#ec9a76', '#9cbde9'],
      text: 'Всплеск и короткая пауза. Мир на секунду становится другим.',
      prompt: 'Что здесь для меня нового?'
    },
    sadness: {
      index: '05',
      name: 'Грусть',
      color: '#91b6e4',
      rgb: '145,182,228',
      palette: ['#8bb4e8', '#7395d8', '#bea9ec'],
      text: 'Замедление и потребность в тишине. Не торопите себя.',
      prompt: 'В чём вы сейчас больше всего нуждаетесь?'
    },
    disgust: {
      index: '06',
      name: 'Отвращение',
      color: '#b7c0a3',
      rgb: '183,192,163',
      palette: ['#bcc6a2', '#82997d', '#ceaa83'],
      text: 'Сигнал о границе. Что-то стало слишком близко или не ваше.',
      prompt: 'Что хочется отодвинуть или изменить?'
    },
    anger: {
      index: '07',
      name: 'Гнев',
      color: '#ee8c74',
      rgb: '238,140,116',
      palette: ['#f19178', '#dd615b', '#efbf6c'],
      text: 'Жар и напряжение. Часто за ними — нарушенная граница.',
      prompt: 'Какая граница была нарушена?'
    },
    anticipation: {
      index: '08',
      name: 'Ожидание',
      color: '#8ed5c2',
      rgb: '142,213,194',
      palette: ['#94decb', '#64b6ac', '#e2bd7e'],
      text: 'Напряжение перед будущим. Энергия уже есть, но ещё нет ясности.',
      prompt: 'Что я могу сделать сегодня, а не когда-нибудь?'
    }
  };

  function animateTextSwap(el, delay) {
    if (!el || reduceMotion.matches || typeof el.animate !== 'function') return;
    if (typeof el.getAnimations === 'function') {
      el.getAnimations().forEach(function (animation) {
        if (animation.id === 'emotionSwap') animation.cancel();
      });
    }
    el.animate(
      [
        { opacity: 0, transform: 'translateY(7px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ],
      {
        id: 'emotionSwap',
        duration: 430,
        delay: delay || 0,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)'
      }
    );
  }

  function initEmotions() {
    var wheel = $('.emotion-wheel');
    var section = $('#emotions');
    if (!wheel || !section) return;

    var buttons = $$('.emotion-chip', wheel);
    var titleEl = $('#emotionTitle');
    var textEl = $('#emotionText');
    var promptEl = $('#emotionPrompt');
    var indexEl = $('#emotionIndex');

    function select(key) {
      var data = EMOTIONS[key];
      var button = wheel.querySelector('.emotion-chip[data-emotion="' + key + '"]');
      if (!data || !button) return;

      buttons.forEach(function (item) {
        var active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      section.style.setProperty('--mood', data.color);
      section.style.setProperty('--mood-rgb', data.rgb);

      if (indexEl) indexEl.textContent = data.index;
      if (titleEl) titleEl.textContent = data.name;
      if (textEl) textEl.textContent = data.text;
      if (promptEl) promptEl.textContent = data.prompt;

      animateTextSwap(titleEl, 0);
      animateTextSwap(textEl, 45);
      animateTextSwap(promptEl, 90);

      scene.setMood(data.palette);
    }

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        select(button.getAttribute('data-emotion'));
      });
    });

    var initial = wheel.querySelector('.emotion-chip.is-active');
    if (initial) {
      scene.setMood(EMOTIONS[initial.getAttribute('data-emotion')].palette);
    }
  }

  /* ------------------------------------------------------------------ */
  /* График состояния                                                    */
  /* ------------------------------------------------------------------ */

  function buildMoodChart() {
    var host = $('#moodChart');
    if (!host) return;

    var data = [5.3, 6.0, 5.4, 4.8, 5.2, 6.1, 6.4, 5.8, 6.5, 7.0, 6.7, 7.2, 7.5, 8.1];
    var width = 560;
    var height = 236;
    var x0 = 88;
    var x1 = 542;
    var y0 = 24;
    var y1 = 178;
    var minV = 3.5;
    var maxV = 8.8;

    var points = data.map(function (value, index) {
      return {
        x: x0 + (index / (data.length - 1)) * (x1 - x0),
        y: y0 + ((maxV - value) / (maxV - minV)) * (y1 - y0)
      };
    });

    function linePath() {
      var d = 'M ' + points[0].x.toFixed(2) + ' ' + points[0].y.toFixed(2);
      for (var i = 0; i < points.length - 1; i++) {
        var p0 = points[i - 1] || points[i];
        var p1 = points[i];
        var p2 = points[i + 1];
        var p3 = points[i + 2] || p2;
        var c1x = p1.x + (p2.x - p0.x) / 6;
        var c1y = p1.y + (p2.y - p0.y) / 6;
        var c2x = p2.x - (p3.x - p1.x) / 6;
        var c2y = p2.y - (p3.y - p1.y) / 6;
        d += ' C ' + c1x.toFixed(2) + ' ' + c1y.toFixed(2) + ', ' + c2x.toFixed(2) + ' ' + c2y.toFixed(2) + ', ' + p2.x.toFixed(2) + ' ' + p2.y.toFixed(2);
      }
      return d;
    }

    var line = linePath();
    var area = line + ' L ' + points[points.length - 1].x.toFixed(2) + ' ' + y1 + ' L ' + points[0].x.toFixed(2) + ' ' + y1 + ' Z';
    var gridLevels = [0.25, 0.5, 0.75].map(function (level) {
      var y = y0 + (y1 - y0) * level;
      return '<line class="chart-grid" x1="' + x0 + '" y1="' + y.toFixed(1) + '" x2="' + x1 + '" y2="' + y.toFixed(1) + '"/>';
    }).join('');
    var xTicks = [0, 4, 8, 13].map(function (index) {
      var p = points[index];
      return '<text class="chart-axis" x="' + p.x.toFixed(1) + '" y="212" text-anchor="middle">' + (index + 1) + '</text>';
    }).join('');
    var dots = points.map(function (p, index) {
      var last = index === points.length - 1;
      return '<circle class="chart-point' + (last ? ' chart-point--today' : '') + '" style="--i:' + index + '" cx="' + p.x.toFixed(2) + '" cy="' + p.y.toFixed(2) + '" r="' + (last ? 4.8 : 3.1) + '"/>';
    }).join('');
    var end = points[points.length - 1];

    host.innerHTML =
      '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-labelledby="chartTitle chartDesc" preserveAspectRatio="xMidYMid meet">' +
        '<title id="chartTitle">Пример динамики состояния за 14 дней</title>' +
        '<desc id="chartDesc">Кривая состояния плавно поднимается от более напряжённого к более спокойному.</desc>' +
        '<defs>' +
          '<linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">' +
            '<stop offset="0" stop-color="#7fa173"/>' +
            '<stop offset="1" stop-color="#9b8bdd"/>' +
          '</linearGradient>' +
          '<linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#91b287" stop-opacity=".34"/>' +
            '<stop offset="1" stop-color="#91b287" stop-opacity="0"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<g aria-hidden="true">' +
          '<text class="chart-label" x="0" y="28">спокойно</text>' +
          '<text class="chart-label" x="0" y="182">напряжённо</text>' +
          gridLevels +
          xTicks +
        '</g>' +
        '<path class="chart-area" d="' + area + '" fill="url(#areaGrad)"/>' +
        '<path class="chart-line" pathLength="1" d="' + line + '"/>' +
        '<g aria-hidden="true">' +
          '<circle class="chart-point-ring" cx="' + end.x.toFixed(2) + '" cy="' + end.y.toFixed(2) + '" r="10.5"/>' +
          dots +
          '<text class="chart-today-label" x="' + (end.x - 10).toFixed(1) + '" y="' + (end.y - 16).toFixed(1) + '" text-anchor="end">сегодня</text>' +
        '</g>' +
      '</svg>';

    scene.refresh();
  }

  /* ------------------------------------------------------------------ */
  /* Появление секций                                                    */
  /* ------------------------------------------------------------------ */

  function initReveal() {
    var items = $$('.reveal');
    if (!items.length) return;

    if (reduceMotion.matches || !('IntersectionObserver' in window)) {
      items.forEach(function (item) {
        item.classList.add('is-visible');
      });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: '0px 0px -6% 0px'
    });

    items.forEach(function (item) {
      observer.observe(item);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Дыхание                                                             */
  /* ------------------------------------------------------------------ */

  function initBreathing() {
    var toggle = $('#breathToggle');
    var widget = $('#breathWidget');
    if (!toggle || !widget) return;

    var label = $('#breathLabel');
    var iconUse = $('#breathIcon use');
    var phaseEl = $('#breathPhase');
    var secondsEl = $('#breathSeconds');
    var active = false;
    var raf = 0;
    var startedAt = 0;
    var lastPhase = '';
    var lastLabel = '';
    var lastSeconds = '';
    var INHALE = 4;
    var EXHALE = 6;
    var CYCLE = INHALE + EXHALE;

    function ease(t) {
      t = Math.max(0, Math.min(1, t));
      return t * t * (3 - 2 * t);
    }

    function setIcon(id) {
      if (!iconUse) return;
      iconUse.setAttribute('href', id);
      iconUse.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', id);
    }

    function writePhase(phase) {
      if (phase === lastPhase) return;
      lastPhase = phase;
      if (phaseEl) phaseEl.textContent = phase;
      widget.setAttribute('data-phase', phase === 'Вдох' ? 'inhale' : 'exhale');
    }

    function writeLabel(text) {
      if (text === lastLabel) return;
      lastLabel = text;
      if (label) label.textContent = text;
    }

    function writeSeconds(text) {
      if (text === lastSeconds) return;
      lastSeconds = text;
      if (secondsEl) secondsEl.textContent = text;
    }

    function frame(now) {
      if (!active) return;
      var elapsed = (now - startedAt) / 1000;
      var cycle = elapsed % CYCLE;
      var phase;
      var wave;
      var remaining;

      if (cycle < INHALE) {
        phase = 'Вдох';
        wave = ease(cycle / INHALE);
        remaining = Math.ceil(INHALE - cycle);
      } else {
        phase = 'Выдох';
        wave = 1 - ease((cycle - INHALE) / EXHALE);
        remaining = Math.ceil(CYCLE - cycle);
      }

      writePhase(phase);
      writeSeconds(String(remaining));
      widget.style.setProperty('--breath-scale', (0.9 + wave * 0.16).toFixed(3));
      scene.setBreath(wave);
      raf = requestAnimationFrame(frame);
    }

    function start() {
      active = true;
      startedAt = performance.now();
      toggle.setAttribute('aria-pressed', 'true');
      writeLabel('Закончить');
      setIcon('#icon-stop');
      widget.setAttribute('data-phase', 'inhale');
      if (phaseEl) phaseEl.textContent = 'Вдох';
      if (secondsEl) secondsEl.textContent = '4';
      lastPhase = 'Вдох';
      lastSeconds = '4';
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      active = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      toggle.setAttribute('aria-pressed', 'false');
      writeLabel('Подышать');
      setIcon('#icon-play');
      widget.setAttribute('data-phase', 'idle');
      if (phaseEl) phaseEl.textContent = 'Дыхание';
      if (secondsEl) secondsEl.textContent = '4–6';
      lastPhase = '';
      lastSeconds = '4–6';
      widget.style.setProperty('--breath-scale', '1');
      scene.setBreath(0);
    }

    toggle.addEventListener('click', function () {
      if (active) stop();
      else start();
    });
  }

  /* ------------------------------------------------------------------ */
  /* Мобильное меню                                                      */
  /* ------------------------------------------------------------------ */

  function initMenu() {
    var html = document.documentElement;
    var toggle = $('.menu-toggle');
    var menu = $('#mobileMenu');
    if (!toggle || !menu) return;

    var main = $('#main');
    var footer = $('.site-footer');
    var side = $('.side-nav');
    var isOpen = false;

    function setOpen(next) {
      isOpen = next;
      html.classList.toggle('is-menu-open', isOpen);
      toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      toggle.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
      menu.setAttribute('aria-hidden', isOpen ? 'false' : 'true');

      if (isOpen) {
        menu.removeAttribute('inert');
        if (main) main.setAttribute('inert', '');
        if (footer) footer.setAttribute('inert', '');
        if (side) side.setAttribute('inert', '');
        var first = menu.querySelector('a');
        if (first) {
          window.setTimeout(function () {
            first.focus({ preventScroll: true });
          }, 180);
        }
      } else {
        menu.setAttribute('inert', '');
        if (main) main.removeAttribute('inert');
        if (footer) footer.removeAttribute('inert');
        if (side) side.removeAttribute('inert');
        if (menu.contains(document.activeElement)) {
          toggle.focus({ preventScroll: true });
        }
      }
    }

    toggle.addEventListener('click', function () {
      setOpen(!isOpen);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && isOpen) {
        setOpen(false);
        toggle.focus({ preventScroll: true });
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 980 && isOpen) setOpen(false);
    });

    $$('a[href^="#"]', menu).forEach(function (link) {
      link.addEventListener('click', function (event) {
        var hash = link.getAttribute('href');
        var target = hash && hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
        if (!target) return;
        event.preventDefault();
        setOpen(false);
        window.setTimeout(function () {
          target.scrollIntoView({
            behavior: reduceMotion.matches ? 'auto' : 'smooth',
            block: 'start'
          });
          try {
            if (window.history && typeof window.history.replaceState === 'function') {
              window.history.replaceState(null, '', hash);
            }
          } catch (error) {
            /* На file:// некоторые браузеры запрещают менять адрес — навигация уже произошла. */
          }
        }, 130);
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Активная секция, состояние шапки                                    */
  /* ------------------------------------------------------------------ */

  function initScrollUI() {
    var header = $('#siteHeader');
    var ids = ['top', 'emotions', 'ritual', 'insights', 'practices', 'start'];
    var sections = ids.map(function (id) { return document.getElementById(id); }).filter(Boolean);
    var sideItems = $$('.side-nav__item');
    var navLinks = $$('.main-nav a');
    var ticking = false;

    function update() {
      ticking = false;
      var y = window.scrollY || window.pageYOffset || 0;
      if (header) header.classList.toggle('is-scrolled', y > 24);

      var middle = y + window.innerHeight * 0.5;
      var activeId = 'top';
      var best = Infinity;
      sections.forEach(function (section) {
        var rect = section.getBoundingClientRect();
        var center = rect.top + y + rect.height * 0.5;
        var distance = Math.abs(center - middle);
        if (distance < best) {
          best = distance;
          activeId = section.id;
        }
      });

      sideItems.forEach(function (item) {
        var active = item.getAttribute('data-section') === activeId;
        item.classList.toggle('is-active', active);
        if (active) item.setAttribute('aria-current', 'location');
        else item.removeAttribute('aria-current');
      });

      navLinks.forEach(function (link) {
        var active = link.getAttribute('href') === '#' + activeId;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }

    function request() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    update();
  }

  /* ------------------------------------------------------------------ */
  /* Карусель экранов дневника                                           */
  /* ------------------------------------------------------------------ */

  function initDiaryCarousel() {
    var root = $('[data-diary-carousel]');
    if (!root) return;

    var track = $('[data-carousel-track]', root);
    var slides = $$('[data-carousel-slide]', root);
    var dots = $$('[data-carousel-dot]', root);
    var prev = $('[data-carousel-prev]', root);
    var next = $('[data-carousel-next]', root);
    var status = $('[data-carousel-status]', root);
    if (!track || !slides.length) return;

    var activeIndex = 0;
    slides.forEach(function (slide, index) {
      if (slide.classList.contains('is-active')) activeIndex = index;
    });

    var scrollTicking = false;
    var resizeTimer = null;

    function slideTitle(index) {
      var slide = slides[index];
      if (!slide) return '';
      var title = slide.getAttribute('data-carousel-title');
      if (title) return title;
      var label = $('.diary-slide__label strong', slide);
      return label ? label.textContent.trim() : 'Экран ' + (index + 1);
    }

    function updateUi(index) {
      activeIndex = (index + slides.length) % slides.length;
      slides.forEach(function (slide, i) {
        slide.classList.toggle('is-active', i === activeIndex);
      });
      dots.forEach(function (dot, i) {
        var active = i === activeIndex;
        dot.classList.toggle('is-active', active);
        if (active) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
      if (status) {
        status.textContent = 'Экран ' + (activeIndex + 1) + ' из ' + slides.length + ': ' + slideTitle(activeIndex);
      }
    }

    function centerSlide(index, behavior) {
      var slide = slides[index];
      if (!slide) return;
      var trackRect = track.getBoundingClientRect();
      var slideRect = slide.getBoundingClientRect();
      var target = track.scrollLeft + (slideRect.left - trackRect.left) - (track.clientWidth - slideRect.width) / 2;
      var max = Math.max(0, track.scrollWidth - track.clientWidth);
      track.scrollTo({
        left: Math.max(0, Math.min(max, target)),
        behavior: behavior || (reduceMotion.matches ? 'auto' : 'smooth')
      });
    }

    function goTo(index) {
      var target = (index + slides.length) % slides.length;
      updateUi(target);
      centerSlide(target);
    }

    function nearestSlide() {
      var trackRect = track.getBoundingClientRect();
      var centerPoint = track.scrollLeft + track.clientWidth / 2;
      var bestIndex = activeIndex;
      var bestDistance = Infinity;
      slides.forEach(function (slide, index) {
        var rect = slide.getBoundingClientRect();
        var slideCenter = track.scrollLeft + (rect.left - trackRect.left) + rect.width / 2;
        var distance = Math.abs(slideCenter - centerPoint);
        if (distance < bestDistance) {
          bestDistance = distance;
          bestIndex = index;
        }
      });
      return bestIndex;
    }

    function onScroll() {
      scrollTicking = false;
      var nearest = nearestSlide();
      if (nearest !== activeIndex) updateUi(nearest);
    }

    function requestScrollUpdate() {
      if (!scrollTicking) {
        scrollTicking = true;
        window.requestAnimationFrame(onScroll);
      }
    }

    if (prev) prev.addEventListener('click', function () { goTo(activeIndex - 1); });
    if (next) next.addEventListener('click', function () { goTo(activeIndex + 1); });

    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        var index = parseInt(dot.getAttribute('data-carousel-dot'), 10);
        if (!isNaN(index)) goTo(index);
      });
    });

    track.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goTo(activeIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goTo(activeIndex + 1);
      }
    });

    track.addEventListener('scroll', requestScrollUpdate, { passive: true });
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        centerSlide(activeIndex, 'auto');
      }, 120);
    });

    updateUi(activeIndex);
    window.requestAnimationFrame(function () {
      centerSlide(activeIndex, 'auto');
    });
  }

  /* ------------------------------------------------------------------ */
  /* Старт                                                               */
  /* ------------------------------------------------------------------ */

  buildMoodChart();
  initEmotions();
  initReveal();
  initBreathing();
  initMenu();
  initScrollUI();
  initDiaryCarousel();

  window.addEventListener('load', function () {
    if (scene && typeof scene.refresh === 'function') scene.refresh();
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      if (scene && typeof scene.refresh === 'function') scene.refresh();
    }).catch(function () {});
  }
})();
