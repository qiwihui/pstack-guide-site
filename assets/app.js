(function () {
  var themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme');
      var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      var next = cur ? (cur === 'dark' ? 'light' : 'dark') : (prefersDark ? 'light' : 'dark');
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('pstack-guide-theme', next);
    });
  }

  var langBtn = document.getElementById('lang-toggle');
  var langMenu = document.getElementById('lang-menu');
  function closeLangMenu() {
    if (langMenu) langMenu.hidden = true;
    if (langBtn) langBtn.setAttribute('aria-expanded', 'false');
  }
  if (langBtn && langMenu) {
    langBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var willShow = langMenu.hidden;
      langMenu.hidden = !willShow;
      langBtn.setAttribute('aria-expanded', willShow ? 'true' : 'false');
    });
  }

  var menuBtn = document.getElementById('menu-toggle');
  var sidebar = document.getElementById('sidebar');
  var backdrop = document.getElementById('sidebar-backdrop');
  function closeMenu() {
    if (sidebar) sidebar.classList.remove('open');
    if (backdrop) backdrop.hidden = true;
  }
  if (menuBtn && sidebar && backdrop) {
    menuBtn.addEventListener('click', function () {
      var open = sidebar.classList.toggle('open');
      backdrop.hidden = !open;
    });
    backdrop.addEventListener('click', closeMenu);
    sidebar.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', closeMenu);
    });
  }

  function applyFontDelta(delta) {
    var cur = parseInt(localStorage.getItem('pstack-guide-fontsize') || '16', 10);
    var next = Math.min(20, Math.max(14, cur + delta));
    document.documentElement.style.setProperty('--content-fs', next + 'px');
    localStorage.setItem('pstack-guide-fontsize', String(next));
  }
  var fontDec = document.getElementById('font-dec');
  var fontInc = document.getElementById('font-inc');
  if (fontDec) fontDec.addEventListener('click', function () { applyFontDelta(-1); });
  if (fontInc) fontInc.addEventListener('click', function () { applyFontDelta(1); });

  var progressEl = document.getElementById('read-progress');
  var backToTop = document.getElementById('back-to-top');
  function onScroll() {
    var docEl = document.documentElement;
    var scrollTop = window.scrollY || docEl.scrollTop;
    var maxScroll = docEl.scrollHeight - window.innerHeight;
    if (progressEl && maxScroll > 0) {
      progressEl.style.width = Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)) + '%';
    }
    if (backToTop) {
      backToTop.hidden = scrollTop < 320;
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (backToTop) {
    backToTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  document.querySelectorAll('.mobile-toc a').forEach(function (a) {
    a.addEventListener('click', function () {
      var details = a.closest('details');
      if (details) details.open = false;
    });
  });

  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var code = btn.closest('.code-wrap').querySelector('pre code');
      if (!code) return;
      navigator.clipboard.writeText(code.innerText).then(function () {
        var old = btn.textContent;
        btn.textContent = window.__COPIED_TEXT__ || 'Copied';
        setTimeout(function () { btn.textContent = old; }, 1200);
      });
    });
  });

  var indexData = null;

  function loadIndex() {
    if (indexData) return Promise.resolve(indexData);
    return fetch(window.__SEARCH_INDEX_URL__)
      .then(function (r) { return r.json(); })
      .then(function (data) { indexData = data; return data; });
  }

  function bindSearch(inputEl, resEl) {
    if (!inputEl || !resEl) return;
    inputEl.addEventListener('input', function () {
      var q = inputEl.value.trim().toLowerCase();
      if (!q) { resEl.hidden = true; resEl.innerHTML = ''; return; }
      loadIndex().then(function (items) {
        var matched = items.filter(function (it) {
          return (
            it.title.toLowerCase().includes(q) ||
            it.headings.toLowerCase().includes(q) ||
            it.excerpt.toLowerCase().includes(q)
          );
        }).slice(0, 8);
        if (!matched.length) {
          resEl.innerHTML = '<div class="search-item"><div class="search-item-meta">' + (window.__NO_RESULTS_TEXT__ || 'No results') + '</div></div>';
        } else {
          resEl.innerHTML = matched.map(function (it) {
            var base = it.isArticle ? window.__ARTICLES_PREFIX__ : window.__SEARCH_PREFIX__;
            return '<a class="search-item" href="' + base + it.url + '"><div class="search-item-title">' +
              it.title + '</div><div class="search-item-meta">' + it.section + '</div></a>';
          }).join('');
        }
        resEl.hidden = false;
      });
    });
  }

  var input = document.getElementById('search-input');
  var resultsEl = document.getElementById('search-results');
  var mobToggle = document.getElementById('mobile-search-toggle');
  var mobBar = document.getElementById('mobile-search-bar');
  var mobInput = document.getElementById('mobile-search-input');
  var mobResults = document.getElementById('mobile-search-results');

  bindSearch(input, resultsEl);
  bindSearch(mobInput, mobResults);

  try {
    var params = new URLSearchParams(window.location.search);
    var initQ = (params.get('q') || '').trim();
    if (initQ) {
      if (window.innerWidth <= 820 && mobBar && mobInput) {
        mobBar.hidden = false;
        mobInput.value = initQ;
        mobInput.dispatchEvent(new Event('input'));
      } else if (input) {
        input.value = initQ;
        input.dispatchEvent(new Event('input'));
      }
    }
  } catch (e) {}

  if (mobToggle && mobBar && mobInput) {
    mobToggle.addEventListener('click', function () {
      var willShow = mobBar.hidden;
      mobBar.hidden = !willShow;
      if (willShow) {
        closeMenu();
        mobInput.focus();
      }
    });
  }

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (window.innerWidth <= 820 && mobBar && mobInput) {
        mobBar.hidden = false;
        mobInput.focus();
      } else if (input) {
        input.focus();
      }
    } else if (e.key === 'Escape') {
      if (resultsEl) resultsEl.hidden = true;
      if (mobBar) mobBar.hidden = true;
      closeLangMenu();
      closeMenu();
    }
  });

  document.addEventListener('click', function (e) {
    if (resultsEl && !e.target.closest('.search-box')) resultsEl.hidden = true;
    if (mobBar && !mobBar.hidden && !e.target.closest('#mobile-search-bar') && !e.target.closest('#mobile-search-toggle')) {
      mobBar.hidden = true;
    }
    if (langMenu && !langMenu.hidden && !e.target.closest('.lang-switcher')) {
      closeLangMenu();
    }
  });

  var refFilter = document.getElementById('ref-filter');
  var refCount = document.getElementById('ref-count');
  if (refFilter) {
    var refCards = Array.prototype.slice.call(document.querySelectorAll('.ref-card'));
    var glanceRows = Array.prototype.slice.call(document.querySelectorAll('.skills-glance-row'));
    var updateRefFilter = function () {
      var q = refFilter.value.trim().toLowerCase();
      var shown = 0;
      refCards.forEach(function (card) {
        var hit = !q || card.textContent.toLowerCase().includes(q);
        card.hidden = !hit;
        if (hit) shown++;
      });
      glanceRows.forEach(function (row) {
        var hit = !q || row.textContent.toLowerCase().includes(q);
        row.hidden = !hit;
      });
      if (refCount) {
        refCount.textContent = refCount.getAttribute('data-tpl').replace('{n}', String(shown));
      }
    };
    refFilter.addEventListener('input', updateRefFilter);
  }
})();
