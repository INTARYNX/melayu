// Construit le site : données (data/), pages HTML, manifeste, service worker. `node scripts/build.mjs`
// Tout ce qui sort d'ici est ignoré par git ; les sources sont dans source/, scripts/ et les .js / .css de la racine.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT } from './lib.mjs';
import { check } from './check.mjs';
import { buildData } from './data.mjs';
import { site } from './pages.mjs';
import { enPath, lastmod } from './english.mjs';

const at = f => path.join(ROOT, f);
const write = (f, s) => { fs.mkdirSync(path.dirname(at(f)), { recursive: true }); if (!fs.existsSync(at(f)) || fs.readFileSync(at(f), 'utf8') !== s) fs.writeFileSync(at(f), s); };
const { errors, unused } = check();
if (errors.length || unused.length) { console.error([...errors, ...unused.map(w => 'sans exemple : ' + w)].join('\n')); process.exit(1); }

const config = JSON.parse(fs.readFileSync(at('site.config.json'), 'utf8')), url = config.url.replace(/\/$/, ''), data = buildData();
// typographie française : l'espace de « », ? et ! ne doit pas renvoyer le signe seul à la ligne
const french = s => s.replace(/« /g, '«\u00a0').replace(/ ([»?!])/g, '\u00a0$1');
write('data/words.json', french(JSON.stringify(data.words)));
write('data/lessons.json', french(JSON.stringify(data.lessons)));
write('data/audio-list.json', JSON.stringify(data.audio));

// Une version par contenu : un fichier changé change toutes les adresses ?v=
const code = fs.readdirSync(ROOT).filter(f => /\.(js|css)$/.test(f) && f !== 'sw.js').sort();
const version = crypto.createHash('sha1').update([...code, 'data/words.json', 'data/lessons.json', 'favicon.svg', 'site.config.json', 'scripts/pages.mjs', 'scripts/sarawak-page.mjs', 'scripts/english.mjs'].map(f => fs.readFileSync(at(f))).join('\n')).digest('hex').slice(0, 10);

const pages = site({ config, version, data });
for (const [f, html] of pages) write(f, french(html));
// pages d'un mot retiré ou d'une ancienne adresse
for (const dir of ['mot', 'textes', 'contes', 'dialogues', 'grammaire', 'en', ...fs.readdirSync(at('en'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => 'en/' + d.name)]) {
  for (const f of fs.readdirSync(at(dir))) if (f.endsWith('.html') && !pages.has(`${dir}/${f}`)) fs.rmSync(at(`${dir}/${f}`));
  if (!fs.readdirSync(at(dir)).length) fs.rmdirSync(at(dir));
}

const icons = [['icon-192.png', '192x192', 'any'], ['icon-512.png', '512x512', 'any'], ['icon-maskable-512.png', '512x512', 'maskable']].map(([src, sizes, purpose]) => ({ src, sizes, type: 'image/png', purpose }));
write('site.webmanifest', JSON.stringify({ name: `${config.name} : apprendre le malais librement`, short_name: config.name, description: 'Le malais de base : quiz d’images, dialogues, contes et dictionnaire. Gratuit, sans publicité, sans traçage.', lang: 'fr', dir: 'ltr', categories: ['education'],
  start_url: 'quiz.html', scope: './', display: 'standalone', orientation: 'portrait-primary', theme_color: '#ffffff', background_color: '#eef2fa', icons,
  shortcuts: [['Quiz d’images', 'quiz.html'], ['Leçons', 'lessons.html'], ['Dictionnaire', 'app.html']].map(([name, u]) => ({ name, url: u, icons: [{ src: 'icon-192.png', sizes: '192x192' }] })) }, null, 2) + '\n');
write('robots.txt', `User-agent: *\nAllow: /\n${url ? `Sitemap: ${url}/sitemap.xml\n` : ''}`);
if (url) write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...pages.keys()].map(f => `  <url><loc>${url}/${f.replace(/(^|\/)index\.html$/, '$1')}</loc><lastmod>${lastmod(f)}</lastmod></url>`).join('\n')}\n</urlset>\n`);
else fs.rmSync(at('sitemap.xml'), { force: true });

const main = ['index.html', 'app.html', 'quiz.html', 'lessons.html', 'sons.html'];
const shell = [...main, ...main.map(enPath), 'favicon.svg', 'batik.svg?v=2', 'lisiere.svg', ...[...code, 'fonts/manrope.css', 'data/words.json', 'data/lessons.json'].map(f => `${f}?v=${version}`), `vendor/fontawesome/all.min.css?v=${version}`,
  'vendor/fontawesome/webfonts/fa-solid-900.woff2', 'fonts/manrope-latin-wght-normal.woff2'];
write('sw.js', fs.readFileSync(at('scripts/sw.template.js'), 'utf8').replace('__VERSION__', version).replace('__SHELL__', JSON.stringify(shell)));
const swk = l => l.filter(x => x.level === 3).length;
console.log(`${data.words.length} mots (dont ${swk(data.words)} de Sarawak), ${data.lessons.length} dialogues (dont ${swk(data.lessons)} de Sarawak), ${data.texts.length} textes et contes, ${pages.size} pages, version ${version}`);
