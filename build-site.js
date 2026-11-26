// Builds a multi-page static site from school.html:  node build-site.js
const fs = require('fs'), vm = require('vm');
const SITE = 'https://www.yourschool.ng', OUT = __dirname + '/site', SRC = __dirname + '/school.html';
const src = fs.readFileSync(SRC, 'utf8');
const css = src.match(/<style>([\s\S]*?)<\/style>/)[1];
const si = src.lastIndexOf('<script>');
const top = src.slice(src.indexOf('<body>') + 6, src.indexOf('<main id="main"')).replace('onclick="this.parentNode.remove()"', 'id="annx"');
const bottom = src.slice(src.indexOf('<footer>'), si);
const fix = h => h.replace(/href="#([a-z0-9-]+)"/g, (m, i) => i === 'main' ? m : i === 'home' ? 'href="index.html"' : `href="${i}.html"`);

let js = src.slice(si + 8, src.lastIndexOf('</script>'))
  .replace(/\$\('#menu'\)\.innerHTML=.*\n/, '')
  .replace(/const PORTALS=.*\n/, 'const PORTALS=SITE.PORTALS;\n')
  .replace(/const API_URL=.*\n/, 'const API_URL=SITE.API_URL;\n')
  .split('href="#news-${n.id}"').join('href="news-${n.id}.html"')
  .split('onclick="print()"').join('data-print')
  .replace("if(p=='academics'){", "if(p=='academics'&&$('#at')){")
  .replace("addEventListener('hashchange',route);route();", 'init(document.body.dataset.page);reveal();');
js = fix(js) + "\n$('#annx')&&($('#annx').onclick=()=>$('#ann').remove());$$('[data-print]').forEach(b=>b.onclick=()=>print());\n";

// Run the content code against a stub DOM to pre-render each page to static HTML.
const el = () => new Proxy(() => {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'classList' ? { toggle() {}, add() {}, remove() {} } : (k === 'style' || k === 'dataset') ? {} : el(), set: () => true, apply: () => el() });
const ctx = { document: { querySelector: () => el(), querySelectorAll: () => [], addEventListener() {}, body: { dataset: {} }, createElement: () => el() }, location: { hash: '' }, addEventListener() {}, scrollTo() {}, scrollY: 0, IntersectionObserver: class { observe() {} unobserve() {} }, crypto: require('crypto').webcrypto, SITE: { API_URL: '', PORTALS: {} }, console, print() {} };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(js.replace('init(document.body.dataset.page);reveal();', '') + ';globalThis.__X={R,news,pages,newsCard,gal,tile,acad};', ctx);
const X = ctx.__X;

const D = {
  home: 'Crestview Academy is a Kindergarten to SS3 school in [City, State] nurturing character, curiosity and academic excellence. Apply for admission today.',
  about: 'Our history, vision, mission, values, leadership and school profile at Crestview Academy.',
  academics: 'Early Years, Nursery, Primary, JSS and SS academic programmes at Crestview Academy, following the Nigerian curriculum.',
  admissions: 'How to apply to Crestview Academy: steps, requirements by level, document checklist, FAQs and enquiry form.',
  'student-life': 'Clubs, sports, arts, wellbeing, counselling and the school calendar at Crestview Academy.',
  facilities: 'Classrooms, library, science and ICT laboratories, playground, sick bay, cafeteria, security and transport.',
  staff: 'Meet the leadership team, departments and teaching standards at Crestview Academy.',
  news: 'School news, announcements and upcoming events from Crestview Academy.',
  gallery: 'Photo and video gallery of classroom, sports, science, cultural and school events.',
  parents: 'Parent information hub: calendar, PTA, homework, uniform, fees enquiries, FAQs, downloads and safeguarding contacts.',
  policies: 'School policy templates: safeguarding, discipline, attendance, health and safety, anti-bullying and data protection.',
  contact: 'Contact Crestview Academy: address, phone, email, office hours, directions and enquiry form.',
  portal: 'Links to the student, parent, staff and admin portals of Crestview Academy.',
  privacy: 'How Crestview Academy handles information about children and families: consent, retention and your rights.'
};
const file = p => p === 'home' ? 'index.html' : p + '.html';
const nav = cur => '<ul id="menu">' + X.pages.map(p => `<li><a href="${file(p[0])}"${p[0] === cur ? ' class="on" aria-current="page"' : ''}>${p[1]}</a></li>`).join('') + '</ul>';
const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'EducationalOrganization', name: 'Crestview Academy', url: SITE, description: D.home, address: { '@type': 'PostalAddress', addressCountry: 'NG' } });
const doc = (f, cur, title, desc, body) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${title}</title><meta name="description" content="${desc}"><link rel="canonical" href="${SITE}/${f === 'index.html' ? '' : f}"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website"><meta property="og:url" content="${SITE}/${f === 'index.html' ? '' : f}"><meta property="og:image" content="${SITE}/og-image.jpg"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0b2545"><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E🎓%3C/text%3E%3C/svg%3E"><link rel="stylesheet" href="styles.css"><noscript><style>.rv{opacity:1;transform:none}</style></noscript>${f === 'index.html' ? `<script type="application/ld+json">${ld}</script>` : ''}</head><body data-page="${cur}">${fix(top).replace('<ul id="menu"></ul>', nav(cur))}<main id="main" tabindex="-1">${fix(body)}</main>${fix(bottom)}<script src="config.js"></script><script src="app.js" defer></script></body></html>`;

