#!/usr/bin/env node
// Builds the article pages from content/:
//   content/articles.json          list of articles (slug, title, date, excerpt, tags, icon, hue)
//   content/articles/<slug>.html   each article's body, as an HTML fragment
// into:
//   articles/<slug>.html   one static page per article (works without JavaScript, indexable)
//   articles/index.html    all articles
//   sitemap.xml
//   index.html             the cards between <!-- ARTICLES:START --> and <!-- ARTICLES:END -->
// Usage: node scripts/build-articles.mjs   (no dependencies)
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://dilipsanap.com';
const AUTHOR = 'Dilip Sanap';
const HOME_CARDS = 6;
const WORDS_PER_MINUTE = 220;
// Bump when articles.css / article.js change, so browsers fetch the new files.
const ASSET_VERSION = '1';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const stripTags = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ');
const fmtDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** A generated cover: gradient in the article's hue, a faint grid, and its icon. No image files. */
const cover = (a, cls = 'article-cover') =>
  `<div class="${cls}" style="--h:${Number(a.hue) || 240}" aria-hidden="true"><i class='bx ${esc(a.icon || 'bx-code-alt')}'></i></div>`;

const tagList = (tags) => `<div class="tags">${tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>`;

function card(a, base) {
  return `          <article class="article-card reveal">
            <a class="article-card-link" href="${base}${a.slug}.html" aria-label="${esc(a.title)}">
              ${cover(a)}
              <div class="article-card-body">
                <p class="article-meta"><time datetime="${a.date}">${fmtDate(a.date)}</time> &middot; ${a.minutes} min read</p>
                <h3 class="article-title">${esc(a.title)}</h3>
                <p class="article-excerpt">${esc(a.excerpt)}</p>
                ${tagList(a.tags)}
                <span class="read-more">Read article <i class='bx bx-right-arrow-alt'></i></span>
              </div>
            </a>
          </article>`;
}

/**
 * Make the text inside every <pre><code> block safe to show. Writers sometimes escape code and
 * sometimes don't (raw JSX such as <Textarea> would be parsed as HTML and vanish), so decode the
 * entities first and escape again: the result is the same either way.
 */
function normalizeCode(body) {
  const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const encode = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return body.replace(/(<pre>\s*<code[^>]*>)([\s\S]*?)(<\/code>\s*<\/pre>)/g, (_, open, code, close) => open + encode(decode(code)) + close);
}

function toc(body) {
  const items = [...body.matchAll(/<h([23]) id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g)].map(([, lvl, id, text]) =>
    `<li class="toc-h${lvl}"><a href="#${id}">${esc(stripTags(text).replace(/\s+/g, ' ').trim())}</a></li>`);
  return items.length ? `<ol>${items.join('')}</ol>` : '';
}

