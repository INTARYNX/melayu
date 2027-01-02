// Gabarits HTML. Le français est dans la page ; l'anglais suit dans data-en (core.js bascule de l'un à l'autre).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT, SARAWAK, isSarawak } from './lib.mjs';
import { enPath, toEnglish, fitTitle, fitDesc, jsonLd } from './english.mjs';
import { sarawakPages } from './sarawak-page.mjs';

const { CATS } = createRequire(import.meta.url)('../dict-search.js');
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** Un élément dont le texte change avec la langue. */
const t = (tag, fr, en, attrs = '') => `<${tag}${attrs && ' ' + attrs} data-en="${esc(en)}">${esc(fr)}</${tag}>`;
const icon = n => `<i class="fa-solid fa-${n}" aria-hidden="true"></i>`;
const LOGO = fs.readFileSync(path.join(ROOT, 'favicon.svg'), 'utf8').trim().replace('<svg ', '<svg aria-hidden="true" ');
const POS = { n: ['nom', 'noun'], v: ['verbe', 'verb'], adj: ['adjectif', 'adjective'], adv: ['adverbe', 'adverb'], prep: ['préposition', 'preposition'], pron: ['pronom', 'pronoun'],
  conj: ['conjonction', 'conjunction'], num: ['nombre', 'number'], q: ['mot interrogatif', 'question word'], clf: ['classificateur', 'classifier'], part: ['particule', 'particle'], expr: ['expression', 'phrase'] };

