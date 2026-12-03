// Article pages and the article archive. Pages work without this script; it adds polish.
const root = document.documentElement;

// ----- Theme (shared with the home page through localStorage) -----
const themeBtn = document.getElementById('darkmode');
const setTheme = (t) => {
  root.dataset.theme = t;
  localStorage.setItem('theme', t);
  if (themeBtn) themeBtn.innerHTML = t === 'dark' ? "<i class='bx bx-sun'></i>" : "<i class='bx bx-moon'></i>";
};
setTheme(localStorage.getItem('theme') || 'dark');
themeBtn?.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));

const header = document.getElementById('header');
const prose = document.querySelector('.prose');
const bar = document.querySelector('.read-progress span');

// ----- Header shadow + reading progress -----
const onScroll = () => {
  header?.classList.toggle('shadow', window.scrollY > 0);
  if (bar && prose) {
    const r = prose.getBoundingClientRect();
    const total = r.height - window.innerHeight * 0.6;
    const done = Math.min(1, Math.max(0, -r.top / (total || 1)));
    bar.style.transform = `scaleX(${done})`;
  }
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ----- Table of contents: highlight the section being read; fold it on small screens -----
const tocLinks = [...document.querySelectorAll('.article-toc a')];
if (tocLinks.length) {
  const byId = new Map(tocLinks.map((a) => [a.getAttribute('href').slice(1), a]));
  const obs = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      tocLinks.forEach((a) => a.classList.remove('active'));
      byId.get(e.target.id)?.classList.add('active');
    }
  }, { rootMargin: '-90px 0px -70% 0px' });
  byId.forEach((_, id) => { const h = document.getElementById(id); if (h) obs.observe(h); });

  const details = document.querySelector('.article-toc details');
  const small = window.matchMedia('(max-width: 1060px)');
  const sync = () => { if (details) details.open = !small.matches; };
  sync();
  small.addEventListener('change', sync);
  // On a phone, close the contents after jumping to a section.
  tocLinks.forEach((a) => a.addEventListener('click', () => { if (small.matches && details) details.open = false; }));
}

// ----- Code blocks: highlighting, language label, copy button -----
const copyText = async (text, btn, okIcon = 'bx-check') => {
  try {
    await navigator.clipboard.writeText(text);
    const old = btn.innerHTML;
    btn.innerHTML = `<i class='bx ${okIcon}'></i>`;
    setTimeout(() => { btn.innerHTML = old; }, 1600);
  } catch { /* clipboard blocked: leave the button as it was */ }
};
document.querySelectorAll('.prose pre > code').forEach((code) => {
  const pre = code.parentElement;
  const lang = (code.className.match(/language-(\w+)/) || [])[1];
  if (lang) {
    const label = document.createElement('span');
    label.className = 'code-lang';
    label.textContent = lang;
    pre.appendChild(label);
  }
  const btn = document.createElement('button');
  btn.className = 'copy-code';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Copy code');
  btn.innerHTML = "<i class='bx bx-copy'></i>";
  btn.addEventListener('click', () => copyText(code.innerText, btn));
  pre.appendChild(btn);
});
const highlight = () => window.hljs && document.querySelectorAll('.prose pre > code').forEach((el) => window.hljs.highlightElement(el));
if (window.hljs) highlight(); else window.addEventListener('load', highlight);

document.querySelectorAll('.copy-link').forEach((btn) => btn.addEventListener('click', () => copyText(btn.dataset.url, btn)));

// ----- Archive: filter articles by topic -----
const filterBar = document.querySelector('.filter-bar');
if (filterBar) {
  const cards = [...document.querySelectorAll('.article-card[data-tags]')];
  const counts = new Map();
  cards.forEach((c) => c.dataset.tags.split('|').forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)));
  // Topics shared by at least two articles, most common first.
  const topics = [...counts].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).map(([t]) => t);
  const buttons = ['All', ...topics].map((t) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = t;
    b.setAttribute('aria-pressed', String(t === 'All'));
    b.addEventListener('click', () => {
      buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      cards.forEach((c) => { c.hidden = t !== 'All' && !c.dataset.tags.split('|').includes(t); });
    });
    filterBar.appendChild(b);
    return b;
  });
}
