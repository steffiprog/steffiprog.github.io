/* ==========================================================
   Сайт-визитка — интерактивность в браузере
   1) Фильтр карточек проектов: «Все / Учёба / Хобби» + поиск по тексту.
   2) Переключатель светлой/тёмной темы (выбор запоминается).
   Весь код выполняется в браузере: запросов к серверу нет.
   ========================================================== */

(function () {
  'use strict';

  /* ---------- Безопасная работа с localStorage ----------
     В некоторых браузерах (приватный режим, file://) доступ может
     быть запрещён — тогда просто ничего не сохраняем. */
  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      /* игнорируем */
    }
  }

  /* ======================================================
     1. Переключатель темы
     ====================================================== */
  var THEME_KEY = 'vizitka-theme';
  var root = document.documentElement;
  var themeButton = document.querySelector('[data-theme-toggle]');

  function applyTheme(theme) {
    var isDark = theme === 'dark';
    root.setAttribute('data-theme', isDark ? 'dark' : 'light');
    if (themeButton) {
      themeButton.textContent = isDark ? 'Светлая тема' : 'Тёмная тема';
      themeButton.setAttribute('aria-pressed', String(isDark));
    }
  }

  if (themeButton) {
    var saved = storageGet(THEME_KEY);
    var prefersDark = window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    var initial = saved === 'dark' || saved === 'light'
      ? saved
      : (prefersDark ? 'dark' : 'light');

    applyTheme(initial);
    themeButton.hidden = false;

    themeButton.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      storageSet(THEME_KEY, next);
    });
  }

  /* ======================================================
     2. Фильтр карточек проектов
     ====================================================== */
  var toolbar = document.querySelector('[data-filter-toolbar]');
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
  var searchInput = document.querySelector('[data-filter-search]');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.card[data-category]'));
  var emptyState = document.querySelector('[data-filter-empty]');
  var counter = document.querySelector('[data-filter-count]');
  var resetButton = document.querySelector('[data-filter-reset]');

  // Если на странице нет нужной разметки — тихо выходим, без ошибок в консоли.
  if (!toolbar || cards.length === 0 || filterButtons.length === 0) {
    return;
  }

  var state = { category: 'all', query: '' };

  // Приводим текст к единому виду: регистр, «ё» = «е», лишние пробелы.
  function normalize(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/ё/g, 'е')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Текст карточки для поиска считаем один раз.
  cards.forEach(function (card) {
    card.dataset.searchText = normalize(card.textContent);
  });

  function pluralProjects(n) {
    var mod10 = n % 10;
    var mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return 'проект';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'проекта';
    return 'проектов';
  }

  function render() {
    var visible = 0;

    cards.forEach(function (card) {
      var matchCategory = state.category === 'all' || card.dataset.category === state.category;
      var matchQuery = state.query === '' || card.dataset.searchText.indexOf(state.query) !== -1;
      var show = matchCategory && matchQuery;
      card.hidden = !show;
      if (show) visible += 1;
    });

    filterButtons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.filter === state.category));
    });

    emptyState.hidden = visible > 0;
    counter.textContent = visible > 0
      ? 'Показано: ' + visible + ' ' + pluralProjects(visible) + ' из ' + cards.length
      : 'Ничего не найдено';
  }

  function setCategory(category) {
    // Защита от неизвестного значения: показываем всё.
    var known = filterButtons.some(function (btn) { return btn.dataset.filter === category; });
    state.category = known ? category : 'all';
    render();
  }

  function resetFilter() {
    state.category = 'all';
    state.query = '';
    if (searchInput) searchInput.value = '';
    render();
  }

  // Клик (и Enter/Пробел — у <button> это работает автоматически)
  filterButtons.forEach(function (btn, index) {
    btn.addEventListener('click', function () {
      setCategory(btn.dataset.filter);
    });

    // Стрелки ←/→, Home/End переводят фокус между кнопками фильтра
    btn.addEventListener('keydown', function (event) {
      var target = null;
      if (event.key === 'ArrowRight') target = filterButtons[(index + 1) % filterButtons.length];
      if (event.key === 'ArrowLeft') target = filterButtons[(index - 1 + filterButtons.length) % filterButtons.length];
      if (event.key === 'Home') target = filterButtons[0];
      if (event.key === 'End') target = filterButtons[filterButtons.length - 1];
      if (target) {
        event.preventDefault();
        target.focus();
      }
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      // Обрезаем слишком длинный ввод и пробелы по краям.
      state.query = normalize(searchInput.value.slice(0, 40));
      render();
    });

    // Esc очищает поле поиска
    searchInput.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && searchInput.value !== '') {
        event.preventDefault();
        searchInput.value = '';
        state.query = '';
        render();
      }
    });
  }

  if (resetButton) {
    resetButton.addEventListener('click', function () {
      resetFilter();
      filterButtons[0].focus();
    });
  }

  // Браузер может восстановить текст в поле после обновления страницы —
  // учитываем его сразу.
  if (searchInput && searchInput.value) {
    state.query = normalize(searchInput.value);
  }

  toolbar.hidden = false; // JS работает — показываем панель фильтра
  render();
})();
