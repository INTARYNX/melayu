// Les deux pages du parcours « Malais de Sarawak » : le guide (sarawak.html) et la liste des mots (vocabulaire-sarawak.html).
import { isSarawak } from './lib.mjs';

const SOURCES = [
  ['https://en.wiktionary.org/wiki/Category:Sarawak_Malay_lemmas', 'Wiktionary, “Sarawak Malay”', 'les mots, leur sens et leur prononciation', 'words, meanings and pronunciation'],
  ['https://en.wikipedia.org/wiki/Sarawak_Malay', 'Wikipedia (English), “Sarawak Malay”', 'les sons et les pronoms', 'sounds and pronouns'],
  ['https://ms.wikipedia.org/wiki/Bahasa_Melayu_Sarawak', 'Wikipedia (bahasa Melayu)', 'les différences avec le malais standard', 'differences from standard Malay'],
  ['https://www.lalamove.com/en-my/blog/sarawak-phrases-you-can-use-in-daily-life', 'Lalamove Malaysia', 'les phrases de tous les jours', 'everyday phrases'],
];

export function sarawakPages({ add, SEO, words, lessons, t, esc, icon, crumbs, both, pic, say, byId, config, CATS }) {
  const list = words.filter(isSarawak), talks = lessons.filter(isSarawak);
  const need = ms => { const w = list.find(x => x.ms === ms); if (!w) throw new Error('mot de Sarawak absent : ' + ms); return w; };
  const short = w => both({ fr: w.fr.split(';')[0].trim(), en: w.en.split(';')[0].trim() });
  const link = w => `<a href="mot/${w.id}.html" data-sheet="${w.id}" lang="ms">${esc(w.ms)}</a>`;
  const line = w => `<tr><th scope="row">${link(w)}</th><td>${say('w/' + w.id, w.ms)}</td><td class="py">${esc(w.say)}</td><td lang="ms">${esc(w.std)}</td><td>${short(w)}</td></tr>`;
  const table = ws => `<div class="seo-table-wrap"><table class="seo-table swk"><thead><tr>${t('th', 'Sarawak', 'Sarawak', 'scope="col"')}${t('th', 'Son', 'Sound', 'scope="col"')}${t('th', 'Se dit', 'Said', 'scope="col"')}${t('th', 'Malais standard', 'Standard Malay', 'scope="col"')}${t('th', 'Sens', 'Meaning', 'scope="col"')}</tr></thead>
        <tbody>${ws.map(line).join('')}</tbody></table></div>`;
  const pair = ms => { const w = need(ms); return `<button type="button" class="sound-word" data-play="w/${w.id}" data-ms="${esc(w.ms)}">${icon('volume-high')}<b lang="ms">${esc(w.ms)}</b><span lang="ms">${esc(w.std)}</span></button>`; };

  const FIRST = ['kamek', 'kitak', 'aok', 'sik', 'sikda', 'tok', 'ya', 'sitok', 'sinun', 'sine', 'maok', 'polah', 'gilak', 'jak', 'juak', 'lan'];
  const SOUNDS = [
    ['Un coup de glotte à la fin', 'A catch in the throat at the end', 'Beaucoup de mots terminés par une voyelle prennent un « k » qu’on n’entend pas comme un k : la voix est coupée net. C’est le signe ʔ de nos prononciations.', 'Many words ending in a vowel take a “k” that is not heard as a k: the voice is cut short. It is the ʔ sign in our pronunciations.', ['duak', 'limak', 'lamak', 'nasik']],
    ['« ai » devient « é » ou « i », « au » devient « o »', '“ai” becomes “é” or “i”, “au” becomes “o”', 'Les voyelles glissées de fin de mot se simplifient.', 'The gliding vowels at the end of words become simple ones.', ['kedei', 'pande', 'rami', 'pulo']],
    ['Le « a » final reste un vrai « a »', 'Final “a” stays a real “a”', 'À Kuching, sapa se dit « sapa », et non « sape » comme à Kuala Lumpur.', 'In Kuching, sapa ends in a clear “a”, not in the weak sound heard in Kuala Lumpur.', ['sapa', 'tiga', 'berapa', 'mena']],
    ['Le « h » du début tombe', 'Initial “h” drops', 'Le « h » de fin de mot, lui, se prononce.', 'The “h” at the end of a word is pronounced.', ['ujan', 'idong', 'ijo']],
    ['« -ing » devient « -in »', '“-ing” becomes “-in”', 'Et « u » devient souvent « o » dans la dernière syllabe : gunong, burong, telor.', 'And “u” often becomes “o” in the last syllable: gunong, burong, telor.', ['kunin', 'gurin', 'gunong', 'burong']],
    ['Le « r » vient de la gorge', 'The “r” comes from the throat', 'Il ressemble au r français, pas au r roulé. En fin de mot, il disparaît presque. Nos voix de synthèse, elles, le roulent : ne les imite pas sur ce point.', 'It resembles the French r, not a rolled one. At the end of a word it almost vanishes. Our synthetic voices do roll it: do not copy them on this point.', ['urang', 'marek', 'berapa', 'mirah']],
  ];
  const FRIENDS = ['ya', 'kelakar', 'tangga', 'tetak', 'tikam', 'nyaman', 'lawa'];
  const GRAMMAR = talks.flatMap(l => l.grammar.map(g => ({ g, l })));

  add({
    ...SEO, file: 'sarawak.html', title: ['Malais de Sarawak (Kuching) : mots, sons et dialogues', 'Learn Sarawak Malay (Kuching): words, sounds, dialogues'],
    desc: [`Apprendre le malais de Sarawak, le parler de Kuching : ${list.length} mots avec leur équivalent en malais standard, ${talks.length} dialogues, les sons et les faux amis.`, `Learn Sarawak Malay, the speech of Kuching: ${list.length} words with their standard Malay equivalent, ${talks.length} dialogues with audio, sounds and false friends.`],
    body: root => `  <main class="seo-main">${crumbs(root, [['', 'Malais de Sarawak', 'Sarawak Malay']])}
    <section class="card">${t('h1', 'Le malais de Sarawak', 'Sarawak Malay')}
      ${t('p', 'C’est la langue de tous les jours à Kuching et dans une grande partie de Sarawak, sur l’île de Bornéo. Les gens l’appellent kelakar Sarawak, « le parler de Sarawak ». Un Malaisien de Kuala Lumpur ne le comprend pas toujours : les mots les plus courants changent.', 'It is the everyday language of Kuching and much of Sarawak, on the island of Borneo. People call it kelakar Sarawak, “Sarawak talk”. A Malaysian from Kuala Lumpur does not always understand it: the most common words differ.')}
      ${t('p', 'Le malais standard reste compris partout, et sert à l’école, dans l’administration et à l’écrit. Tu peux commencer directement par Sarawak ; les niveaux 1 et 2 te donneront ensuite le reste du vocabulaire, car la plupart des mots sont communs.', 'Standard Malay is still understood everywhere, and is used at school, in offices and in writing. You can start straight with Sarawak; levels 1 and 2 will then give you the rest of the vocabulary, as most words are shared.')}
      <p class="swk-go"><a class="btn primary" href="lessons.html#${talks[0].id}">${t('span', `Suivre les ${talks.length} dialogues`, `Follow the ${talks.length} dialogues`)}</a> <a class="btn" href="quiz.html?niveau=sarawak">${t('span', `Apprendre les ${list.length} mots`, `Learn the ${list.length} words`)}</a></p></section>
    <section class="card">${t('h2', 'Les mots à savoir en premier', 'The first words to know')}
      ${t('p', 'Avec ces mots, on se fait déjà comprendre, et surtout on suit la conversation.', 'With these words you can already make yourself understood and, above all, follow the conversation.')}
      ${table(FIRST.map(need))}
      ${t('p', 'Kamek et kitak sont polis et conviennent avec tout le monde. Entre amis proches, tu entendras aussi aku et kau : attends qu’on te les propose.', 'Kamek and kitak are polite and work with everyone. Between close friends you will also hear aku and kau: wait until others use them with you.')}</section>
    <section class="card sounds">${t('h2', 'Les sons', 'The sounds')}
      ${t('p', 'Chaque mot est montré avec son équivalent standard. Une fois ces règles en tête, tu devines beaucoup de mots.', 'Each word is shown with its standard equivalent. Once you know these rules, you can guess many words.')}
      <ul class="swk-sounds">${SOUNDS.map(([fr, en, tfr, ten, ids]) => `<li>${t('h3', fr, en)}${t('p', tfr, ten)}<div class="sound-words">${ids.map(pair).join('')}</div></li>`).join('')}</ul></section>
    <section class="card">${t('h2', 'Les faux amis', 'False friends')}
      ${t('p', 'Ces mots existent en malais standard ou à Kuala Lumpur, avec un autre sens.', 'These words exist in standard Malay or in Kuala Lumpur, with another meaning.')}
      <dl class="swk-friends">${FRIENDS.map(need).map(w => `<dt>${link(w)} ${say('w/' + w.id, w.ms)}</dt><dd>${short(w)}<br>${both(w.note)}</dd>`).join('')}</dl></section>
    <section class="card">${t('h2', 'Les dialogues', 'The dialogues')}
      <ul class="doc-list">${talks.map(l => `<li>${pic(byId.get(l.cover), root)}<div><a href="dialogues/${l.id}.html"><b lang="ms">${esc(l.title.ms)}</b></a><p>${both(l.title)}</p></div></li>`).join('')}</ul></section>
    <section class="card">${t('h2', 'La grammaire', 'Grammar')}
      ${t('p', 'Chaque point est expliqué, avec un exemple à écouter, dans le dialogue où il apparaît.', 'Each point is explained, with an example to listen to, in the dialogue where it appears.')}
      <ul class="gram-list">${GRAMMAR.map(({ g, l }) => `<li><a href="lessons.html#${l.id}">${both(g.title)}</a> ${t('small', g.pattern.fr, g.pattern.en)}</li>`).join('')}</ul></section>
    <section class="card">${t('h2', 'Jusqu’où s’y fier ?', 'How far can you trust this?')}
      <ul class="swk-notes">${[
        ['Les mots et leur prononciation viennent des sources ci-dessous. Les dialogues et les exemples ont été écrits pour ce site avec ces mots ; ils n’ont pas encore été relus par une personne de Sarawak.', 'The words and their pronunciation come from the sources below. The dialogues and examples were written for this site with those words; they have not yet been checked by someone from Sarawak.'],
        ['Les voix sont des voix de synthèse indonésiennes : il n’en existe pas pour le malais de Sarawak. Elles rendent bien les voyelles, mais ni le r ni la mélodie. Dès que tu peux, écoute de vraies personnes.', 'The voices are synthetic Indonesian ones: none exists for Sarawak Malay. They render vowels well, but neither the r nor the melody. Listen to real people as soon as you can.'],
        ['L’orthographe n’est pas fixée : tu verras maok, mauk ou mok, sine ou siney. Le parler change aussi d’une région à l’autre ; celui de Miri et de Limbang se rapproche du malais de Brunei.', 'Spelling is not fixed: you will see maok, mauk or mok, sine or siney. Speech also varies by region; that of Miri and Limbang is closer to Brunei Malay.'],
      ].map(([fr, en]) => t('li', fr, en)).join('')}</ul>
      ${t('h3', 'Sources', 'Sources')}<ul class="swk-notes">${SOURCES.map(([u, name, fr, en]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(name)}</a> : ${t('span', fr, en)}</li>`).join('')}</ul></section>
    <p class="swk-all"><a class="btn" href="vocabulaire-sarawak.html">${t('span', `Voir la liste des ${list.length} mots`, `See the list of ${list.length} words`)}</a></p>
  </main>`,
  });

  const cats = [...new Set(list.map(w => w.cat))];
  add({
    ...SEO, file: 'vocabulaire-sarawak.html', title: [`Vocabulaire du malais de Sarawak : ${list.length} mots`, `Sarawak Malay vocabulary: ${list.length} words with audio`],
    desc: [`${list.length} mots du malais de Sarawak, par thème, avec prononciation, équivalent en malais standard, français et anglais.`, `${list.length} Sarawak Malay words sorted by topic, with audio, pronunciation, standard Malay equivalent and English meaning.`],
    body: root => `  <main class="seo-main">${crumbs(root, [['sarawak.html', 'Malais de Sarawak', 'Sarawak Malay'], ['', 'Vocabulaire', 'Vocabulary']])}
    <section class="card">${t('h1', 'Vocabulaire du malais de Sarawak', 'Sarawak Malay vocabulary')}${t('p', `${list.length} mots, rangés par thème, avec leur équivalent en malais standard.`, `${list.length} words, sorted by topic, with their standard Malay equivalent.`)}
      <p><a class="btn primary" href="quiz.html?niveau=sarawak">${t('span', 'Les apprendre avec le quiz', 'Learn them with the quiz')}</a></p>
      ${cats.map(c => `${t('h2', CATS[c].fr, CATS[c].en)}${table(list.filter(w => w.cat === c))}`).join('\n      ')}</section></main>`,
  });
}