function head({ title, description, url, type = 'article', extra = '' }) {
  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="${type}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="https://i.ibb.co/Zz67pppm/Dilip-photo.jpg">
  <meta name="twitter:card" content="summary">
  <script>document.documentElement.dataset.theme = localStorage.getItem('theme') || 'dark';</script>
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%236366f1'/><text x='50%' y='54%' dominant-baseline='middle' text-anchor='middle' font-family='Arial' font-weight='700' font-size='28' fill='white'>DS</text></svg>">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/boxicons@2.1.4/css/boxicons.min.css">
  <link rel="stylesheet" href="../index.css?v=4">
  <link rel="stylesheet" href="../articles.css?v=${ASSET_VERSION}">
${extra}</head>`;
}

const siteHeader = `  <header id="header">
    <nav class="nav container">
      <a href="../index.html" class="logo"><span class="logo-mark">DS</span><span>Dilip Sanap</span></a>
      <div class="nav-actions">
        <a class="btn btn-ghost btn-sm" href="./index.html"><i class='bx bx-book-open'></i> <span>All articles</span></a>
        <button id="darkmode" class="icon-btn" aria-label="Toggle colour theme"><i class='bx bx-sun'></i></button>
      </div>
    </nav>
  </header>`;

const siteFooter = `  <footer class="footer">
    <div class="container footer-inner">
      <p>&copy; <span id="year">${new Date().getFullYear()}</span> ${AUTHOR}</p>
      <div class="socials">
        <a href="https://github.com/dilipsanapinb" target="_blank" rel="noopener" aria-label="GitHub"><i class='bx bxl-github'></i></a>
        <a href="https://www.linkedin.com/in/dilipsanap028/" target="_blank" rel="noopener" aria-label="LinkedIn"><i class='bx bxl-linkedin'></i></a>
        <a href="mailto:dilipinbsanap@gmail.com" aria-label="Email"><i class='bx bx-envelope'></i></a>
      </div>
    </div>
  </footer>`;

function articlePage(a, prev, next) {
  const url = `${SITE}/articles/${a.slug}.html`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: a.title, description: a.excerpt,
    datePublished: a.date, author: { '@type': 'Person', name: AUTHOR, url: SITE }, mainEntityOfPage: url, keywords: a.tags.join(', '),
  };
  const hl = `  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.9.0/build/styles/github-dark.min.css">
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
`;
  const pager = (x, dir) => x
    ? `<a class="pager-${dir}" href="./${x.slug}.html"><span class="muted">${dir === 'prev' ? '&larr; Newer' : 'Older &rarr;'}</span><strong>${esc(x.title)}</strong></a>`
    : '<span></span>';
  return `${head({ title: `${a.title} | ${AUTHOR}`, description: a.excerpt, url, extra: hl })}
<body class="article-page">
  <div class="read-progress" aria-hidden="true"><span></span></div>
${siteHeader}
  <main>
    <section class="article-hero">
      ${cover(a, 'article-hero-cover')}
      <div class="container article-hero-inner">
        <a class="back-link" href="../index.html#articles"><i class='bx bx-left-arrow-alt'></i> Back to portfolio</a>
        ${tagList(a.tags)}
        <h1>${esc(a.title)}</h1>
        <p class="article-lede">${esc(a.excerpt)}</p>
        <p class="article-meta"><span class="byline"><span class="logo-mark">DS</span> ${AUTHOR}</span> &middot; <time datetime="${a.date}">${fmtDate(a.date)}</time> &middot; ${a.minutes} min read</p>
      </div>
    </section>
    <div class="container article-layout">
      <aside class="article-toc">
        <details open>
          <summary>On this page</summary>
          ${toc(a.body)}
        </details>
      </aside>
      <article class="prose">
${a.body.trim()}
        <section class="article-end">
          <div class="share">
            <span class="muted">Share this article</span>
            <a class="icon-btn" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}" target="_blank" rel="noopener" aria-label="Share on LinkedIn"><i class='bx bxl-linkedin'></i></a>
            <a class="icon-btn" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(a.title)}&amp;url=${encodeURIComponent(url)}" target="_blank" rel="noopener" aria-label="Share on X"><i class='bx bxl-twitter'></i></a>
            <button class="icon-btn copy-link" data-url="${url}" aria-label="Copy link"><i class='bx bx-link'></i></button>
          </div>
          <div class="author-box">
            <img src="https://i.ibb.co/Zz67pppm/Dilip-photo.jpg" alt="${AUTHOR}" width="64" height="64" loading="lazy">
            <div>
              <strong>${AUTHOR}</strong>
              <p class="muted">Senior Software Engineer at SecurityBoat. I build secure web platforms with Node.js, Next.js, GraphQL and PostgreSQL, and bring LLMs and AI agents into real products.</p>
              <a href="../index.html#contact">Get in touch <i class='bx bx-right-arrow-alt'></i></a>
            </div>
          </div>
          <nav class="pager" aria-label="More articles">${pager(prev, 'prev')}${pager(next, 'next')}</nav>
        </section>
      </article>
    </div>
  </main>
