const root = document.documentElement;
const header = document.querySelector('header');
const menu = document.querySelector('#menu-icon');
const navbar = document.querySelector('#nav-menu');
const themeBtn = document.querySelector('#darkmode');

// ----- Theme (dark by default, remembered) -----
const setTheme = (t) => {
  root.dataset.theme = t;
  themeBtn.innerHTML = t === 'dark' ? "<i class='bx bx-sun'></i>" : "<i class='bx bx-moon'></i>";
  localStorage.setItem('theme', t);
};
setTheme(localStorage.getItem('theme') || 'dark');
themeBtn.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));

// ----- Header + mobile menu -----
const setMenu = (open) => {
  navbar.classList.toggle('active', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  menu.innerHTML = open ? "<i class='bx bx-x'></i>" : "<i class='bx bx-menu'></i>";
};
setMenu(false);
window.addEventListener('scroll', () => {
  header.classList.toggle('shadow', window.scrollY > 0);
  if (navbar.classList.contains('active')) setMenu(false);
}, { passive: true });
menu.addEventListener('click', (e) => {
  e.stopPropagation();
  setMenu(!navbar.classList.contains('active'));
});
navbar.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
// Close on a tap outside the menu, or on Escape.
document.addEventListener('click', (e) => {
  if (navbar.classList.contains('active') && !navbar.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && navbar.classList.contains('active')) { setMenu(false); menu.focus(); }
});

// ----- Highlight the nav link for the section in view -----
const links = [...document.querySelectorAll('#nav-menu .nav-link-btn[href^="#"]')];
const sections = links.map((l) => document.querySelector(l.getAttribute('href'))).filter(Boolean);
const navObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    links.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === '#' + entry.target.id));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
sections.forEach((s) => navObserver.observe(s));

// ----- Reveal on scroll -----
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

// ----- GitHub contribution calendar -----
if (window.GitHubCalendar) {
  // On narrow screens the calendar scrolls inside its panel; start at the right end so the most
  // recent months show first instead of last December.
  const calPanel = document.getElementById('cal-git');
  // The scrolling box is an unnamed div inside GitHub's markup, so scroll whichever one can.
  const showLatest = () => {
    for (const el of [calPanel, ...calPanel.querySelectorAll('div')]) {
      if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflowX !== 'hidden') el.scrollLeft = el.scrollWidth;
    }
  };
  new MutationObserver((_, obs) => {
    if (calPanel.querySelector('table, svg')) { obs.disconnect(); requestAnimationFrame(showLatest); }
  }).observe(calPanel, { childList: true, subtree: true });
  GitHubCalendar('.react-activity-calendar', 'dilipsanapinb', { responsive: true, tooltips: true, global_stats: false });
}

// ----- Contact form (posts to Google Sheets) -----
const scriptURL = 'https://script.google.com/macros/s/AKfycbzIOrgjgKnLXCjtuqz08FKIvfSlX8-dZo-9dqHCmS7ShwQ2QrFtv2AkaOuIew1gq8wQZQ/exec';
const form = document.forms['submit-to-google-sheet'];
const msg = document.getElementById('msg');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const btn = form.querySelector('button');
  btn.disabled = true;
  fetch(scriptURL, { method: 'POST', body: new FormData(form) })
    .then(() => {
      msg.textContent = 'Thanks! Your message has been sent.';
      form.reset();
    })
    .catch(() => {
      msg.textContent = 'Something went wrong. Please email me directly.';
    })
    .finally(() => {
      btn.disabled = false;
      setTimeout(() => { msg.textContent = ''; }, 5000);
    });
});

document.getElementById('year').textContent = new Date().getFullYear();