function render(p, hash) {
  ctx.location.hash = hash; let h = X.R[p]();
  if (p === 'news' && !/news-\d/.test(hash)) h = h.replace('<div class="grid" id="nl2"></div>', `<div class="grid" id="nl2">${X.news.map(X.newsCard).join('')}</div>`);
  if (p === 'gallery') h = h.replace('<div class="grid" id="gg"></div>', `<div class="grid" id="gg">${X.gal.map(X.tile).join('')}</div>`);
  if (p === 'academics') h = h.replace('<div class="tabs" role="tablist" id="at"></div><div id="ac"></div>', Object.entries(X.acad).map(([k, a]) => `<div class="card" style="margin-bottom:18px"><h2>${k}</h2><h3>Learning objectives</h3><p>${a[3]}</p><h3>Curriculum &amp; subjects</h3><p>${a[0]}</p><h3>Assessment</h3><p>${a[1]}</p><h3>Transition &amp; support</h3><p>${a[2]}</p></div>`).join(''));
  if (p === 'portal') h = h.replace(/ Staff with editor access can open the <a href="#admin">in-site inbox<\/a>\./, '');
  return h;
}
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const w = (f, c) => fs.writeFileSync(OUT + '/' + f, c);
const urls = [];
X.pages.forEach(([p, label]) => { const f = file(p); w(f, doc(f, p, p === 'home' ? 'Crestview Academy | Nursery, Primary & Secondary School' : `${label} | Crestview Academy`, D[p], render(p, '#' + p))); urls.push(f); });
w('privacy.html', doc('privacy.html', 'privacy', 'Privacy Notice | Crestview Academy', D.privacy, render('privacy', '#privacy'))); urls.push('privacy.html');
X.news.forEach(n => { const f = `news-${n.id}.html`, d = n.x.replace(/<[^>]+>/g, '').slice(0, 155); w(f, doc(f, 'news', `${n.t} | Crestview Academy`, d, render('news', '#news-' + n.id))); urls.push(f); });
w('404.html', doc('404.html', 'home', 'Page not found | Crestview Academy', 'This page could not be found.', X.R.home().slice(0, 0) + '<section><div class="w"><h1>Page not found</h1><p>Sorry, we couldn’t find that page. <a href="index.html">Return home</a> or <a href="contact.html">contact us</a>.</p></div></section>'));
w('styles.css', css); w('app.js', js);
w('config.js', "// Edit these two settings after deploying your backend and portals.\nwindow.SITE = {\n  API_URL: '', // e.g. 'https://api.yourschool.ng/api/submit'\n  PORTALS: { 'Student / Parent': '', 'Staff': '', 'Admin': '' } // e.g. Admin: 'https://api.yourschool.ng/admin'\n};\n");
const today = new Date().toISOString().slice(0, 10);
w('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(f => `  <url><loc>${SITE}/${f === 'index.html' ? '' : f}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
w('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
w('_headers', `/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' https://api.yourschool.ng; frame-ancestors 'none'; base-uri 'self'; form-action 'self'\n/*.css\n  Cache-Control: public, max-age=86400\n/*.js\n  Cache-Control: public, max-age=86400\n`);
console.log('pages:', urls.length);
