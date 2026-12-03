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
window.addEventListener('scroll', () => {
  header.classList.toggle('shadow', window.scrollY > 0);
  navbar.classList.remove('active');
}, { passive: true });
menu.addEventListener('click', (e) => {
  e.stopPropagation();
  navbar.classList.toggle('active');
});
navbar.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => navbar.classList.remove('active')));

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
