// =========================================================================
// PRACTICE — les exercices d'une leçon, tirés de son propre dialogue :
//   listen : on entend la réplique, on choisit ce qu'elle veut dire ;
//   gap    : un mot manque, on le retrouve ;
//   order  : on remet les mots dans l'ordre.
// La fabrication des questions est pure (testée dans tests/) ; l'affichage suit.
//   usage : Practice.open(lesson, { lang, words, onDone })     words : Map id -> mot (data/words.json)
// Une réplique : { ms, fr, en, a (son), tokens: [{ t, w?, name? }] } — voir scripts/data.mjs.
// =========================================================================
const Practice = (() => {
  const PATTERN = ['listen', 'gap', 'order', 'listen', 'gap', 'order', 'gap', 'order'];
  const PASS = 0.75;                       // réussite à partir de laquelle la leçon est marquée revue
  // Se placent aussi bien en tête qu'en fin de phrase : « Esok saya datang » et « Saya datang esok ».
  const MOBILE = new Set(['hari ini', 'esok', 'semalam', 'sekarang', 'pagi ini', 'petang ini', 'malam ini', 'minggu depan', 'di mana', 'bila', 'berapa', 'siapa', 'kenapa', 'nanti', 'dahulu',
    'aritok', 'marek', 'isok', 'lusak', 'kinek', 'kelak', 'sine']);
  // L'un va presque toujours où va l'autre : on ne les oppose pas.
  const TWINS = [['mahu', 'suka', 'boleh', 'perlu', 'mesti'], ['encik', 'puan', 'cik', 'awak', 'kak', 'abang'], ['kita', 'kami', 'saya', 'mereka', 'dia', 'awak'], ['ini', 'itu'], ['di', 'ke', 'dari'], ['sini', 'sana', 'situ'], ['dan', 'atau', 'tetapi'],
    ['sangat', 'terlalu', 'sedikit', 'paling'], ['pergi', 'datang', 'balik'], ['ayah', 'ibu', 'abang', 'kakak', 'adik', 'nenek', 'datuk'], ['kanan', 'kiri'], ['sudah', 'belum', 'akan', 'sedang', 'masih'], ['besar', 'kecil'], ['tidak', 'bukan'], ['juga', 'sahaja'],
    ['bila', 'kenapa', 'di mana', 'berapa', 'siapa', 'apa', 'bagaimana'],
    ['kamek', 'kitak', 'nya', 'sidak', 'kamek urang', 'kitak urang', 'dayang', 'daniel'], ['tok', 'ya'], ['sitok', 'sia', 'sinun'], ['gilak', 'mena', 'na', 'jak', 'juak', 'agik', 'lok'], ['sik', 'iboh'], ['aritok', 'marek', 'isok', 'kinek'],
    ['maok', 'suka', 'dapat', 'pande'], ['pergi', 'nait', 'ambik', 'embak'], ['kenak', 'sine', 'berapa', 'sapa', 'apa', 'bila'], ['manok', 'cabik', 'kueh'], ['pusak', 'asuk']];
  const NUMBERS = /^(satu|duak|limak|nam|tujoh|semilan|sepuloh|dua|tiga|empat|lima|enam|tujuh|lapan|sembilan|sepuluh|belas|puluh|ratus|kosong|seribu|ribu|\d+)$/;

  function shuffle(a, rnd) {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
    return r;
  }
  const sentences = ms => (ms.match(/[.!?…]+/g) || []).length;
  const texts = e => e.tokens.map(t => t.t);

  /** Répliques qu'on peut remettre en ordre : une seule phrase sans virgule, de 3 à 8 mots. */
  const orderable = e => sentences(e.ms) === 1 && !/[,:;]/.test(e.ms) && e.tokens.length >= 3 && e.tokens.length <= 8;
  const twins = (a, b) => (NUMBERS.test(a) && NUMBERS.test(b)) || TWINS.some(g => g.includes(a) && g.includes(b));

  /** Mots qu'on peut cacher : un mot de la liste, présent une seule fois ; ceux du niveau de la leçon d'abord. */
  function gapWords(e, own) {
    const all = texts(e), list = e.tokens.filter(t => t.w && all.filter(x => x.toLowerCase() === t.t.toLowerCase()).length === 1);
    return [...list.filter(own), ...list.filter(t => !own(t))].map(t => t.t);
  }

  /** Les questions d'une leçon. Une réplique ne sert qu'une fois par type d'exercice, et le moins possible en tout. */
  function build(lesson, { words, lang = 'fr', rnd = Math.random }) {
    const own = t => !words || words.get(t.w)?.level === lesson.level;
    const lines = lesson.lines.map((e, i) => ({ e, i })), uses = new Map(), out = [], hidden = new Set();
    const take = (type, ok) => {
      const open = shuffle(lines.filter(l => ok(l.e) && !out.some(q => q.type === type && q.line === l.i)), rnd).sort((a, b) => (uses.get(a.i) || 0) - (uses.get(b.i) || 0));
      if (open[0]) uses.set(open[0].i, (uses.get(open[0].i) || 0) + 1);
      return open[0];
    };
    const vocab = new Map(lesson.lines.flatMap(e => e.tokens.filter(t => t.w).map(t => [t.t.toLowerCase(), t])));
    const add = type => {
      if (type === 'listen') {
        const l = take(type, e => e.tokens.length >= 2);
        if (!l) return false;
        const others = shuffle(lines.filter((x, i) => x.e[lang] !== l.e[lang] && lines.findIndex(y => y.e[lang] === x.e[lang]) === i), rnd).slice(0, 2);
        out.push({ type, line: l.i, choices: shuffle([l, ...others], rnd).map(x => ({ text: x.e[lang], ok: x === l })) });
      } else if (type === 'gap') {
        const l = take(type, e => e.tokens.length >= 3 && gapWords(e, own).some(w => !hidden.has(w)));
        if (!l) return false;
        const word = gapWords(l.e, own).find(w => !hidden.has(w)), low = word.toLowerCase(), root = vocab.get(low).w;
        hidden.add(word);
        const inLine = new Set(texts(l.e).map(x => x.toLowerCase()));
        const others = [...vocab].filter(([k, t]) => k !== low && t.w !== root && !inLine.has(k) && !twins(k, low)).map(([, t]) => t.t);
        const near = shuffle(others, rnd).sort((a, b) => Math.abs(a.length - word.length) - Math.abs(b.length - word.length)).slice(0, 3);     // longueur voisine : le mot ne se devine pas à sa taille
        out.push({ type, line: l.i, word, choices: shuffle([word, ...near], rnd).map(w => ({ text: w, ok: w === word })) });
      } else {
        const l = take(type, orderable);
        if (!l) return false;
        const answer = texts(l.e);
        let tiles = shuffle(answer, rnd);
        for (let n = 0; n < 5 && tiles.join('|') === answer.join('|'); n++) tiles = shuffle(answer, rnd);
        out.push({ type, line: l.i, answer, tiles });
      }
      return true;
    };
    for (const type of PATTERN) add(type) || add('gap') || add('listen');       // un dialogue court n'a pas toujours assez de phrases à remettre en ordre
    return out;
  }

  /** L'ordre attendu ; un mot de temps ou une question en tête peut aussi passer à la fin, et inversement. */
  function sameOrder(given, answer) {
    const key = a => a.join('|').toLowerCase();
    if (key(given) === key(answer)) return true;
    const mobile = t => MOBILE.has(t.toLowerCase());
    return (mobile(answer[0]) && key(given) === key([...answer.slice(1), answer[0]])) || (mobile(answer.at(-1)) && key(given) === key([answer.at(-1), ...answer.slice(0, -1)]));
  }

  /** La réplique autour du mot caché : [avant, après]. */
  function split(e, word) {
    const m = new RegExp(`(^|[^A-Za-zé-])(${word})(?![A-Za-zé-])`, 'i').exec(e.ms);
    if (!m) return [e.ms, ''];
    const at = m.index + m[1].length;
    return [e.ms.slice(0, at), e.ms.slice(at + word.length)];
  }

  return { PASS, build, sameOrder, split, orderable };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Practice;

// ------------------------------------------------------------------ affichage
if (typeof window !== 'undefined' && typeof document !== 'undefined') (() => {
  const T = {
    fr: { progress: 'Progression', listen: 'Que dit cette réplique ?', gap: 'Quel mot manque ?', order: 'Remets la phrase dans l’ordre', play: 'Écouter', slow: 'Lentement', check: 'Vérifier', next: 'Continuer',
      right: 'Correct !', wrong: 'Pas tout à fait', quit: 'Quitter', done: 'Exercices terminés', passed: 'Leçon acquise : elle est marquée comme revue.', failed: 'Relis le dialogue, puis réessaie : c’est comme ça que ça rentre.',
      again: 'Recommencer', back: 'Retour à la leçon', skip: 'Je ne peux pas écouter maintenant', answer: 'Ta phrase', review: 'Répliques à revoir', words: 'Mots à placer' },
    en: { progress: 'Progress', listen: 'What does this line say?', gap: 'Which word is missing?', order: 'Put the sentence in order', play: 'Listen', slow: 'Slowly', check: 'Check', next: 'Continue',
      right: 'Correct!', wrong: 'Not quite', quit: 'Quit', done: 'Exercises finished', passed: 'Lesson learned: it is marked as reviewed.', failed: 'Read the dialogue again, then retry: that is how it sticks.',
      again: 'Start over', back: 'Back to the lesson', skip: 'I can’t listen right now', answer: 'Your sentence', review: 'Lines to review', words: 'Words to place' },
  };
  let box = null, S = null, backTo = null;
  const $ = sel => box.querySelector(sel);
  const src = i => S.lesson.lines[i].a;
  const line = () => S.lesson.lines[S.queue[S.at].line];
  const play = (slow = false) => Speech.play(src(S.queue[S.at].line), line().ms, slow);

  function open(lesson, opts) {
    if (box) close();
    backTo = document.activeElement;
    S = { lesson, ...opts, t: T[opts.lang] || T.fr, mute: false };
    box = document.createElement('div');
    box.className = 'practice';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', lesson.title[opts.lang]);
    let nextAt = -1e9;                                   // double tape sur « Continuer » : le second appui répondait à la question suivante
    box.addEventListener('click', e => {
      if ((e.detail > 1 || e.pointerType === 'touch') && e.timeStamp - nextAt < 400) { e.stopPropagation(); e.preventDefault(); return; }
      if (e.target.closest?.('[data-next], [data-check]')) nextAt = e.timeStamp;
    }, true);
    document.body.appendChild(box);
    document.body.classList.add('practising');
    start();
  }

  function close() {
    if (!box) return;
    Speech.stop();
    box.remove();
    box = S = null;
    document.body.classList.remove('practising');
    if (backTo && backTo.focus) backTo.focus({ preventScroll: true });
  }

  function start() {
    const all = Practice.build(S.lesson, S);
    S.queue = S.mute ? all.filter(q => q.type !== 'listen') : all;
    S.total = S.queue.length;
    S.at = 0;
    S.missed = new Set();
    render();
  }

  function render() {
    Speech.stop();
    const { t } = S, q = S.queue[S.at];
    S.answered = false;
    if (!q) return summary();
    const e = line();
    let body = '';
    if (q.type === 'listen') {
      const big = `<div class="pr-audio big"><button type="button" class="pr-big-play" data-play aria-label="${t.play}"><i class="fa-solid fa-volume-high"></i></button><button type="button" class="btn" data-slow>${t.slow}</button></div>`;
      body = `${big}<div class="pr-choices">${q.choices.map((c, i) => `<button type="button" class="pr-choice" data-i="${i}"><span class="pr-key" aria-hidden="true">${i + 1}</span>${esc(c.text)}</button>`).join('')}</div>
        <button type="button" class="link-btn" data-mute>${t.skip}</button>`;
    } else if (q.type === 'gap') {
      const [before, after] = Practice.split(e, q.word);
      body = `<p class="pr-line" lang="ms">${esc(before)}<span class="pr-gap" data-gap>${'\u00a0'.repeat(q.word.length * 2)}</span>${esc(after)}</p>
        <p class="pr-tr">${esc(e[S.lang])}</p>
        <div class="pr-choices two">${q.choices.map((c, i) => `<button type="button" class="pr-choice" data-i="${i}"><span class="pr-key" aria-hidden="true">${i + 1}</span><span class="pr-hz" lang="ms">${esc(c.text)}</span></button>`).join('')}</div>`;
    } else {
      S.placed = [];
      body = `<p class="pr-tr big">${esc(e[S.lang])}</p>
        <div class="pr-answer" data-answer role="group" aria-label="${t.answer}"></div>
        <div class="pr-tiles" data-tiles role="group" aria-label="${t.words}"></div>`;
    }
    box.innerHTML = `
      <div class="pr-top"><button type="button" class="btn icon" data-quit aria-label="${t.quit}"><i class="fa-solid fa-xmark"></i></button>
        <div class="mastery-bar" role="progressbar" aria-label="${t.progress}" aria-valuemin="0" aria-valuemax="${S.queue.length}" aria-valuenow="${S.at}"><i style="width:${(S.at / S.queue.length) * 100}%"></i></div>
        <span class="pr-count">${S.at + 1} / ${S.queue.length}</span></div>
      <div class="pr-stage"><h2 class="pr-prompt" tabindex="-1">${t[q.type]}</h2><div class="card pr-card">${body}</div></div>
      <div class="pr-dock" data-dock aria-live="polite">${q.type === 'order' ? `<button type="button" class="btn primary big" data-check disabled>${t.check}</button>` : ''}</div>`;
    $('[data-quit]').addEventListener('click', close);
    $('[data-play]')?.addEventListener('click', () => play());
    $('[data-slow]')?.addEventListener('click', () => play(true));
    $('[data-mute]')?.addEventListener('click', () => {
      S.mute = true;
      S.queue = S.queue.filter((x, i) => i < S.at || x.type !== 'listen');
      S.total = S.queue.filter(x => !x.again).length;            // le score ne compte que ce qui est posé
      render();
    });
    box.querySelectorAll('.pr-choice').forEach(b => b.addEventListener('click', () => choose(b)));
    $('[data-check]')?.addEventListener('click', checkOrder);
    if (q.type === 'order') drawTiles();
    if (q.type === 'listen') setTimeout(() => { if (S && S.queue[S.at] === q && !S.answered) play(); }, 350);
    $('.pr-prompt').focus({ preventScroll: true });
  }

  function choose(btn) {
    if (S.answered) return;
    const q = S.queue[S.at], i = Number(btn.dataset.i), ok = q.choices[i].ok;
    box.querySelectorAll('.pr-choice').forEach((b, k) => {
      b.disabled = true;
      if (q.choices[k].ok) b.classList.add('right');
    });
    if (!ok) btn.classList.add('wrong');
    if (q.type === 'gap') { const g = $('[data-gap]'); g.textContent = q.word; g.classList.add('filled'); }
    settle(ok);
  }

  /** Les jetons : ceux posés (dans l'ordre) et ceux qui restent ; un clic fait passer de l'un à l'autre. */
  function drawTiles(focus) {
    const q = S.queue[S.at];
    const tile = (i, on) => `<button type="button" class="pr-tile" data-tile="${i}" lang="ms"${on ? '' : ' data-off'}>${esc(q.tiles[i])}</button>`;
    $('[data-answer]').innerHTML = S.placed.map(i => tile(i, true)).join('');
    $('[data-tiles]').innerHTML = q.tiles.map((_, i) => (S.placed.includes(i) ? `<span class="pr-tile ghost" lang="ms" aria-hidden="true">${esc(q.tiles[i])}</span>` : tile(i, false))).join('');
    box.querySelectorAll('[data-tile]').forEach(b => b.addEventListener('click', () => {
      if (S.answered) return;
      const i = Number(b.dataset.tile);
      S.placed = S.placed.includes(i) ? S.placed.filter(x => x !== i) : [...S.placed, i];
      drawTiles(true);
    }));
    const check = $('[data-check]');
    check.disabled = S.placed.length !== q.tiles.length;
    if (focus) (check.disabled ? $('[data-tiles] button') : check)?.focus({ preventScroll: true });
  }

  function checkOrder() {
    if (S.answered) return;
    const q = S.queue[S.at];
    const ok = Practice.sameOrder(S.placed.map(i => q.tiles[i]), q.answer);
    $('[data-answer]').classList.add(ok ? 'right' : 'wrong');
    settle(ok);
  }

  /** Correction : la réplique entière, sa traduction et sa lecture. */
  function settle(ok) {
    const { t } = S, q = S.queue[S.at], e = line();
    S.answered = true;
    const mute = $('[data-mute]');
    if (mute) mute.hidden = true;
    if (!ok && !q.again) { S.missed.add(q); S.queue.push({ ...q, again: true }); }      // revient une fois, à la fin
    const dock = $('[data-dock]');
    dock.classList.add(ok ? 'ok' : 'ko');
    dock.innerHTML = `<div class="pr-fb"><b><i class="fa-solid ${ok ? 'fa-circle-check' : 'fa-circle-xmark'}"></i> ${ok ? t.right : t.wrong}</b>
        <span class="pr-hz" lang="ms">${esc(e.ms)}</span><span>${esc(e[S.lang])}</span></div>
      <button type="button" class="btn primary big" data-next>${t.next}</button>`;
    $('[data-next]').addEventListener('click', () => { S.at++; render(); });
    $('[data-next]').focus({ preventScroll: true });
    dock.scrollIntoView?.({ block: 'nearest' });          // téléphone couché : « Continuer » était sous l'écran
    if (!S.mute) play();
  }

  function summary() {
    const { t } = S, good = S.total - S.missed.size, passed = S.total > 0 && good / S.total >= Practice.PASS;
    if (passed) S.onDone?.();
    const lines = [...new Set([...S.missed].map(q => q.line))].sort((a, b) => a - b).map(i => ({ i, e: S.lesson.lines[i] }));
    const missed = !lines.length ? '' : `<div class="pr-missed"><h3>${t.review}</h3>${lines.map(({ i, e }) =>
      `<button type="button" class="pr-missed-line" data-line="${i}" title="${t.play}"><i class="fa-solid fa-volume-high" aria-hidden="true"></i><span><span class="pr-hz" lang="ms">${esc(e.ms)}</span><span>${esc(e[S.lang])}</span></span></button>`).join('')}</div>`;
    box.innerHTML = `<div class="pr-stage"><div class="card pr-card pr-end">
        <div class="pr-cup ${passed ? '' : 'low'}"><i class="fa-solid ${passed ? 'fa-trophy' : 'fa-book-open'}"></i></div>
        <h2 class="pr-prompt" tabindex="-1">${t.done}</h2><div class="pr-score ${passed ? '' : 'low'}">${good} / ${S.total}</div><p>${passed ? t.passed : t.failed}</p>${missed}</div></div>
      <div class="pr-dock two"><button type="button" class="btn big" data-again>${t.again}</button><button type="button" class="btn primary big" data-quit>${t.back}</button></div>`;
    $('[data-quit]').addEventListener('click', close);
    $('[data-again]').addEventListener('click', start);
    if (passed && typeof Confetti !== 'undefined') Confetti.burst($('.pr-cup'));
    box.querySelectorAll('[data-line]').forEach(b => b.addEventListener('click', () => { const i = Number(b.dataset.line); Speech.play(src(i), S.lesson.lines[i].ms); }));
    $('.pr-prompt').focus({ preventScroll: true });
  }

  document.addEventListener('keydown', ev => {
    if (!box || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === 'Escape') { ev.stopPropagation(); close(); return; }
    if (ev.key === 'Tab') {                              // le clavier reste dans l'exercice
      const f = [...box.querySelectorAll('button:not(:disabled)')];
      if (!f.length) return;
      if (ev.shiftKey && (document.activeElement === f[0] || !f.includes(document.activeElement))) { ev.preventDefault(); f[f.length - 1].focus(); }
      else if (!ev.shiftKey && document.activeElement === f[f.length - 1]) { ev.preventDefault(); f[0].focus(); }
      return;
    }
    const n = Number(ev.key);
    if (n >= 1 && n <= 4 && !S.answered) box.querySelectorAll('.pr-choice')[n - 1]?.click();
    else if (ev.key === 'Backspace' && S.placed?.length && !S.answered && S.queue[S.at]?.type === 'order') { S.placed.pop(); drawTiles(true); }
    else if (ev.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') box.querySelector('[data-next], [data-check]:not(:disabled)')?.click();
  }, true);

  window.Practice = Object.assign(Practice, { open, close });
})();
