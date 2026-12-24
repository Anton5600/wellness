/*
 * Аналитика лендинга.
 *
 * Пока у <script id="site-analytics"> не задан data-metrika-id, файл ничего не делает:
 * счётчик не загружается, запросов в сеть нет. Чтобы включить Яндекс Метрику,
 * укажите номер счётчика в разметке:
 *
 *   <script id="site-analytics" data-metrika-id="12345678" src="js/analytics.js" defer></script>
 *
 * В Метрике создайте цели типа «JavaScript-событие» с идентификаторами:
 *   cta_click  — клик по ссылке в приложение (параметры placement, target)
 *   scroll_50  — прокрутка половины страницы
 *   scroll_90  — прокрутка почти до конца
 */
(() => {
  const script = document.getElementById('site-analytics');
  const id = Number(script && script.dataset.metrikaId);
  if (!Number.isInteger(id) || id <= 0) return;

  // Лендинг и веб-приложение сейчас на разных хостах. Если приложение позже
  // переедет на svoikompas.ru/app, ссылки на /app тоже будут считаться CTA.
  const APP_HOST = 'wellness-anton56.mia0.amvera.tech';
  const SITE_HOST = 'svoikompas.ru';

  window.ym = window.ym || function ymStub() {
    (window.ym.a = window.ym.a || []).push(arguments);
  };
  window.ym.l = Date.now();

  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://mc.yandex.ru/metrika/tag.js';
  document.head.appendChild(tag);

  window.ym(id, 'init', {
    clickmap: true,
    trackLinks: true,
    accurateTrackBounce: true,
    webvisor: true,
    trackHash: true,
  });

  const isAppLink = (url) => url.hostname === APP_HOST
    || (url.hostname === SITE_HOST && (url.pathname === '/app' || url.pathname.startsWith('/app/')));

  document.addEventListener('click', (event) => {
    const link = event.target && event.target.closest && event.target.closest('a[href]');
    if (!link) return;

    let url;
    try {
      url = new URL(link.href, location.href);
    } catch {
      return;
    }
    if (!isAppLink(url)) return;

    const placement = link.closest('header') ? 'header'
      : link.closest('.hero') ? 'hero'
        : link.closest('#start') ? 'start'
          : 'other';

    window.ym(id, 'reachGoal', 'cta_click', {
      placement,
      target: url.pathname + url.hash,
    });
  }, { capture: true });

  const fired = new Set();
  const checkScroll = () => {
    const root = document.documentElement;
    const max = root.scrollHeight - root.clientHeight;
    if (max <= 0) return;

    const percent = (root.scrollTop || document.body.scrollTop) / max;
    for (const [threshold, goal] of [[0.5, 'scroll_50'], [0.9, 'scroll_90']]) {
      if (percent >= threshold && !fired.has(goal)) {
        fired.add(goal);
        window.ym(id, 'reachGoal', goal);
      }
    }
  };

  window.addEventListener('scroll', checkScroll, { passive: true });
  checkScroll();
})();