${siteFooter}
  <script src="https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.9.0/build/highlight.min.js" defer></script>
  <script src="https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.9.0/build/languages/dockerfile.min.js" defer></script>
  <script src="https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.9.0/build/languages/graphql.min.js" defer></script>
  <script src="../article.js?v=${ASSET_VERSION}" defer></script>
</body>
</html>
`;
}

function archivePage(list) {
  return `${head({ title: `Articles | ${AUTHOR}`, description: `Articles by ${AUTHOR} on Node.js, GraphQL, PostgreSQL, React, security and DevOps.`, url: `${SITE}/articles/`, type: 'website' })}
<body class="article-page">
${siteHeader.replace(/<a class="btn btn-ghost btn-sm" href=".\/index.html">[\s\S]*?<\/a>/, `<a class="btn btn-ghost btn-sm" href="../index.html"><i class='bx bx-home'></i> <span>Portfolio</span></a>`)}
  <main class="section archive">
    <div class="container">
      <div class="section-head">
        <p class="kicker">Articles</p>
        <h1>Notes from building real products</h1>
        <p class="muted archive-intro">${list.length} articles on the problems I have worked on: APIs, security, real-time features, PDF reports and shipping to production.</p>
      </div>
      <div class="filter-bar" role="toolbar" aria-label="Filter by topic"></div>
      <div class="article-grid">
${list.map((a) => card(a, './').replace('class="article-card reveal"', `class="article-card" data-tags="${esc(a.tags.join('|'))}"`)).join('\n')}
      </div>
    </div>
  </main>
${siteFooter}
  <script src="../article.js?v=${ASSET_VERSION}" defer></script>
</body>
</html>
`;
}

async function main() {
  const meta = JSON.parse(await fs.readFile(path.join(ROOT, 'content', 'articles.json'), 'utf8'));
  const list = [];
  for (const a of meta) {
    const file = path.join(ROOT, 'content', 'articles', `${a.slug}.html`);
    let body;
    try { body = await fs.readFile(file, 'utf8'); } catch { console.warn(`skip ${a.slug}: no ${path.relative(ROOT, file)}`); continue; }
    body = normalizeCode(body);
    if (/<(script|style|iframe)\b|<[a-z][^>]*\son\w+\s*=/i.test(body)) throw new Error(`${a.slug}: scripts, styles and inline handlers are not allowed in article bodies`);
    const words = stripTags(body).split(/\s+/).filter(Boolean).length;
    list.push({ ...a, body, words, minutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)) });
  }
  list.sort((x, y) => y.date.localeCompare(x.date));

  const outDir = path.join(ROOT, 'articles');
  await fs.mkdir(outDir, { recursive: true });
  for (const [i, a] of list.entries()) {
    await fs.writeFile(path.join(outDir, `${a.slug}.html`), articlePage(a, list[i - 1], list[i + 1]));
  }
  await fs.writeFile(path.join(outDir, 'index.html'), archivePage(list));

  const urls = [`${SITE}/`, `${SITE}/articles/`, ...list.map((a) => `${SITE}/articles/${a.slug}.html`)];
  await fs.writeFile(path.join(ROOT, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);

  const indexPath = path.join(ROOT, 'index.html');
  const index = await fs.readFile(indexPath, 'utf8');
  const start = '<!-- ARTICLES:START -->', end = '<!-- ARTICLES:END -->';
  const i0 = index.indexOf(start), i1 = index.indexOf(end);
  if (i0 < 0 || i1 < i0) throw new Error('index.html is missing the ARTICLES:START/END markers');
  const cards = `${start}\n${list.slice(0, HOME_CARDS).map((a) => card(a, './articles/')).join('\n')}\n          ${end}`;
  await fs.writeFile(indexPath, index.slice(0, i0) + cards + index.slice(i1 + end.length));

  console.log(`Built ${list.length} article page(s), articles/index.html, sitemap.xml; ${Math.min(HOME_CARDS, list.length)} card(s) on the home page.`);
  for (const a of list) console.log(`  ${a.date}  ${String(a.words).padStart(5)} words  ${a.slug}`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