export function site({ config, version, data }) {
  const { words, lessons, texts, byId } = data;
  const standard = words.filter(w => !isSarawak(w)), stdLessons = lessons.filter(l => !isSarawak(l));       // les chiffres « du site » ne comptent que le malais standard
  const levelText = n => (n === SARAWAK ? ['Sarawak', 'Sarawak'] : [`Niveau ${n}`, `Level ${n}`]), vocabPage = n => `vocabulaire-${n === SARAWAK ? 'sarawak' : n}.html`;
  const count = n => words.filter(w => w.level === n).length;
  const url = config.url.replace(/\/$/, '');
  const say = (a, ms, cls = 'say', attr = 'data-say', label = ['Écouter', 'Listen']) => `<button type="button" class="${cls}" ${attr}="${a}" data-ms="${esc(ms)}" aria-label="${label[0]}" data-en-label="${label[1]}">${icon('volume-high')}</button>`;
  const pic = (w, root, cls = 'pic') => (!w.pic ? '' : w.pic.img ? `<img class="${cls}" src="${root}assets/img/${w.pic.f || w.id}.webp" width="512" height="512" alt="" loading="lazy" decoding="async">`
    : `<canvas class="scene ${cls}" width="400" height="400" data-scene="${w.pic.k}" aria-hidden="true"></canvas>`);
  const seg = (list, mark) => list.map(s => {
    if (typeof s === 'string') return esc(s);
    const x = mark && s.w === mark ? `<mark>${esc(s.t)}</mark>` : esc(s.t);
    return s.w ? `<span class="w" data-w="${s.w}">${x}</span>` : s.g ? `<span class="w" data-gm="${esc(s.g.ms)}" data-gfr="${esc(s.g.fr)}" data-gen="${esc(s.g.en)}">${x}</span>` : x;
  }).join('');
  const tr = e => `<p class="tr-fr" lang="fr">${esc(e.fr)}</p><p class="tr-en" lang="en">${esc(e.en)}</p>`;
  const both = e => `<span class="tr-fr" lang="fr">${esc(e.fr)}</span><span class="tr-en" lang="en">${esc(e.en)}</span>`;

  // ---------------------------------------------------------------- habillage commun
  const canon = file => file.replace(/(^|\/)index\.html$/, '$1');
  /** Qui a choisi l'anglais passe tout de suite à la page anglaise ; hors ligne, core.js traduit la page française sur place. */
  const TWIN = `<script>try{const p=new URLSearchParams(location.search),l=p.get('lang')||JSON.parse(localStorage.getItem('melayu.lang'));if(!l)localStorage.setItem('melayu.lang','"fr"');else if(l==='en'&&navigator.onLine){p.delete('lang');const q=p.toString();location.replace(document.documentElement.dataset.alt+(q?'?'+q:'')+location.hash)}}catch{}</script>\n`;
  /** `file` : l'adresse de la page française ; enPath() donne celle de la version anglaise. `trail` : le fil d'Ariane, pour les moteurs de recherche. */
  const head = ({ lang, root, file, title, desc, css, index = true, trail }) => {
    const alt = lang === 'en' ? `${root}${file}` : `${root}${enPath(file)}`, own = canon(lang === 'en' ? enPath(file) : file), words = lang === 'en' ? `${root}en/word/` : `${root}mot/`;
    return `<!DOCTYPE html>
<html lang="${lang}" data-root="${root}" data-words="${words}" data-alt="${alt}" data-v="${version}">
<head>
<meta charset="UTF-8">
${lang === 'en' ? '' : TWIN}<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="author" content="${esc(config.author)}">
<meta name="robots" content="${index ? 'index, follow, max-image-preview:large' : 'noindex'}">
<meta name="theme-color" content="#ffffff">
${url ? `<link rel="canonical" href="${url}/${own}">
<link rel="alternate" hreflang="fr" href="${url}/${canon(file)}">
<link rel="alternate" hreflang="en" href="${url}/${canon(enPath(file))}">
<link rel="alternate" hreflang="x-default" href="${url}/${canon(enPath(file))}">
<meta property="og:url" content="${url}/${own}">
<meta property="og:image" content="${url}/social.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
` : ''}<meta property="og:type" content="website">
<meta property="og:locale" content="${lang === 'en' ? 'en_GB' : 'fr_FR'}">
<meta property="og:site_name" content="${esc(config.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<link rel="icon" href="${root}favicon.svg" type="image/svg+xml">
<link rel="icon" href="${root}icon-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="${root}apple-touch-icon.png">
<link rel="manifest" href="${root}site.webmanifest">
<link rel="stylesheet" href="${root}fonts/manrope.css?v=${version}">
${css.map(f => `<link rel="stylesheet" href="${root}${f}?v=${version}">`).join('\n')}
${url ? jsonLd({ url, lang, file, own, trail, name: config.name, title, desc, canon }) : ''}</head>`;
  };
  const langSwitch = `<div class="lang-switch" role="group" aria-label="Langue" data-en-label="Language"><button type="button" data-lang="fr" class="active" aria-pressed="true" aria-label="Français" lang="fr">FR</button><button type="button" data-lang="en" aria-pressed="false" aria-label="English" lang="en">EN</button></div>`;
  const scripts = (root, list) => list.map(f => `<script defer src="${root}${f}?v=${version}"></script>`).join('\n');
  const SCENES = ['scenes-kit.js', 'scenes.js', 'scenes-my.js'];
  // La cloche du rappel quotidien (pwa.js) : sur l'accueil et les pages de l'app, après progress.js dont elle lit l'activité.
  const withBell = js => [...js, ...['progress.js', 'pwa.js'].filter(f => !js.includes(f))];
  const NAV = [['index.html', 'house', 'Accueil', 'Home'], ['app.html', 'book-open', 'Dictionnaire', 'Dictionary'], ['quiz.html', 'images', 'Quiz', 'Quiz'], ['lessons.html', 'comments', 'Leçons', 'Lessons'], ['sons.html', 'headphones', 'Sons', 'Sounds']];
  const footLinks = (root, file, lang) => `<nav aria-label="Lire et réviser" data-en-label="Read and review" class="footer-levels">
    <a href="${root}textes/index.html" data-en="Texts">Textes</a> <a href="${root}contes/index.html" data-en="Folk tales">Contes</a> <a href="${root}dialogues/index.html" data-en="Dialogues">Dialogues</a> <a href="${root}grammaire/index.html" data-en="Grammar">Grammaire</a>
    <a href="${root}vocabulaire-1.html" data-en="Vocabulary 1">Vocabulaire 1</a> <a href="${root}vocabulaire-2.html" data-en="Vocabulary 2">Vocabulaire 2</a> <a href="${root}sarawak.html" data-en="Sarawak Malay">Malais de Sarawak</a>
    ${lang === 'en' ? `<a href="${root}../${file}" hreflang="fr" lang="fr">Français</a>` : `<a href="${root}${enPath(file)}" hreflang="en" lang="en">English</a>`}</nav>`;
  const credit = `<span class="promise">${t('span', 'Entièrement gratuit · sans publicité · sans traçage', 'Completely free · no ads · no tracking')}</span>
    <span>© ${esc(config.name)}, ${t('span', 'un projet', 'a project by')} <a href="${config.authorUrl}" target="_blank" rel="noopener">${esc(config.author)}</a></span>`;

  let trail = null;                                      // noté par crumbs() pendant l'écriture de la page
  function page({ file, title, desc, css = [], js = [], nav = '', body, foot = true, index }, lang) {
    // root : vers les pages de la même langue ; files : vers la racine du site (styles, scripts, sons)
    const root = '../'.repeat(file.split('/').length - 1), files = lang === 'en' ? '../' + root : root, n = lang === 'en' ? 1 : 0;
    trail = null;
    const bell = NAV.some(([h]) => h === file);
    const main = body(root), html = `
<body>
<div id="paper-bg" aria-hidden="true"></div>
<div class="app">
  <header class="topbar">
    <a class="brand" href="${root}index.html">${LOGO}<b lang="ms">${esc(config.name)}</b></a>
    <div class="header-right">${langSwitch}</div>
  </header>
  <nav class="site-nav" aria-label="Navigation">
    ${NAV.map(([h, i, fr, en]) => `<a href="${root}${h}"${h === nav ? ' aria-current="page"' : ''}>${icon(i)}${t('span', fr, en)}</a>`).join('\n    ')}
  </nav>
${main}
${foot ? `  <footer class="seo-footer${bell ? ' app-foot' : ''}">${footLinks(root, file, lang)}${credit}</footer>` : ''}
</div>
`;
    return `${head({ lang, root: files, file, title: fitTitle(title[n], config.name), desc: fitDesc(desc[n]), css: ['vendor/fontawesome/all.min.css', 'style.css', ...css, ...(bell ? ['remind.css'] : [])], index, trail })}${lang === 'en' ? toEnglish(html, file) : html}${scripts(files, [...SCENES, 'core.js', ...(bell ? withBell(js) : js)])}
</body>
</html>
`;
  }
  const out = new Map();
  const add = p => { out.set(p.file, page(p, 'fr')); out.set(enPath(p.file), page(p, 'en')); };

  // ---------------------------------------------------------------- dictionnaire, quiz, leçons
  add({
    file: 'app.html', nav: 'app.html', title: ['Dictionnaire malais – français – anglais', 'Malay dictionary with pictures and audio'], js: ['dict-search.js', 'app.js'],
    desc: [`${standard.length} mots malais de base et ${count(SARAWAK)} mots du malais de Sarawak, avec image, prononciation, sens en français et en anglais, et exemples.`, `${standard.length} basic Malay words and ${count(SARAWAK)} Sarawak Malay words, with pictures, pronunciation, English meaning, word forms and example sentences.`],
    body: () => `  <main>
    <aside class="sidebar"><h1 class="sr-only" data-en="Malay dictionary">Dictionnaire malais</h1>
      <div class="seg" id="levels" role="group" aria-label="Niveau" data-en-label="Level"><button type="button" data-level="0" data-en="All">Tout</button><button type="button" data-level="1" data-en="Level 1">Niveau 1</button><button type="button" data-level="2" data-en="Level 2">Niveau 2</button><button type="button" data-level="3">Sarawak</button></div>
      <div class="search"><div class="search-field">${icon('magnifying-glass')}<input id="q" type="search" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="makan, manger…" data-en-ph="makan, to eat…" aria-label="Chercher un mot malais, français ou anglais" data-en-label="Search a Malay, French or English word"></div>
        <select id="cat" aria-label="Thème" data-en-label="Topic"></select></div>
      <div class="results-count" id="count" role="status"></div>
      <div class="char-list" id="list"></div>
    </aside>
    <section class="detail" id="detail" aria-live="polite"></section>
  </main>`,
  });
  add({
    file: 'quiz.html', nav: 'quiz.html', title: ['Quiz d’images pour apprendre le malais', 'Picture quiz to learn Malay words'], css: ['quiz.css'], js: ['srs.js', 'progress.js', 'confetti.js', 'quiz-core.js', 'quiz.js'],
    desc: ['Apprenez les mots malais par l’image, à l’oreille et à l’écrit. Chaque mot revient au bon moment.', 'Learn Malay vocabulary with pictures, by ear and in writing. Each word comes back when it is time to review it. Free, no account.'],
    body: () => `  <main class="quiz-main">
    <div class="hub" id="hub">${t('h1', 'Apprendre par l’image', 'Learn with pictures', 'class="hub-title"')}<p class="loading" data-en="Loading…">Chargement…</p></div>
    <section class="session" id="session" hidden aria-label="Séance" data-en-label="Session">
      <div class="session-top"><button type="button" class="btn icon" id="quit" aria-label="Quitter" data-en-label="Quit">${icon('xmark')}</button><div class="progress-track"><div class="progress-fill" id="fill"></div></div><div class="quiz-meta" id="meta"></div></div>
      <div class="quiz-stage" id="stage"></div>
      <div class="dock" id="dock"></div>
    </section>
  </main>`,
  });
  add({
    file: 'lessons.html', nav: 'lessons.html', title: [`Leçons de malais : ${stdLessons.length} dialogues avec audio`, `Malay lessons: ${stdLessons.length} dialogues with audio`], css: ['lessons.css'], js: ['progress.js', 'confetti.js', 'practice.js', 'lessons.js'],
    desc: [`${stdLessons.length} dialogues malais simples et ${lessons.length - stdLessons.length} dialogues en malais de Sarawak, avec audio, traduction, grammaire et exercices.`, `${stdLessons.length} easy Malay dialogues and ${lessons.length - stdLessons.length} in Sarawak Malay, with audio, English translation, grammar and exercises.`],
    body: root => `  <main class="lessons-main">
    <aside class="lesson-side">
      <div class="path-head"><div class="path-title"><b data-en="Conversation lessons">Leçons de conversation</b>
        <div class="seg lesson-levels" id="levels" role="group" aria-label="Niveau" data-en-label="Level"><button type="button" data-level="1" data-en="Level 1">Niveau 1</button><button type="button" data-level="2" data-en="Level 2">Niveau 2</button><button type="button" data-level="3">Sarawak</button></div></div>
        <div class="mastery"><div class="mastery-bar" role="presentation"><i id="pathFill"></i></div><span id="pathCount">&nbsp;</span></div></div>
      <select class="lesson-select" id="lessonSelect" aria-label="Leçon" data-en-label="Lesson"></select>
      <nav class="lesson-list" id="lessonList" aria-label="Leçons" data-en-label="Lessons"></nav>
    </aside>
    <section class="lesson-panel">
      <div class="lesson-head"><div class="lesson-cover" id="lessonCover" aria-hidden="true"></div>
        <div class="lesson-head-text"><h1 class="lesson-title" id="lessonTitle">…</h1><p class="lesson-sub" id="lessonSub"></p></div>
        <div class="lesson-tools" role="group" aria-label="Affichage" data-en-label="Display">
          <button class="tool-btn" id="btnTrans" type="button"><span class="switch"><i></i></span><span data-en="Translation">Traduction</span></button>
          <button class="tool-btn" id="btnSlow" type="button"><span class="switch"><i></i></span><span data-en="Slow">Lent</span></button></div>
        <p class="lesson-scene" id="lessonScene"></p></div>
      <p class="lesson-note" data-en="Tap any word to see what it means.">Touche un mot pour en voir le sens.</p>
      <div class="lesson-dialogue" id="dialogue"></div>
      <section class="lesson-grammar" id="grammar"></section>
      <div class="lesson-vocab" id="vocab"></div>
      <div class="lesson-dock"><button class="btn" id="btnPlay" type="button"></button><button class="btn primary" id="btnPractice" type="button">${icon('dumbbell')}<span data-en="Practise">S'exercer</span></button>
        <button class="btn" id="btnReview" type="button"></button><button class="btn" id="btnNext" type="button" hidden><span data-en="Next">Suivante</span>${icon('arrow-right')}</button></div>
    </section>
  </main>
  <nav class="read-more" aria-label="À lire" data-en-label="To read">
    <a class="read-card" href="${root}contes/index.html"><span class="read-hz" lang="ms" aria-hidden="true">cerita</span><span>${t('strong', 'Contes malais', 'Malay folk tales')}${t('span', 'Sang Kancil, Si Tanggang… racontés en malais facile', 'Sang Kancil, Si Tanggang… told in easy Malay')}</span></a>
    <a class="read-card" href="${root}sarawak.html"><span class="read-hz" lang="ms" aria-hidden="true">kamek</span><span>${t('strong', 'Malais de Sarawak', 'Sarawak Malay')}${t('span', 'Ce qui change à Kuching : les mots, les sons, les faux amis', 'What changes in Kuching: words, sounds, false friends')}</span></a>
    <a class="read-card" href="${root}textes/index.html"><span class="read-hz" lang="ms" aria-hidden="true">baca</span><span>${t('strong', 'Petits textes', 'Short texts')}${t('span', 'Des histoires de tous les jours, avec audio et questions', 'Everyday stories, with audio and questions')}</span></a>
  </nav>`,
  });

  // ---------------------------------------------------------------- sons
  const SOUNDS = [
    ['a…ə', 'Le « a » final', 'Final “a”', 'En fin de mot, le « a » s’affaiblit : on entend presque le « e » de « le ». Ailleurs, c’est un « a » franc.', 'At the end of a word, “a” weakens to the “a” of “sofa”. Elsewhere it is a clear “a”.', ['saya', 'nama', 'apa', 'baca'], /a$/],
    ['e = ə', 'Le « e » muet', 'The weak “e”', 'La plupart des « e » se disent comme dans « le », très courts.', 'Most “e”s sound like the “a” of “about”, and are very short.', ['enam', 'empat', 'besar', 'pergi'], /e/],
    ['e = é', 'Le « e » ouvert', 'The open “e”', 'Certains mots ont un vrai « é ». L’écriture ne le montre pas : dans les fiches, il est noté « é » dans la prononciation.', 'Some words have a full “e”, as in “bed”. Spelling does not show it: our word pages write it “é”.', ['meja', 'esok', 'merah', 'epal'], /e/],
    ['u', '« u » se dit « ou »', '“u” sounds like “oo”', 'Toujours « ou », jamais le « u » de « lune ».', 'Always “oo”, as in “food”.', ['susu', 'buku', 'satu', 'guru'], /u/g],
    ['c', '« c » se dit « tch »', '“c” sounds like “ch”', 'Comme dans « tchèque », devant toutes les voyelles.', 'As in “church”, before every vowel.', ['cawan', 'kucing', 'cantik', 'cuaca'], /c/g],
    ['j', '« j » se dit « dj »', '“j” as in “jam”', 'Comme dans « djembé ».', 'Just as in English.', ['jalan', 'hujan', 'meja', 'baju'], /j/],
    ['g', '« g » toujours dur', '“g” is always hard', 'Comme dans « gare », même devant e et i.', 'As in “go”, even before e and i.', ['gula', 'pergi', 'gigi', 'tiga'], /g/g],
    ['ng', '« ng » : un seul son', '“ng”: one sound', 'La fin de « parking », même au milieu d’un mot : bu-nga. Écrit « ngg », on entend en plus un vrai g : ting-gal.', 'As in “singer”, even inside a word: bu-nga. Spelt “ngg”, a hard g follows, as in “finger”: ting-gal.', ['orang', 'bunga', 'tinggal', 'minggu'], /ngg?/],
    ['ny', '« ny » se dit « gn »', '“ny” as in “canyon”', 'Comme dans « montagne ».', 'One sound, like the Spanish ñ.', ['banyak', 'nyamuk', 'nyanyi'], /ny/g],
    ['r', 'Le « r » roulé', 'The tapped “r”', 'Un petit battement de langue, comme en espagnol. En fin de mot, on ne l’entend presque plus.', 'A light tap of the tongue, as in Spanish. At the end of a word it almost disappears.', ['roti', 'rumah', 'besar', 'air'], /r/],
    ['…k', 'Le « k » final', 'Final “k”', 'La gorge se ferme et coupe la voyelle net, sans « k » audible.', 'The throat closes and cuts the vowel short; no “k” is released.', ['tidak', 'baik', 'masak', 'duduk'], /k$/],
    ['…h', 'Le « h » final', 'Final “h”', 'Un souffle après la voyelle. Il compte : il se dit toujours.', 'A breath after the vowel. It is always pronounced.', ['rumah', 'boleh', 'murah', 'putih'], /h$/],
    ['ai, au', 'Les voyelles glissées', 'Gliding vowels', 'En fin de mot, « ai » se dit « aï » et « au » se dit « ao », en une seule syllabe.', 'At the end of a word, “ai” is as in “Thai” and “au” as in “cow”, in one syllable.', ['sungai', 'pantai', 'pulau', 'hijau'], /(ai|au)$/],
  ];
  const need = id => { const w = byId.get(id); if (!w) throw new Error('mot absent de la liste : ' + id); return w; };
  const soundWord = (id, rx) => { const w = need(id); return `<button type="button" class="sound-word" data-play="w/${w.id}" data-ms="${esc(w.ms)}">${icon('volume-high')}<b lang="ms">${esc(w.ms).replace(rx, m => `<mark>${m}</mark>`)}</b>${t('span', w.fr.split(';')[0].trim(), w.en.split(';')[0].trim())}</button>`; };
  add({
    file: 'sons.html', nav: 'sons.html', title: ['Prononciation du malais : les sons, avec audio', 'Malay pronunciation: the sounds, with audio'], js: ['sounds-core.js', 'sounds.js'],
    desc: ['Les sons du malais qui surprennent un francophone ou un anglophone, avec des mots à écouter et un exercice d’oreille.', 'The Malay sounds that surprise English speakers, with words to listen to and an ear-training exercise.'],
    body: () => `  <main class="sounds">
    <section class="card">${t('h1', 'Les sons du malais', 'The sounds of Malay')}
      ${t('p', 'Bonne nouvelle : le malais n’a pas de tons, et il s’écrit presque comme il se prononce. Voici ce qui change. Écoute chaque mot, puis répète.', 'Good news: Malay has no tones, and it is spelt almost as it sounds. Here is what differs. Listen to each word, then repeat.')}
      <ul class="sound-list">${SOUNDS.map(([sign, fr, en, tfr, ten, ids, rx]) => `
        <li><span class="sound-sign">${sign}</span><div>${t('h2', fr, en)}${t('p', tfr, ten)}<div class="sound-words">${ids.map(i => soundWord(i, rx)).join('')}</div></div></li>`).join('')}
      </ul></section>
    <section class="card">${t('h2', 'Le rythme', 'Rhythm')}
      ${t('p', 'Chaque syllabe garde à peu près la même longueur. On appuie légèrement sur l’avant-dernière, sauf si elle contient un « e » muet : c’est alors la dernière qui ressort. En cas de doute, appuie peu : le sens n’en dépend jamais.', 'Every syllable has roughly the same length. The one before last is slightly stressed, unless it holds a weak “e”: then the last one stands out. When in doubt, stress little: meaning never depends on it.')}
      <div class="sound-words">${['makan', 'pisang', 'empat', 'selamat pagi'].map(ms => soundWord(standard.find(w => w.ms === ms).id, /(?!)/)).join('')}</div></section>
    <section class="card ear">${t('h2', 'Exerce ton oreille', 'Train your ear')}
      <button type="button" class="listen-btn" id="earPlay" aria-label="Écouter le mot" data-en-label="Listen to the word">${icon('volume-high')}</button>
      <div class="ear-choices" id="earChoices"></div>
      <p class="ear-out" id="earOut" role="status"></p>
      <button type="button" class="btn primary" id="earNext" hidden data-en="Next word">Mot suivant</button>
      <span class="results-count" id="earScore"></span></section>
  </main>`,
  });

  // ---------------------------------------------------------------- pages à lire
  const SEO = { css: ['seo.css'], js: ['read.js'] };
  const crumbs = (root, list) => (trail = list) && `<nav class="crumbs" aria-label="Fil d'Ariane" data-en-label="Breadcrumb"><a href="${root}index.html" data-en="Home">Accueil</a>${list.map(([href, fr, en]) => ` <span aria-hidden="true">›</span> ${href ? `<a href="${root}${href}" data-en="${esc(en)}">${esc(fr)}</a>` : t('span', fr, en)}`).join('')}</nav>`;
  const pager = (root, prev, next) => `<nav class="seo-pager" aria-label="Page suivante, précédente" data-en-label="Previous and next page"><span>${prev ? `<a href="${root}${prev[0]}">${icon('chevron-left')} <span lang="ms">${esc(prev[1])}</span></a>` : ''}</span><span>${next ? `<a href="${root}${next[0]}"><span lang="ms">${esc(next[1])}</span> ${icon('chevron-right')}</a>` : ''}</span></nav>`;
  const badge = n => t('span', ...levelText(n), 'class="level-badge"');
  const tools = `<div class="read-tools"><button type="button" class="chip" id="playAll"></button><button type="button" class="chip" id="btnSlow" aria-pressed="false" data-en="Slow">Lent</button><button type="button" class="chip" id="btnTr" aria-pressed="true" data-en="Translation">Traduction</button></div>`;
  const row = (e, who = '') => `<li class="ph"${who ? ` data-who="${who}"` : ''}>${say(e.a, e.ms)}<div><p class="hz" lang="ms">${seg(e.seg)}</p>${tr(e)}</div></li>`;
  const lexicon = ids => `<ul class="lex">${ids.map(id => byId.get(id)).map(w => `<li><a href="../mot/${w.id}.html" data-sheet="${w.id}" lang="ms">${esc(w.ms)}</a>${both({ fr: w.fr.split(';')[0], en: w.en.split(';')[0] })}</li>`).join('')}</ul>`;
  const used = e => e.seg.filter(s => s.w).map(s => s.w);
  const docHead = (d, root, sub) => `<div class="doc-head"><div><h1><span class="read-zh" lang="ms">${esc(d.title.ms)}</span>${both(d.title)}</h1><p>${both(sub)}</p><p>${badge(d.level)}</p></div>${pic(byId.get(d.cover), root)}</div>`;

  const shelf = { texte: ['textes', 'Petits textes', 'Short texts'], conte: ['contes', 'Contes malais', 'Malay folk tales'] };
  for (const [kind, [dir, fr, en]] of Object.entries(shelf)) {
    const all = texts.filter(x => x.kind === kind);
    all.forEach((d, i) => add({
      ...SEO, file: `${dir}/${d.id}.html`, title: [`${d.title.ms}${d.title.fr === d.title.ms ? '' : ` : ${d.title.fr}`}, ${kind} malais`, `${d.title.ms}${d.title.en === d.title.ms ? '' : `: ${d.title.en}`}, Malay ${kind === 'conte' ? 'folk tale' : 'text'}`],
      desc: [[d.summary.fr, `${kind === 'conte' ? 'Conte' : 'Texte'} en malais facile, avec audio, traduction et questions.`], [d.summary.en, `${kind === 'conte' ? 'Folk tale' : 'Text'} in easy Malay, with audio, translation and questions.`]],
      body: root => `  <main class="seo-main">${crumbs(root, [[`${dir}/index.html`, fr, en], ['', d.title.fr, d.title.en]])}
    <article class="card">${docHead(d, root, d.summary)}${tools}
      ${d.paragraphs.map(p => `<ul class="phrases">${p.map(e => row(e)).join('')}</ul>`).join('\n      ')}
      ${d.gloss.length ? `${t('h2', 'Mots de ce texte', 'Words of this text')}<ul class="lex">${d.gloss.map(g => `<li><b lang="ms">${esc(g.ms)}</b>${both(g)}</li>`).join('')}</ul>` : ''}</article>
    <section class="card read-questions">${t('h2', 'As-tu bien compris ?', 'Did you understand?')}<ol>${d.questions.map(({ q, a }) => `<li><p class="hz" lang="ms">${seg(q.seg)}</p>${tr(q)}<details><summary data-en="See the answer">Voir la réponse</summary><p class="hz" lang="ms">${seg(a.seg)}</p>${tr(a)}</details></li>`).join('')}</ol></section>
    <section class="card">${t('h2', 'Vocabulaire', 'Vocabulary')}${lexicon([...new Set(d.paragraphs.flat().flatMap(used))])}</section>
    ${pager(root, all[i - 1] && [`${dir}/${all[i - 1].id}.html`, all[i - 1].title.ms], all[i + 1] && [`${dir}/${all[i + 1].id}.html`, all[i + 1].title.ms])}
  </main>`,
    }));
    add({
      ...SEO, file: `${dir}/index.html`, title: [`${fr} en malais facile, avec audio`, `${en} in easy Malay, with audio`],
      desc: kind === 'conte' ? ['Les grands contes malais racontés avec des mots simples, avec audio et traduction.', 'The great Malay folk tales retold in simple words, with audio and English translation.'] : ['De courtes histoires en malais de base, avec audio, traduction et questions.', 'Short stories in basic Malay, with audio, English translation and questions.'],
      body: root => `  <main class="seo-main">${crumbs(root, [['', fr, en]])}
    <section class="card">${t('h1', fr, en)}${kind === 'conte' ? t('p', 'Les histoires que tous les enfants malaisiens connaissent, racontées ici avec nos mots et le vocabulaire des niveaux 1 et 2.', 'The stories every Malaysian child knows, retold in our own words with the vocabulary of levels 1 and 2.')
        : t('p', 'Des histoires de tous les jours, écrites avec les mots des niveaux 1 et 2. Touche un mot pour en voir le sens.', 'Everyday stories, written with the words of levels 1 and 2. Tap a word to see what it means.')}
      <ul class="doc-list">${all.map(d => `<li>${pic(byId.get(d.cover), root)}<div><a href="${d.id}.html"><b lang="ms">${esc(d.title.ms)}</b></a><p>${both(d.title)}</p><p class="meta">${both(d.summary)}</p><p class="meta">${badge(d.level)}</p></div></li>`).join('')}</ul></section></main>`,
    });
  }

  lessons.forEach((l, i) => add({
    ...SEO, file: `dialogues/${l.id}.html`, title: [`${l.title.fr} en malais${isSarawak(l) ? ' de Sarawak' : ''} : dialogue avec audio`, `${l.title.en} in ${isSarawak(l) ? 'Sarawak ' : ''}Malay: dialogue with audio`],
    desc: [[l.scene.fr, `Dialogue en malais${isSarawak(l) ? ' de Sarawak' : ''} avec audio, traduction et grammaire.`], [l.scene.en, `${isSarawak(l) ? 'Sarawak ' : ''}Malay dialogue with audio, translation and grammar.`]],
    body: root => `  <main class="seo-main">${crumbs(root, [['dialogues/index.html', 'Dialogues', 'Dialogues'], ['', l.title.fr, l.title.en]])}
    <article class="card">${docHead(l, root, l.scene)}${tools}<ul class="phrases talk">${l.lines.map(e => row(e, e.who)).join('')}</ul>
      <p><a class="btn primary" href="${root}lessons.html#${l.id}">${t('span', 'Faire les exercices de la leçon', 'Do the lesson’s exercises')}</a></p></article>
    <section class="card">${t('h2', 'Grammaire', 'Grammar')}${l.grammar.map(g => `<h3>${t('span', g.pattern.fr, g.pattern.en, 'class="gram-pattern"')}</h3><p><b>${both(g.title)}</b></p><p>${both(g.text)}</p>`).join('')}</section>
    <section class="card">${t('h2', 'Vocabulaire', 'Vocabulary')}${lexicon(l.words)}</section>
    ${pager(root, lessons[i - 1] && [`dialogues/${lessons[i - 1].id}.html`, lessons[i - 1].title.ms], lessons[i + 1] && [`dialogues/${lessons[i + 1].id}.html`, lessons[i + 1].title.ms])}</main>`,
  }));
  add({
    ...SEO, file: 'dialogues/index.html', title: ['Dialogues en malais avec audio et traduction', 'Malay dialogues with audio and translation'],
    desc: [`${lessons.length} dialogues de la vie courante, en malais standard et en malais de Sarawak, avec audio, traduction et vocabulaire.`, `${lessons.length} everyday dialogues in standard Malay and Sarawak Malay, with audio, English translation and vocabulary.`],
    body: root => `  <main class="seo-main">${crumbs(root, [['', 'Dialogues', 'Dialogues']])}<section class="card">${t('h1', 'Dialogues', 'Dialogues')}
      ${[1, 2, SARAWAK].map(n => `${n === SARAWAK ? t('h2', 'Malais de Sarawak', 'Sarawak Malay') : t('h2', ...levelText(n))}<ul class="doc-list">${lessons.filter(l => l.level === n).map(l => `<li>${pic(byId.get(l.cover), root)}<div><a href="${l.id}.html"><b lang="ms">${esc(l.title.ms)}</b></a><p>${both(l.title)}</p></div></li>`).join('')}</ul>`).join('')}</section></main>`,
  });

  // ---------------------------------------------------------------- grammaire
  const family = rx => words.flatMap(w => w.forms.filter(f => f.of && rx.test(f.of)).map(f => ({ w, f })));
  const AFFIXES = [
    ['meN-', /^meN- \+ [^+]+$/, 'Action faite par le sujet. Le N change selon la lettre qui suit : memb-, menc-, mend-, mengg- ; t, p, k et s disparaissent (tulis, menulis ; pakai, memakai). À l’oral, on emploie souvent le verbe nu.', 'Action done by the subject. The N changes with the next letter: memb-, menc-, mend-, mengg-; t, p, k and s drop out (tulis, menulis; pakai, memakai). In speech the bare verb is common.'],
    ['ber-', /^ber- \+ [^+]+$/, 'Action sans complément direct, ou « avoir » : berjalan (marcher), berwarna (avoir une couleur).', 'Action without a direct object, or “to have”: berjalan (to walk), berwarna (to be coloured).'],
    ['di-', /^di- \+ /, 'Le passif : l’action est subie. Pintu dibuka, la porte est ouverte. Attaché au verbe ; « di » séparé veut dire « à, dans ».', 'The passive: the action is undergone. Pintu dibuka, the door is opened. Joined to the verb; a separate “di” means “at, in”.'],
    ['-kan', /-kan$/, 'Fait porter l’action sur quelque chose : bersih (propre), membersihkan (nettoyer).', 'Makes the action bear on something: bersih (clean), membersihkan (to clean).'],
    ['ter-', /^ter- \+ /, 'Sans le vouloir, ou déjà fait : jatuh (tomber), terjatuh (tomber par accident).', 'Without meaning to, or already done: jatuh (to fall), terjatuh (to fall by accident).'],
    ['se-', /^se- \+ (?!ratus|belas|ribu)/, 'Un seul : seorang (une personne), secawan (une tasse), setahun (un an).', 'One: seorang (one person), secawan (one cup), setahun (one year).'],
  ];
  const seenPoint = stdLessons.flatMap(l => l.grammar.map(g => ({ g, l })));
  add({
    ...SEO, file: 'grammaire/index.html', title: ['Grammaire malaise de base, avec exemples et audio', 'Basic Malay grammar, with examples and audio'],
    desc: ['La grammaire malaise par l’exemple : affixes, ordre des mots, négation, temps, classificateurs.', 'Malay grammar by example: affixes, word order, negation, time words and classifiers, each with audio.'],
    body: root => `  <main class="seo-main">${crumbs(root, [['', 'Grammaire', 'Grammar']])}
    <section class="card">${t('h1', 'La grammaire malaise', 'Malay grammar')}
      ${t('p', 'Le malais ne conjugue pas, n’accorde pas et n’a ni genre ni article. Ce qu’il faut apprendre, c’est l’ordre des mots, quelques petits mots de temps, et les familles de mots.', 'Malay has no conjugation, no agreement, no gender and no articles. What you do need is word order, a few little time words, and word families.')}
      <ul class="gram-list"><li><a href="#affixes" data-en="Word families (affixes)">Les familles de mots (affixes)</a></li>${seenPoint.map(({ g }, i) => `<li><a href="#p${i}">${both(g.title)}</a> ${t('small', g.pattern.fr, g.pattern.en)}</li>`).join('')}</ul>
      <p><a class="more" href="${root}sarawak.html">${t('span', 'Et en malais de Sarawak ?', 'What about Sarawak Malay?')}</a></p></section>
    <section class="card" id="affixes">${t('h2', 'Les familles de mots', 'Word families')}${t('p', 'Un mot simple en donne d’autres quand on lui ajoute un morceau devant ou derrière. Savoir reconnaître la racine, c’est deviner la moitié du vocabulaire.', 'A simple word yields others when you add a piece before or after it. Spot the root and you can guess half the vocabulary.')}
      <table class="affix"><tbody>${AFFIXES.map(([a, rx, fr, en]) => { const ex = family(rx).slice(0, 4); if (!ex.length) throw new Error('affixe sans exemple : ' + a); return `<tr><th scope="row">${a}</th><td>${both({ fr, en })}<br><small lang="ms">${ex.map(({ w, f }) => `<a href="${root}mot/${w.id}.html" data-sheet="${w.id}">${esc(w.ms)}</a> → <b>${esc(f.ms)}</b>`).join(' · ')}</small></td></tr>`; }).join('')}</tbody></table></section>
    ${seenPoint.map(({ g, l }, i) => { const e = l.lines[g.line]; return `<section class="card gram-point" id="p${i}"><h2>${both(g.title)}</h2>${t('p', g.pattern.fr, g.pattern.en, 'class="gram-pattern"')}<p>${both(g.text)}</p><ul class="phrases">${row(e)}</ul>
      <p class="from"><a href="${root}lessons.html#${l.id}">${both({ fr: `Leçon : ${l.title.fr}`, en: `Lesson: ${l.title.en}` })}</a></p></section>`; }).join('\n    ')}
  </main>`,
  });

  // ---------------------------------------------------------------- listes et fiches de mots
  for (const n of [1, 2]) {
    const list = words.filter(w => w.level === n), cats = [...new Set(list.map(w => w.cat))];
    add({
      ...SEO, file: `vocabulaire-${n}.html`, title: [`Vocabulaire malais niveau ${n} : ${list.length} mots`, `Malay vocabulary, level ${n}: ${list.length} words`],
      desc: [`Les ${list.length} mots malais du niveau ${n}, par thème, avec prononciation, français et anglais.`, `The ${list.length} Malay words of level ${n}, sorted by topic, with pronunciation and English meaning.`],
      body: root => `  <main class="seo-main">${crumbs(root, [['', `Vocabulaire, niveau ${n}`, `Vocabulary, level ${n}`]])}
    <section class="card">${t('h1', `Vocabulaire malais, niveau ${n}`, `Malay vocabulary, level ${n}`)}${t('p', `${list.length} mots, rangés par thème.`, `${list.length} words, sorted by topic.`)}
      <p><a class="btn primary" href="quiz.html">${t('span', 'Les apprendre avec le quiz', 'Learn them with the quiz')}</a></p>
      ${cats.map(c => `${t('h2', CATS[c].fr, CATS[c].en)}<div class="seo-table-wrap"><table class="seo-table"><thead><tr>${t('th', 'Malais', 'Malay', 'scope="col"')}${t('th', 'Prononciation', 'Pronunciation', 'scope="col"')}<th scope="col">Français</th><th scope="col">English</th></tr></thead>
        <tbody>${list.filter(w => w.cat === c).map(w => `<tr><th scope="row"><a href="mot/${w.id}.html" lang="ms">${esc(w.ms)}</a></th><td class="py">${esc(w.say)}</td><td lang="fr">${esc(w.fr)}</td><td lang="en">${esc(w.en)}</td></tr>`).join('')}</tbody></table></div>`).join('\n      ')}</section></main>`,
    });
  }
  words.forEach((w, i) => add({
    ...SEO, file: `mot/${w.id}.html`, title: [`${w.ms} : ${w.fr.split(';')[0].replace(/\s*\([^)]*\)$/, '').trim()} en malais${isSarawak(w) ? ' de Sarawak' : ''}`, `${w.ms}: ${w.en.split(';')[0].replace(/\s*\([^)]*\)$/, '').trim()} in ${isSarawak(w) ? 'Sarawak ' : ''}Malay`],
    desc: [[`${w.ms} (${w.say}) : ${w.fr}.`, 'Prononciation avec audio, image et phrases d’exemple.'], [`${w.ms} (${w.say}): ${w.en}.`, `${isSarawak(w) ? `Standard Malay: ${w.std}. ` : ''}Pronunciation with audio, picture and example sentences.`]],
    body: root => `  <main class="seo-main">${crumbs(root, [...(isSarawak(w) ? [['sarawak.html', 'Malais de Sarawak', 'Sarawak Malay']] : [[vocabPage(w.level), ...levelText(w.level)]]), ['', w.ms, w.ms]])}
    <article class="card"><div class="seo-head"><div><h1><span class="seo-hanzi" lang="ms">${esc(w.ms)}</span></h1><p class="seo-pinyin">${esc(w.say)} ${say('w/' + w.id, w.ms)}</p><p>${both(w)}</p>
        <p class="seo-badges">${badge(w.level)} ${t('span', ...POS[w.pos], 'class="pos-badge"')}</p></div>${pic(w, root, 'seo-picture')}</div>
      ${w.forms.length || w.clf || w.std ? `<dl class="seo-facts">${w.std ? `${t('dt', 'En malais standard', 'In standard Malay')}<dd lang="ms">${esc(w.std)}</dd>` : ''}${w.forms.map(f => `<dt>${f.of ? esc(f.of) : t('span', 'aussi', 'also')}</dt><dd lang="ms">${esc(f.ms)}</dd>`).join('')}${w.clf ? `${t('dt', 'Se compte avec', 'Counted with')}<dd lang="ms">${esc(w.clf)}</dd>` : ''}</dl>` : ''}
      ${w.note ? `<p>${both(w.note)}</p>` : ''}
      ${t('h2', 'Exemples', 'Examples')}<ul class="phrases">${w.ex.map(e => `<li class="ph">${say(e.a, e.ms)}<div><p class="hz" lang="ms">${seg(e.seg, w.id)}</p>${tr(e)}</div></li>`).join('')}</ul>
      <p><a class="btn" href="${root}app.html#${w.id}">${t('span', 'Ouvrir dans le dictionnaire', 'Open in the dictionary')}</a></p></article>
    ${pager(root, words[i - 1] && [`mot/${words[i - 1].id}.html`, words[i - 1].ms], words[i + 1] && [`mot/${words[i + 1].id}.html`, words[i + 1].ms])}</main>`,
  }));

  sarawakPages({ add, SEO, words, lessons, byId, t, esc, icon, crumbs, both, pic, say, config, CATS });

  out.set('index.html', home('fr'));
  out.set('en/index.html', home('en'));
  return out;

  // ---------------------------------------------------------------- accueil
  function home(lang) {
    const files = lang === 'en' ? '../' : '';
    const pasar = lessons.find(l => l.id === 'di-pasar'), demo = [pasar.lines[4], pasar.lines[5]];
    const card = (d, dir) => `<a class="text-card" href="${dir}/${d.id}.html">${pic(byId.get(d.cover), '')}${t('span', `Niveau ${d.level}`, `Level ${d.level}`, 'class="text-level"')}<b lang="ms">${esc(d.title.ms)}</b>${t('strong', d.title.fr, d.title.en)}${t('span', d.summary.fr, d.summary.en)}</a>`;
    const kinds = k => texts.filter(x => x.kind === k), feature = (visual, fr, en, tfr, ten, href, lfr, len) => `<article class="feature">${visual}<div class="feature-text">${t('h3', fr, en)}${t('p', tfr, ten)}<a class="more" href="${href}" data-en="${esc(len)}">${esc(lfr)}</a></div></article>`;
    const tries = ['anjing', 'teh', 'kucing', 'susu'].map(need), withPic = standard.filter(w => w.pic).length;
    const faq = [
      ['Est-ce vraiment gratuit, sans publicité et sans traçage ?', 'Is it really free, with no ads and no tracking?', 'Oui. Il n’y a ni version payante, ni publicité, ni compte, ni cookie, ni mesure d’audience. Votre progression reste dans votre navigateur. Si vous activez le rappel quotidien (la cloche en haut à droite), le serveur garde uniquement de quoi vous l’envoyer.', 'Yes. There is no paid version, no advertising, no account, no cookie and no analytics. Your progress stays in your browser. If you turn on the daily reminder (the bell at the top right), the server keeps only what it needs to send it.'],
      ['Malais ou indonésien ?', 'Malay or Indonesian?', 'Le site enseigne le malais de Malaisie (bahasa Melayu). L’indonésien en est très proche : la grammaire de base et beaucoup de mots sont les mêmes, mais le vocabulaire courant diffère souvent, par exemple « kereta » : une voiture en Malaisie, un train en Indonésie.', 'This site teaches Malaysian Malay (bahasa Melayu). Indonesian is very close: basic grammar and many words are shared, but everyday vocabulary often differs. “Kereta”, for example, is a car in Malaysia and a train in Indonesia.'],
      ['À quoi correspondent les deux niveaux ?', 'What do the two levels mean?', `Le niveau 1 (${count(1)} mots) permet de se présenter, de commander et de demander son chemin. Le niveau 2 (${count(2)} mots) ajoute la maison, la ville, les loisirs et le récit au passé. Ce sont nos propres listes : elles ne suivent aucun examen officiel.`, `Level 1 (${count(1)} words) lets you introduce yourself, order food and ask the way. Level 2 (${count(2)} words) adds home, town, leisure and telling a story. These are our own lists: they follow no official exam.`],
      ['Et le malais de Sarawak ?', 'What about Sarawak Malay?', `Le parcours « Sarawak » enseigne le parler de Kuching : ${count(SARAWAK)} mots, ${lessons.length - stdLessons.length} dialogues et une page qui explique ce qui change. Il est séparé des niveaux 1 et 2 : une question du quiz ne mélange jamais les deux.`, `The “Sarawak” track teaches the speech of Kuching: ${count(SARAWAK)} words, ${lessons.length - stdLessons.length} dialogues and a page explaining what changes. It is kept apart from levels 1 and 2: a quiz question never mixes the two.`],
      ['Le malais est-il difficile ?', 'Is Malay hard?', 'Il s’écrit en alphabet latin, sans tons, sans conjugaison, sans genre et sans pluriel obligatoire. On fait vite des phrases justes ; ce qui demande du temps, c’est le vocabulaire, d’où les images et les révisions.', 'It uses the Latin alphabet, with no tones, no conjugation, no gender and no compulsory plural. You soon make correct sentences; what takes time is vocabulary, hence the pictures and the reviews.'],
      ['Peut-on utiliser l’application hors ligne ?', 'Does it work offline?', 'Oui, pour ce que vous avez déjà ouvert : les pages et les sons consultés restent disponibles sans connexion. Vous pouvez aussi installer l’application sur l’écran d’accueil de votre téléphone.', 'Yes, for whatever you have already opened: visited pages and sounds stay available without a connection. You can also install the app on your phone’s home screen.'],
      ['D’où viennent les voix ?', 'Where do the voices come from?', 'Ce sont des voix de synthèse malaises, une femme et un homme, enregistrées à l’avance. Pour le malais de Sarawak, il n’existe pas de voix de synthèse : nous employons des voix indonésiennes, plus proches de ses sons, mais ce n’est qu’une approximation.', 'They are synthetic Malay voices, a woman and a man, recorded in advance. There is no synthetic voice for Sarawak Malay: we use Indonesian voices, which are closer to its sounds, but this is only an approximation.'],
    ];
    const steps = [
      ['Commencez par le niveau 1', 'Start with level 1', `Apprenez les ${count(1)} premiers mots par l’image, avec le quiz. L’objectif proposé est de dix réponses par jour.`, `Learn the first ${count(1)} words with pictures, in the quiz. The suggested goal is ten answers a day.`],
      ['Écoutez et répétez', 'Listen and repeat', 'Écoutez chaque mot, lentement si besoin, puis enregistrez-vous et comparez.', 'Listen to each word, slowly if you like, then record yourself and compare.'],
      ['Suivez les dialogues', 'Follow the dialogues', 'Les leçons replacent les mots dans une situation, avec la grammaire utile et des exercices.', 'Lessons put the words in context, with the grammar you need and exercises.'],
      ['Revenez chaque jour', 'Come back every day', 'Le quiz vous repropose chaque mot au moment de le réviser.', 'The quiz brings each word back when it is time to review it.'],
    ];
    const title = lang === 'en' ? 'Learn Malay free, with pictures and audio | ' + config.name : `${config.name} : apprendre le malais librement`;
    const desc = lang === 'en' ? `Learn basic Malay, free and with no ads: ${standard.length} words with pictures, ${stdLessons.length} dialogues with audio, folk tales and exercises. With a Sarawak Malay track.` : `Apprenez le malais de base, gratuitement et sans publicité : ${standard.length} mots en images, ${stdLessons.length} dialogues avec audio, des contes, et le malais de Sarawak.`;
    const html = `
<body>
<header class="masthead"><div class="brand-title">${LOGO}<span lang="ms">${esc(config.name)}</span></div>${langSwitch}</header>
<main id="main">
  <section class="intro">
    <div class="intro-text">
      ${t('h1', 'Apprendre le malais librement', 'Learn Malay freely', 'class="tagline"')}
      <ul class="promise">${t('li', 'Entièrement gratuit', 'Completely free')}${t('li', 'Sans publicité', 'No ads')}${t('li', 'Sans traçage', 'No tracking')}</ul>
      ${t('p', `Des images et des animations pour retenir les ${standard.length} mots de base, des dialogues à écouter pour les employer, et des contes malais à lire dès le niveau 2.`, `Pictures and animations to remember the ${standard.length} basic words, dialogues to hear them in use, and Malay folk tales to read from level 2.`, 'class="lead"')}
      <a href="quiz.html" class="cta-btn" data-en="Start learning">Commencer à apprendre</a>
      <div class="cta-row"><a href="lessons.html" class="cta-btn cta-secondary" data-en="Lessons">Leçons</a><a href="app.html" class="cta-btn cta-secondary" data-en="Dictionary">Dictionnaire</a></div>
    </div>
    <div class="demo">
      ${t('p', 'Dans la leçon « Au marché »', 'From the lesson “At the market”', 'class="demo-title"')}
      <ul class="words">${['epal', 'beli', 'mahal'].map(need).map(w => `<li>${pic(w, '', '')}<b lang="ms">${esc(w.ms)}</b><span>${esc(w.say)}</span>${t('em', w.fr.split(';')[0], w.en.split(';')[0])}</li>`).join('')}</ul>
      <ol class="lines">${demo.map((e, i) => `<li class="line line-${i ? 'b' : 'a'}"><div class="bubble"><p class="line-zh" lang="ms">${esc(e.ms)}</p>${t('p', e.fr, e.en, 'class="line-tr"')}</div>
        <button type="button" class="play" data-play="${e.a}" data-ms="${esc(e.ms)}" aria-label="Écouter la réplique" data-en-label="Listen to the line"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg></button></li>`).join('')}</ol>
    </div>
  </section>
  <div class="content">
    <section class="section">${t('h2', 'Ce que vous pouvez faire ici', 'What you can do here')}
      <div class="features">
        <article class="feature feature-try"><div class="feature-text">${t('h3', 'Apprenez par l’image', 'Learn with pictures')}
            ${t('p', `${withPic} mots ont leur illustration ou leur animation. Vous découvrez le mot, puis vous le retrouvez en image, à l’oreille et à l’écrit. Essayez :`, `${withPic} words have their own picture or animation. You discover the word, then find it again by picture, by ear and in writing. Try it:`)}</div>
          <div class="try" id="try"><p class="try-q"><span class="try-word"><b lang="ms">kucing</b> <span>${esc(need('kucing').say)}</span></span>${t('span', 'Quelle image correspond à ce mot ?', 'Which picture matches this word?')}</p>
            <div class="try-pics">${tries.map(w => `<button type="button" data-ok="${+(w.id === 'kucing')}" data-id="${w.id}" data-ms="${esc(w.ms)}" data-fr="${esc(w.fr.split(';')[0])}" data-en-w="${esc(w.en.split(';')[0])}" aria-label="${esc(w.fr.split(';')[0])}" data-en-label="${esc(w.en.split(';')[0])}">${pic(w, '', '')}</button>`).join('')}</div>
            <p class="try-out" id="tryOut" role="status"></p><a class="more" href="quiz.html" data-en="Go on with the quiz">Continuer avec le quiz</a></div></article>
        ${feature(`<div class="visual syll" aria-hidden="true">${need('kereta').say.split('·').map(s => `<span${/ə/.test(s) ? ' class="mute"' : ''}>${s}</span>`).join('')}</div>`, 'Prononcez juste', 'Get the sounds right', 'Le « e » s’écrit d’une seule façon mais se dit de deux. Chaque mot est découpé en syllabes, avec le vrai son noté, à écouter puis à répéter.', '“E” is written one way but said two. Every word is split into syllables with its real sound, to hear and repeat.', 'sons.html', 'Découvrir les sons', 'Discover the sounds')}
        ${feature('<div class="visual fam" aria-hidden="true"><p>tulis <small data-en="write">écrire</small></p><p><mark>men</mark>ulis</p><p>bersih <small data-en="clean">propre</small></p><p><mark>mem</mark>bersih<mark>kan</mark></p></div>', 'Reconnaissez les familles de mots', 'Spot word families', 'Le malais fabrique ses mots en ajoutant un morceau devant ou derrière. Les fiches et la page de grammaire vous montrent comment.', 'Malay builds words by adding a piece before or after. Word pages and the grammar page show you how.', 'grammaire/index.html', 'Voir la grammaire', 'See the grammar')}
        ${feature('<div class="visual rule"><p lang="ms">Tandas <mark>di mana</mark>?</p><p class="rule-how" data-en="Where are the toilets?">Où sont les toilettes ?</p></div>', 'Suivez un dialogue', 'Follow a dialogue', `${stdLessons.length} dialogues écrits avec les seuls mots de leur niveau. Chacun a son audio, sa traduction, sa grammaire et ses exercices. Touchez un mot pour en voir le sens.`, `${stdLessons.length} dialogues written only with words of their level. Each has audio, a translation, grammar and exercises. Tap a word to see what it means.`, 'lessons.html', 'Voir les leçons', 'See the lessons')}
        ${feature(`<div class="visual search" aria-hidden="true"><p class="search-field"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>pisang</p><p class="search-hit"><b>pisang</b><span>${esc(need('pisang').say)}<br><span data-en="banana">banane</span></span><i data-en="Level 1">Niveau 1</i></p></div>`, 'Cherchez un mot', 'Look up a word', 'En malais, en français ou en anglais. La fiche donne le sens, les formes, le classificateur et des phrases à écouter.', 'In Malay, French or English. The entry gives the meaning, the forms, the classifier and sentences to listen to.', 'app.html', 'Ouvrir le dictionnaire', 'Open the dictionary')}
      </div></section>
    <section class="section" id="sarawak">${t('h2', 'Vous partez à Kuching ? Apprenez le malais de Sarawak', 'Off to Kuching? Learn Sarawak Malay')}
      ${t('p', 'À Sarawak, sur l’île de Bornéo, « je » se dit kamek, « ici » sitok et « non » sik. Un parcours à part vous l’enseigne, avec ses propres mots, dialogues et exercices.', 'In Sarawak, on the island of Borneo, “I” is kamek, “here” is sitok and “no” is sik. A track of its own teaches it, with its own words, dialogues and exercises.')}
      <div class="text-cards">${lessons.filter(isSarawak).slice(0, 4).map(l => `<a class="text-card" href="dialogues/${l.id}.html">${pic(byId.get(l.cover), '')}${t('span', 'Sarawak', 'Sarawak', 'class="text-level"')}<b lang="ms">${esc(l.title.ms)}</b>${t('strong', l.title.fr, l.title.en)}${t('span', l.scene.fr, l.scene.en)}</a>`).join('')}</div><a class="more" href="sarawak.html" data-en="Discover Sarawak Malay">Découvrir le malais de Sarawak</a></section>
    <section class="section">${t('h2', 'Les contes que tous les Malaisiens connaissent', 'The tales every Malaysian knows')}
      ${t('p', 'Le chevrotain qui trompe les crocodiles, le fils changé en pierre, l’enfant plus malin que le roi : racontés avec les mots des niveaux 1 et 2.', 'The mouse-deer who tricks the crocodiles, the son turned to stone, the boy cleverer than the king: retold with the words of levels 1 and 2.')}
      <div class="text-cards">${kinds('conte').slice(0, 4).map(d => card(d, 'contes')).join('')}</div><a class="more" href="contes/index.html" data-en="See all the tales">Voir tous les contes</a></section>
    <section class="section">${t('h2', 'De courtes histoires à votre niveau', 'Short stories at your level')}
      ${t('p', 'Avec audio, traduction de chaque phrase et questions de compréhension. Masquez la traduction dès que vous pouvez vous en passer.', 'With audio, a translation of every sentence and comprehension questions. Hide the translation as soon as you can do without it.')}
      <div class="text-cards">${kinds('texte').slice(0, 4).map(d => card(d, 'textes')).join('')}</div><a class="more" href="textes/index.html" data-en="See all the texts">Voir tous les textes</a></section>
    <section class="section">${t('h2', 'Le vocabulaire, niveau par niveau', 'Vocabulary, level by level')}
      <nav class="level-links" aria-label="Vocabulaire" data-en-label="Vocabulary">${[1, 2, SARAWAK].map(n => `<a class="level-link" href="${vocabPage(n)}">${t('b', ...levelText(n))}${t('span', `${count(n)} mots`, `${count(n)} words`)}</a>`).join('')}</nav></section>
    <section class="section">${t('h2', 'Apprendre le malais pas à pas', 'Learning Malay step by step')}<ol class="steps">${steps.map(([a, b, c, d]) => `<li>${t('h3', a, b)}${t('p', c, d)}</li>`).join('')}</ol></section>
    <section class="section">${t('h2', 'Avant de commencer', 'Before you start')}<div class="faq">${faq.map(([a, b, c, d]) => `<details class="faq-item">${t('summary', a, b)}${t('p', c, d)}</details>`).join('')}</div></section>
    <section class="section">${t('h2', 'Un projet signé intarynx', 'A project by intarynx')}
      <p data-en-html="${esc(`This site is developed by <a href="${config.authorUrl}" target="_blank" rel="noopener">${config.author}</a>, on the model of <a href="https://www.xuehanyu.org" target="_blank" rel="noopener">xuehanyu.org</a>, its site for learning Chinese.`)}">Ce site est développé par <a href="${config.authorUrl}" target="_blank" rel="noopener">${config.author}</a>, sur le modèle de <a href="https://www.xuehanyu.org" target="_blank" rel="noopener">xuehanyu.org</a>, son site pour apprendre le chinois.</p></section>
    <section class="end">${t('h2', `Commencez par les ${count(1)} mots du niveau 1`, `Start with the ${count(1)} words of level 1`)}${t('p', 'Une séance présente cinq mots nouveaux et vous les fait réviser aussitôt.', 'A session introduces five new words and has you review them straight away.')}<a href="quiz.html" class="cta-btn" data-en="Start learning">Commencer à apprendre</a></section>
  </div>
</main>
<footer>${footLinks('', 'index.html', lang)}<p>${t('span', 'Entièrement gratuit · sans publicité · sans traçage', 'Completely free · no ads · no tracking')}</p>© ${esc(config.name)}, ${t('span', 'un projet', 'a project by')} <a href="${config.authorUrl}" target="_blank" rel="noopener">${esc(config.author)}</a></footer>
`;
    return `${head({ lang, root: files, file: 'index.html', title, desc, css: ['index.css', 'remind.css'] })}${lang === 'en' ? toEnglish(html, 'index.html') : html}${scripts(files, [...SCENES, 'core.js', ...withBell(['index.js'])])}
</body>
</html>
`;
  }
}
