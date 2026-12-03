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
