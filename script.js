function setupTocScrollSpy() {
  const nav = document.querySelector('nav');
  if (!nav) return;
  const links = Array.from(nav.querySelectorAll('a[data-toc-id]'));
  const entries = links.map(link => {
    const rawId = link.getAttribute('data-toc-id') || '';
    const target = document.getElementById(rawId);
    return target ? { id: rawId, link, target } : null;
  }).filter(Boolean);
  if (entries.length === 0) return;
  let activeId = '';
  const setActive = (id) => {
    if (!id || id === activeId) return;
    const prev = links.find(link => (link.getAttribute('data-toc-id') || '') === activeId);
    if (prev) { prev.classList.remove('toc-active'); prev.removeAttribute('aria-current'); }
    const next = links.find(link => (link.getAttribute('data-toc-id') || '') === id);
    if (!next) return;
    next.classList.add('toc-active');
    next.setAttribute('aria-current', 'location');
    activeId = id;

    const navRect = nav.getBoundingClientRect();
    if (navRect.height > 0) {
      const linkRect = next.getBoundingClientRect();
      if (linkRect.top < navRect.top) {
        nav.scrollTop += (linkRect.top - navRect.top);
      } else if (linkRect.bottom > navRect.bottom) {
        nav.scrollTop += (linkRect.bottom - navRect.bottom);
      }
    }
  };
  let ticking = false;
  const update = () => {
    ticking = false;
    const threshold = 140;
    let current = entries[0];
    for (const entry of entries) {
      const top = entry.target.getBoundingClientRect().top;
      if (top <= threshold) current = entry; else break;
    }
    setActive(current ? current.id : '');
  };
  const requestUpdate = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  window.addEventListener('hashchange', requestUpdate);
  requestUpdate();
}

window.onscroll = function () {
  const btn = document.getElementById('btn-back-to-top');
  if (btn) {
    if (document.body.scrollTop > 100 || document.documentElement.scrollTop > 100) { btn.style.display = 'flex'; }
    else { btn.style.display = 'none'; }
  }
};

/* ------------------------------------------------------------------ */
/* ランダム機能: 掲載されている団体の寄付ページのどれかへジャンプする   */
/* ------------------------------------------------------------------ */
function getDonationLinks() {
  const main = document.querySelector('main');
  if (!main) return [];
  return Array.from(main.querySelectorAll('h2 > a[href]')).map(a => ({
    name: a.textContent.trim(),
    url: a.getAttribute('href'),
  })).filter(item => item.url);
}

function handleAutoRandomJump() {
  if (window.location.search.includes('random')) {
    const links = getDonationLinks();
    if (links.length > 0) {
      const pick = links[Math.floor(Math.random() * links.length)];
      window.location.replace(pick.url);
    }
  }
}

function setupRandomJump() {
  const btn = document.getElementById('btn-random');
  const label = document.getElementById('random-hint');
  if (!btn) return;

  const links = getDonationLinks();
  if (links.length === 0) {
    btn.disabled = true;
    if (label) label.textContent = '';
    return;
  }

  btn.addEventListener('click', () => {
    const pick = links[Math.floor(Math.random() * links.length)];
    if (label) label.textContent = `→ ${pick.name} に移動します…`;

    const originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '選んでいます…';

    window.setTimeout(() => {
      window.open(pick.url, '_blank', 'noopener');
      btn.disabled = false;
      btn.textContent = originalText;
      if (label) label.textContent = `直近: ${pick.name} を開きました`;
    }, 350);
  });
}

handleAutoRandomJump();
setupTocScrollSpy();
setupRandomJump();

/* ------------------------------------------------------------------ */
/* ダークモード: 手動切り替え・設定の保存・OS設定への追従               */
/* ------------------------------------------------------------------ */
const THEME_STORAGE_KEY = 'theme';

function readStoredTheme() {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch (e) {
    return null;
  }
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.classList.toggle('dark-mode', isDark);

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isDark ? '#1a1a1a' : '#ffffff');

  const btn = document.getElementById('btn-theme');
  if (!btn) return;
  const label = isDark ? 'ライトモードに切り替え' : 'ダークモードに切り替え';
  btn.setAttribute('aria-pressed', String(isDark));
  btn.setAttribute('aria-label', label);
  btn.title = label;
  const icon = btn.querySelector('.theme-icon');
  if (icon) icon.textContent = isDark ? '☀️' : '🌙';
}

function setupThemeToggle() {
  // head内の初期化スクリプトが付けた状態にUIを同期
  applyTheme(document.documentElement.classList.contains('dark-mode') ? 'dark' : 'light');

  const btn = document.getElementById('btn-theme');
  if (btn) {
    btn.addEventListener('click', () => {
      const next = document.documentElement.classList.contains('dark-mode') ? 'light' : 'dark';
      try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch (e) {}
      applyTheme(next);
    });
  }

  if (window.matchMedia) {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event) => {
      // 手動で選んだ設定がある場合はそちらを優先する
      if (readStoredTheme()) return;
      applyTheme(event.matches ? 'dark' : 'light');
    };
    if (media.addEventListener) media.addEventListener('change', onChange);
    else if (media.addListener) media.addListener(onChange);
  }
}

setupThemeToggle();
