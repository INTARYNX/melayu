// Ce qui touche aux moteurs de recherche et à la version anglaise : page traduite, titres et descriptions, données structurées, dates.
import { execFileSync } from 'node:child_process';
import { ROOT } from './lib.mjs';

/**
 * La version anglaise du corps d'une page : chaque texte français laisse la place à son data-en, les doublons français disparaissent,
 * et les fichiers communs (images, icônes) se cherchent un dossier plus haut, puisque la page est sous en/.
 */
export function toEnglish(html, file) {
  const attr = (tag, name, from) => {
    const m = tag.match(new RegExp(` ${from}="([^"]*)"`));
    return m ? tag.replace(m[0], '').replace(new RegExp(` ${name}="[^"]*"`), ` ${name}="${m[1]}"`) : tag;
  };
  const out = html
    .replace(/<(p|span) class="tr-fr" lang="fr">[^<]*<\/\1>/g, '')
    .replace(/<td lang="fr">[^<]*<\/td>|<th scope="col">Français<\/th>/g, '')
    .replace(/<p data-en-html="([^"]*)">.*?<\/p>/gs, (_, en) => `<p>${en.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')}</p>`)
    .replace(/<(\w+)([^>]*?) data-en="([^"]*)"([^>]*)>[^<]*<\/\1>/g, '<$1$2$4>$3</$1>')
    .replace(/<[^>]* data-en-(?:label|ph)="[^>]*>/g, tag => attr(attr(tag, 'aria-label', 'data-en-label'), 'placeholder', 'data-en-ph'))
    .replace('data-lang="fr" class="active" aria-pressed="true"', 'data-lang="fr" aria-pressed="false"').replace('data-lang="en" aria-pressed="false"', 'data-lang="en" class="active" aria-pressed="true"')
    .replace(/ (href|src)="(?!https?:|#|mailto:)([^"]*)"/g, (all, k, u) => (/(\.html|\/)([?#]|$)/.test(u) ? all : ` ${k}="../${u}"`));
  const left = out.match(/ data-en(-html|-label|-ph)?="[^"]*"/);
  if (left) throw new Error(`en/${file} : texte resté en français près de ${left[0]}`);
  return out;
}

const TITLE = 65, DESC = 160;
/** Google coupe vers 60-65 signes : le nom du site ne suit le titre que s'il tient, et un titre trop long perd sa dernière précision. */
export const fitTitle = (title, brand) => (title.length + brand.length + 3 <= TITLE ? `${title} | ${brand}` : title.length <= TITLE ? title : title.replace(/, [^,]*$/, ''));
/** [phrase propre à la page, complément] : le complément n'est ajouté que s'il tient. */
export const fitDesc = d => (Array.isArray(d) ? (d.join(' ').length <= DESC ? d.join(' ') : d[0]) : d);

/** Données structurées : le site sur l'accueil, le fil d'Ariane ailleurs. */
export function jsonLd({ url, lang, file, own, trail, name, desc }) {
  const base = `${url}/${lang === 'en' ? 'en/' : ''}`, clean = f => f.replace(/(^|\/)index\.html$/, '$1');
  const data = file === 'index.html' ? { '@type': 'WebSite', name, url: base, description: desc, inLanguage: lang }
    : trail && { '@type': 'BreadcrumbList', itemListElement: [['index.html', 'Accueil', 'Home'], ...trail].map(([href, fr, en], i) => ({ '@type': 'ListItem', position: i + 1, name: lang === 'en' ? en : fr, item: href ? base + clean(href) : `${url}/${own}` })) };
  return data ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c')}</script>\n` : '';
}

/** Date de la dernière modification du contenu d'une page : celle du dernier commit des sources dont elle sort. */
const cache = new Map();
export function lastmod(page) {
  const f = page.replace(/^en\//, ''), swk = /sarawak/.test(f);
  const src = f.startsWith('mot/') || f.startsWith('vocabulaire') || f === 'app.html' ? (swk ? ['source/sarawak-words.txt', 'source/sarawak-examples.txt'] : ['source/words.txt', 'source/examples.txt'])
    : f.startsWith('textes/') || f.startsWith('contes/') ? ['source/texts.txt']
    : f.startsWith('dialogues/') && f !== 'dialogues/index.html' ? [swk ? 'source/sarawak-lessons.txt' : 'source/lessons.txt'] : ['source', 'scripts/pages.mjs', 'scripts/sarawak-page.mjs'];
  const key = src.join();
  if (!cache.has(key)) {
    const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
    cache.set(key, git('status', '--porcelain', '--', ...src) ? new Date().toISOString().slice(0, 10) : git('log', '-1', '--format=%cs', '--', ...src));
  }
  return cache.get(key);
}
