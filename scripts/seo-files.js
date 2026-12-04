const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'out');

function pageFile(route) {
  const dir = path.join(OUT, route, 'index.html');
  return fs.existsSync(dir) ? dir : path.join(OUT, `${route.replace(/\/$/, '')}.html`);
}

function sitemapXml(pages, escapeHtml) {
  const body = pages.map(({ url, alternates }) => [
    `  <url><loc>${escapeHtml(url)}</loc>`,
    ...alternates.map(([lang, href]) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${escapeHtml(href)}"/>`),
    '  </url>',
  ].join('\n')).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`;
}

(async () => {
  const { htmlRoutes, robotsTxt } = await import('@altterisk/game-hub/build');
  const { escapeHtml } = await import('@altterisk/game-hub/meta');
  const pages = new Map();
  for (const route of htmlRoutes(OUT, { exclude: (r) => r === '/404/' })) {
    const html = fs.readFileSync(pageFile(route), 'utf8');
    if (/<meta name="robots" content="[^"]*noindex/.test(html)) continue;
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/);
    if (!canonical || pages.has(canonical[1])) continue;
    const alternates = [...html.matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]);
    pages.set(canonical[1], { url: canonical[1], alternates });
  }
  const list = [...pages.values()];
  if (list.length > 0) fs.writeFileSync(path.join(OUT, 'sitemap.xml'), sitemapXml(list, escapeHtml));
  const origin = list.length > 0 ? new URL(list[0].url).origin : '';
  fs.writeFileSync(path.join(OUT, 'robots.txt'), robotsTxt(origin, { sitemap: list.length > 0 }));
  console.log(`sitemap: ${list.length} urls`);
})();