// ----- Interactive terminal -----
// Answers come from the page itself (projects, skills, articles), so it never drifts out of date.
(() => {
  const out = document.getElementById('term-out');
  const form = document.getElementById('term-form');
  const input = document.getElementById('term-cmd');
  if (!out || !form || !input) return;

  const text = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const link = (href, label) => `<a href="${esc(href)}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(label)}</a>`;

  const print = (html, cls = '') => {
    const div = document.createElement('div');
    div.className = `line ${cls}`.trim();
    div.innerHTML = html;
    out.appendChild(div);
    out.scrollTop = out.scrollHeight;
  };
  const echo = (cmd) => {
    const div = document.createElement('div');
    div.className = 'line cmd';
    div.textContent = cmd; // user input: never parsed as HTML
    out.appendChild(div);
  };

  const commands = {
    help: () => [
      'Available commands:',
      ...[
        ['whoami', 'who I am'], ['about', 'a short introduction'], ['experience', 'where I have worked'],
        ['skills', 'my toolbox'], ['projects', 'things I have built'], ['articles', 'what I have written'],
        ['contact', 'how to reach me'], ['resume', 'open my resume'], ['theme', 'switch light/dark'], ['clear', 'clear the screen'],
      ].map(([c, d]) => `  <span class="hl">${c.padEnd(11)}</span><span class="dim">${d}</span>`),
      '<span class="dim">Tip: use ↑/↓ for history and Tab to complete.</span>',
    ].join('\n'),
    whoami: () => `<span class="ok">Dilip Sanap</span>\n${esc(text(document.querySelector('.hero-role')))}\nPune, India`,
    about: () => esc(text(document.querySelector('#user-detail-intro'))),
    experience: () => [...document.querySelectorAll('.experience-item')].map((it) =>
      `<span class="hl">${esc(text(it.querySelector('.experience-title')))}</span>  <span class="dim">${esc(text(it.querySelector('.experience-duration')))}</span>\n` +
      [...it.querySelectorAll('.work-card h4')].map((h) => `  • ${esc(text(h))}`).join('\n')).join('\n'),
    skills: () => [...document.querySelectorAll('.skill-group')].map((g) =>
      `<span class="hl">${esc(text(g.querySelector('h3')).padEnd(22))}</span>${[...g.querySelectorAll('.skills-card-name')].map((n) => esc(text(n))).join(', ')}`).join('\n'),
    projects: () => [...document.querySelectorAll('.project-card')].map((p) => {
      const code = p.querySelector('.project-github-link');
      const live = p.querySelector('.project-deployed-link');
      return `<span class="hl">${esc(text(p.querySelector('.project-title')))}</span>  <span class="dim">${esc(text(p.querySelector('.project-tech-stack')).replace(/ /g, ' · '))}</span>\n  ` +
        [code && link(code.href, 'code'), live && link(live.href, text(live).toLowerCase())].filter(Boolean).join('  ');
    }).join('\n'),
    articles: () => [...document.querySelectorAll('#articles .article-card-link')].map((a) =>
      `${link(a.getAttribute('href'), text(a.querySelector('.article-title')))}\n  <span class="dim">${esc(text(a.querySelector('.article-meta')))}</span>`)
      .concat(`<span class="dim">All articles:</span> ${link('./articles/index.html', 'articles/')}`).join('\n'),
    contact: () => [
      `email     ${link('mailto:dilipinbsanap@gmail.com', 'dilipinbsanap@gmail.com')}`,
      `linkedin  ${link('https://www.linkedin.com/in/dilipsanap028/', 'linkedin.com/in/dilipsanap028')}`,
      `github    ${link('https://github.com/dilipsanapinb', 'github.com/dilipsanapinb')}`,
    ].join('\n'),
    resume: () => { window.open('./Dilip-Sanap-Resume.pdf', '_blank', 'noopener'); return '<span class="ok">Opening resume…</span>'; },
    theme: () => { themeBtn.click(); return `Theme: <span class="ok">${root.dataset.theme}</span>`; },
    clear: () => { out.innerHTML = ''; return null; },
    sudo: (args) => (args.join(' ') === 'hire dilip'
      ? `<span class="ok">[sudo] permission granted.</span>\nGreat choice. Let's talk: ${link('mailto:dilipinbsanap@gmail.com?subject=Let%27s%20work%20together', 'dilipinbsanap@gmail.com')}`
      : '<span class="err">dilip is not in the sudoers file. This incident will be reported.</span>\n<span class="dim">Try: sudo hire dilip</span>'),
    ls: () => 'about  experience  projects  articles  skills  contact  resume.pdf',
    pwd: () => '/home/dilip/portfolio',
    date: () => new Date().toString(),
    echo: (args) => esc(args.join(' ')),
  };
  const names = Object.keys(commands);

  const history = [];
  let pos = 0;
  const run = (raw) => {
    const line = raw.trim();
    echo(line);
    if (!line) return;
    history.push(line);
    pos = history.length;
    const [name, ...args] = line.split(/\s+/);
    const fn = commands[name.toLowerCase()];
    if (!fn) { print(`<span class="err">command not found: ${esc(name)}</span>. Type <span class="hl">help</span> to see what I can do.`); return; }
    const res = fn(args);
    if (res !== null && res !== undefined) print(res);
  };

  form.addEventListener('submit', (e) => { e.preventDefault(); run(input.value); input.value = ''; });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && history.length) { e.preventDefault(); pos = Math.max(0, pos - 1); input.value = history[pos]; }
    else if (e.key === 'ArrowDown' && history.length) { e.preventDefault(); pos = Math.min(history.length, pos + 1); input.value = history[pos] || ''; }
    else if (e.key === 'Tab' && input.value.trim()) {
      const match = names.filter((n) => n.startsWith(input.value.trim().toLowerCase()));
      if (match.length) { e.preventDefault(); if (match.length === 1) input.value = match[0] + ' '; else print(match.join('  '), 'dim'); }
    }
  });
  document.querySelectorAll('.terminal-chips button').forEach((b) => b.addEventListener('click', () => run(b.dataset.cmd)));
  // A click anywhere in the terminal focuses the prompt, except on links or when selecting text.
  document.getElementById('term').addEventListener('click', (e) => {
    if (e.target.closest('a, button') || String(window.getSelection())) return;
    if (window.matchMedia('(hover: hover)').matches) input.focus();
  });

  print('Welcome! This is an interactive terminal. Type <span class="hl">help</span> to get started.', 'dim');
})();
