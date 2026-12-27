// Quiz d'images : accueil (série, objectif, révisions, mots suivants) et séance. La logique est dans quiz-core.js et srs.js.
(async () => {
  const $ = s => document.querySelector(s);
  const hub = $('#hub'), session = $('#session'), stage = $('#stage'), dock = $('#dock');
  let list, map, lessons = [];
  try { ({ list, map } = await Data.words()); }
  catch { hub.innerHTML = `<p class="loading">${L('Chargement impossible. Vérifie ta connexion, puis recharge la page.', 'Could not load. Check your connection, then reload the page.')}</p>`; return; }

  let cards = Store.get('quiz.cards', {});
  let level = Store.get('quiz.level', 1);
  let focus = null;                                      // une leçon : ses mots seulement (quiz.html?lesson=…)
  const params = new URLSearchParams(location.search), lessonId = params.get('lesson');
  if (params.get('niveau') === 'sarawak') { level = 3; Store.set('quiz.level', level); history.replaceState(history.state, '', location.pathname); }
  if (lessonId) {
    lessons = await Data.lessons().catch(() => []);
    focus = lessons.find(l => l.id === lessonId) || null;
    if (focus) level = focus.level;
  }
  const pool = () => (focus ? focus.words.map(id => map.get(id)) : list.filter(w => w.level === level));
  const everyDue = () => list.filter(w => SRS.isDue(cards[w.id]));
  const solid = w => (cards[w.id]?.interval || 0) >= 7;

  // ---------------------------------------------------------------- accueil
  const MODES = [
    ['word2img', 'fa-image', 'Mot → image', 'Word → picture', 'Trouve l’image du mot', 'Find the picture for the word'],
    ['img2word', 'fa-images', 'Image → mot', 'Picture → word', 'Trouve le mot de l’image', 'Find the word for the picture'],
    ['listen', 'fa-headphones', 'À l’oreille', 'By ear', 'Écoute et reconnais', 'Listen and recognise'],
    ['write', 'fa-pen', 'Écrire', 'Writing', 'Écris le mot toi-même', 'Type the word yourself'],
  ];
  function drawHub() {
    const p = Progress.load(), today = Progress.today(p), streak = Progress.streak(p), words = pool(), due = everyDue().length;
    const seen = words.filter(w => cards[w.id]).length, firm = words.filter(solid).length, next = words.filter(w => !cards[w.id]).slice(0, 5), pct = n => (words.length ? n / words.length * 100 : 0);
    const dueHere = words.filter(w => SRS.isDue(cards[w.id])).length;
    hub.innerHTML = `<h1 class="hub-title">${L('Apprendre par l’image', 'Learn with pictures')}</h1>
      <div class="stats">
        <div class="card stat"><span class="stat-icon flame${streak ? '' : ' off'}"><i class="fa-solid fa-fire"></i></span><span class="stat-body"><b>${streak}</b><span>${streak > 1 ? L('jours de suite', 'days in a row') : L('jour de suite', 'day in a row')}</span></span></div>
        <div class="card stat"><span class="ring${today >= p.goal ? ' done' : ''}" style="--p:${Progress.goalRatio(p) * 100}"><span>${today >= p.goal ? '<i class="fa-solid fa-check"></i>' : today}</span></span><span class="stat-body"><b>${today} / ${p.goal}</b><span>${L('objectif du jour', 'today’s goal')}</span></span></div>
        <div class="card stat"><span class="stat-icon due"><i class="fa-solid fa-rotate-right"></i></span><span class="stat-body"><b>${due}</b><span>${L('à réviser', 'to review')}</span></span></div>
      </div>
      <div class="card learn">
        ${focus ? `<div class="focus-lesson"><i class="fa-solid fa-comments"></i><span>${L('Les mots de la leçon', 'Words of the lesson')} <b>${esc(focus.title[Lang.get()])}</b></span><button type="button" class="btn" data-unfocus>${L('Tous les mots', 'All words')}</button></div>`
        : `<div class="seg level-tabs" role="group" aria-label="${L('Niveau', 'Level')}">${[1, 2, 3].map(n => `<button type="button" class="level-tab${n === level ? ' active' : ''}" aria-pressed="${n === level}" data-level="${n}">${levelName(n)} <span class="level-count">${list.filter(w => w.level === n).length}</span></button>`).join('')}</div>`}
        <div class="mastery"><div class="mastery-bar"><i style="width:${pct(seen)}%"></i><i class="solid" style="width:${pct(firm)}%"></i></div><span id="masteryText">${seen} / ${words.length} ${L('vus', 'seen')}</span></div>
        ${next.length ? `<div class="next-words">${next.map(w => `<button type="button" class="nw" data-sheet="${w.id}" aria-label="${esc(w.ms)}">${w.pic ? Pic.html(w) : `<span class="nw-none" aria-hidden="true">${esc(w.ms[0])}</span>`}<b lang="ms">${esc(w.ms)}</b></button>`).join('')}</div>` : ''}
        ${next.length || dueHere ? `<button type="button" class="btn primary big learn-btn" data-start="learn"><span class="learn-text"><b>${next.length ? L('Apprendre', 'Learn') : L('Réviser', 'Review')}</b><span>${[dueHere && `${Math.min(10, dueHere)} ${L('à réviser', 'to review')}`, next.length && `${next.length} ${next.length > 1 ? L('mots nouveaux', 'new words') : L('mot nouveau', 'new word')}`].filter(Boolean).join(' + ')}</span></span><i class="fa-solid fa-play"></i></button>`
        : `<p class="learn-hint">${L('Tu as vu tous ces mots. Ils reviendront ici au moment de les réviser ; en attendant, entraîne-toi librement.', 'You have seen all these words. They will come back here when it is time to review; until then, practise freely.')}</p>`}
      </div>
      ${due > dueHere || (due && !next.length) ? `<button type="button" class="due-cta" data-start="due"><span class="due-cta-icon"><i class="fa-solid fa-rotate-right"></i></span><span class="due-cta-text"><b>${L('Révisions du jour', 'Today’s reviews')}</b><span>${due} ${due > 1 ? L('mots, tous niveaux', 'words, all levels') : L('mot, tous niveaux', 'word, all levels')}</span></span><i class="fa-solid fa-chevron-right"></i></button>` : ''}
      <div class="card setup"><h2 class="setup-h">${L('Entraînement libre', 'Free practice')}</h2>
        <div class="mode-grid">${MODES.map(([k, icon, fr, en, dfr, den]) => `<button type="button" class="mode-tab" data-start="${k}"><i class="fa-solid ${icon}"></i><b>${L(fr, en)}</b><span>${L(dfr, den)}</span></button>`).join('')}</div></div>
      <details class="card word-map-card"><summary><b>${L('Mes mots', 'My words')}</b><span class="wm-legend"><span><i class="wm-dot"></i>${L('à découvrir', 'new')}</span><span><i class="wm-dot seen"></i>${L('en cours', 'learning')}</span><span><i class="wm-dot solid"></i>${L('acquis', 'known')}</span></span></summary>
        <div class="word-map">${words.map(w => `<button type="button" class="wm${solid(w) ? ' solid' : cards[w.id] ? ' seen' : ''}" data-sheet="${w.id}" lang="ms">${esc(w.ms)}</button>`).join('')}</div></details>`;
    Pic.mount(hub, true);      // dessins fixes : cinq animations en continu occupaient tout le téléphone ; la fiche du mot, au toucher, est animée
  }
  hub.addEventListener('click', e => {
    const b = e.target.closest('[data-level], [data-start], [data-unfocus]');
    if (!b) return;
    if (b.dataset.level) { level = +b.dataset.level; Store.set('quiz.level', level); drawHub(); }
    else if (b.dataset.start) begin(b.dataset.start);
    else { focus = null; history.replaceState(history.state, '', location.pathname); drawHub(); }
  });

  // ---------------------------------------------------------------- séance
  let S = null;
  function begin(mode) {
    cards = Store.get('quiz.cards', {});                 // un autre onglet a pu avancer
    const ctx = { pool: pool(), cards, now: Date.now(), isDue: SRS.isDue };
    const steps = mode === 'learn' ? QuizCore.learn(ctx) : mode === 'due' ? QuizCore.review({ ...ctx, pool: list }) : QuizCore.free({ ...ctx, kind: mode });
    if (!steps.length) return;
    S = { mode, steps, at: 0, missed: new Map(), asked: new Set(), locked: false, mute: false };
    document.body.classList.add('in-session');
    hub.hidden = true; session.hidden = false;
    if (!history.state?.session) history.pushState({ session: 1 }, '');
    Speech.preload([...new Set(steps.map(s => 'w/' + s.id))]);
    scrollTo(0, 0);
    show();
  }
  function quit() {
    Speech.stop();
    S = null;
    document.body.classList.remove('in-session');
    session.hidden = true; hub.hidden = false; dock.innerHTML = ''; dock.className = 'dock';
    drawHub();
    scrollTo(0, 0);
  }
  addEventListener('popstate', () => { if (S && !WordSheet.isOpen() && !history.state?.session) quit(); });
  $('#quit').addEventListener('click', () => history.back());

  const speakBtn = (w, big) => `<button type="button" class="${big ? 'listen-btn' : 'speak-btn'}" data-play="w/${w.id}" data-ms="${esc(w.ms)}" aria-label="${L('Écouter', 'Listen')}"><i class="fa-solid fa-volume-high"></i>${big ? '' : L('Écouter', 'Listen')}</button>`;
  const say = w => Speech.play('w/' + w.id, w.ms);
  const PROMPT = {
    img2word: ['Quel est ce mot ?', 'What is this word?'], mean2word: ['Comment dit-on ?', 'How do you say it?'], word2img: ['Quelle image va avec ce mot ?', 'Which picture matches this word?'],
    word2mean: ['Que veut dire ce mot ?', 'What does this word mean?'], listen: ['Quelle image as-tu entendue ?', 'Which picture did you hear?'], listenmean: ['Qu’as-tu entendu ?', 'What did you hear?'], write: ['Écris ce mot en malais', 'Write this word in Malay'], swk: ['Écris ce mot en malais de Sarawak', 'Write this word in Sarawak Malay'],
  };
  function show() {
    const step = S.steps[S.at];
    dock.innerHTML = ''; dock.className = 'dock';
    if (!step) return summary();
    const w = map.get(step.id), lang = Lang.get();
    S.locked = false;
    S.w = w;
    $('#fill').style.width = S.at / S.steps.length * 100 + '%';
    $('#meta').textContent = `${S.at + 1} / ${S.steps.length}`;
    if (step.kind === 'intro') {
      stage.innerHTML = `<div class="q-card intro-card"><span class="new-tag">${L('Mot nouveau', 'New word')}</span>
        <div class="intro-top">${Pic.html(w, 'q-image')}<div class="intro-word"><div class="flash-hanzi" lang="ms">${esc(w.ms)}</div><div class="flash-pinyin">${esc(w.say)}</div><div class="flash-meaning">${esc(w[lang])}</div>${w.std ? `<div class="flash-std">${L('malais standard', 'standard Malay')} : <span lang="ms">${esc(w.std)}</span></div>` : ''}${speakBtn(w)}</div></div>
        ${w.note ? `<p class="learn-hint">${esc(w.note[lang])}</p>` : ''}${w.ex[0] ? exampleHtml(w.ex[0], w.id) : ''}</div>`;
      dock.innerHTML = `<div class="dock-inner"><div class="dock-row"><button type="button" class="btn" data-known>${L('Je le connais déjà', 'I already know it')}</button><button type="button" class="btn primary" data-next>${L('Continuer', 'Continue')}</button></div></div>`;
      if (!S.mute) say(w);
    } else {
      const prompt = `<h2 class="q-prompt" tabindex="-1">${L(...PROMPT[step.kind === 'write' && w.std ? 'swk' : step.kind])}</h2>`;
      const pics = ['word2img', 'listen'].includes(step.kind), opts = step.kind === 'write' ? [] : (S.opts = QuizCore.choices(list, w, { pic: pics }));
      const head = {
        img2word: `<div class="q-card quiz-card card-flash" style="justify-content:center"><div class="flash-image-wrap big">${Pic.html(w, 'q-image')}<p class="q-hint">${esc(gist(w))}</p></div></div>`,
        mean2word: `<div class="q-card quiz-card word-head"><div class="flash-meaning"><b>${esc(w[lang])}</b></div></div>`,
        word2img: `<div class="q-card quiz-card word-head"><div class="flash-hanzi" lang="ms">${esc(w.ms)}</div>${speakBtn(w)}</div>`,
        listen: `<div class="q-card quiz-card listen-card">${speakBtn(w, true)}</div>`,
        write: `<div class="q-card quiz-card card-flash" style="justify-content:center"><div class="flash-image-wrap big">${Pic.html(w, 'q-image')}<p class="q-hint">${esc(w[lang])}</p></div></div>`,
      };
      head.word2mean = head.word2img; head.listenmean = head.listen;
      const body = step.kind === 'write'
        ? `<form class="write-form" autocomplete="off"><input id="typed" type="text" lang="ms" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="${L('Le mot malais', 'The Malay word')}" placeholder="${esc(w.ms[0])}…"></form>`
        : `<div class="choices ${pics ? 'choices-image' : 'choices-text'}">${opts.map((o, i) => `<button type="button" class="choice${pics ? ' choice-img' : ''}" data-i="${i}">${pics ? `${Pic.html(o)}<span class="choice-cap">${esc(gist(o))}</span>`
          : `<span class="choice-key" aria-hidden="true">${i + 1}</span><span class="choice-body"><span class="choice-hanzi"${step.kind.endsWith('mean') ? '' : ' lang="ms"'}>${esc(step.kind.endsWith('mean') ? gist(o) : o.ms)}</span></span>`}</button>`).join('')}</div>`;
      stage.innerHTML = prompt + head[step.kind] + body + (step.kind.startsWith('listen') ? `<button type="button" class="link-btn" data-mute>${L('Je ne peux pas écouter maintenant', 'I can’t listen right now')}</button>` : '');
      if (step.kind === 'write') dock.innerHTML = `<div class="dock-inner"><div class="dock-row"><button type="button" class="btn" data-giveup>${L('Je ne sais pas', 'I don’t know')}</button><button type="button" class="btn primary" data-check>${L('Vérifier', 'Check')}</button></div></div>`;
      if (step.kind.startsWith('listen')) say(w);
      if (step.kind === 'write') $('#typed').focus({ preventScroll: true }); else $('.q-prompt').focus({ preventScroll: true });
    }
    Pic.mount(stage);
    scrollTo(0, 0);
  }

  function settle(ok) {
    if (S.locked) return;
    S.locked = true;
    const step = S.steps[S.at], w = S.w;
    if (!step.again) Progress.add(1);
    if (!ok) {
      S.missed.set(w.id, w);
      if (!step.again) S.steps.push({ ...step, final: false, again: true });            // revient une fois, à la fin
    }
    if (step.final) {
      const good = !S.missed.has(w.id);
      if (S.mode === 'learn' || S.mode === 'due' || cards[w.id]) { cards[w.id] = SRS.grade(cards[w.id], good); Store.set('quiz.cards', cards); }
    }
    S.asked.add(w.id);
    dock.className = 'dock ' + (ok ? 'ok' : 'ko');
    dock.innerHTML = `<div class="dock-inner"><div class="fb" role="status"><i class="fa-solid ${ok ? 'fa-circle-check' : 'fa-circle-xmark'}"></i><span class="fb-text"><span class="fb-title">${ok ? L('Correct !', 'Correct!') : L('Pas tout à fait', 'Not quite')}</span>
      <span class="fb-answer"><span class="hz" lang="ms">${esc(w.ms)}</span> <span class="py">${esc(w.say)}</span> · ${esc(gist(w))}</span></span></div><button type="button" class="btn primary big" data-next>${L('Continuer', 'Continue')}</button></div>`;
    $('[data-next]').focus({ preventScroll: true });
    if (!S.mute) say(w);
  }
  function pick(b) {
    if (!S || S.locked) return;
    const i = +b.dataset.i, ok = S.opts[i].id === S.w.id;
    stage.querySelector('.choices').classList.add('locked');
    stage.querySelectorAll('.choice').forEach((c, k) => { c.disabled = true; if (S.opts[k].id === S.w.id) c.classList.add('right'); });
    if (!ok) b.classList.add('wrong');
    settle(ok);
  }
  function check(giveUp) {
    const input = $('#typed');
    if (!input || S.locked) return;
    if (!giveUp && !input.value.trim()) { input.focus(); return; }
    const ok = !giveUp && QuizCore.accept(input.value, S.w);
    input.readOnly = true;
    input.classList.add(ok ? 'right' : 'wrong');
    input.blur();
    settle(ok);
  }
  let nextAt = -1e9;                                     // un double appui sur « Continuer » répondait à la question suivante
  session.addEventListener('click', e => {
    if (!S) return;
    const b = e.target.closest('button');
    if (!b) return;
    if (e.timeStamp - nextAt < 350 && !b.matches('[data-play]')) return;
    if (b.matches('.choice')) pick(b);
    else if (b.matches('[data-next]')) { nextAt = e.timeStamp; S.at++; show(); }
    else if (b.matches('[data-check]')) check(false);
    else if (b.matches('[data-giveup]')) check(true);
    else if (b.matches('[data-known]')) {
      const id = S.w.id;
      cards[id] = SRS.known(); Store.set('quiz.cards', cards);
      S.steps = S.steps.filter((s, i) => i < S.at || s.id !== id);
      show();
    } else if (b.matches('[data-mute]')) {
      S.mute = true;
      Speech.stop();
      S.steps = S.steps.map((s, i) => (i >= S.at && s.kind.startsWith('listen') ? { ...s, kind: map.get(s.id).pic ? 'word2img' : 'word2mean' } : s));
      show();
    } else if (b.matches('[data-restart]')) { const m = S.mode; quit(); begin(m); }
    else if (b.matches('[data-end]')) history.back();
  });
  stage.addEventListener('submit', e => { e.preventDefault(); check(false); });
  document.addEventListener('keydown', e => {
    if (!S || WordSheet.isOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') history.back();
    else if (/^[1-4]$/.test(e.key) && e.target.id !== 'typed') stage.querySelectorAll('.choice')[e.key - 1]?.click();
    else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON' && e.target.id !== 'typed') dock.querySelector('[data-next]')?.click();
  });

  function summary() {
    Speech.stop();
    const total = S.asked.size, good = total - S.missed.size, p = Progress.load(), missed = [...S.missed.values()];
    $('#fill').style.width = '100%'; $('#meta').textContent = '';
    stage.innerHTML = `<div class="q-card summary-card"><div class="summary-icon"><i class="fa-solid ${good === total ? 'fa-trophy' : 'fa-flag-checkered'}"></i></div>
      <h2>${L('Séance terminée', 'Session finished')}</h2>${total ? `<div class="summary-score">${good} / ${total}</div>` : ''}
      <p class="summary-msg">${good === total ? L('Aucune erreur, bravo.', 'No mistakes, well done.') : L('Les mots manqués reviendront plus tôt.', 'The words you missed will come back sooner.')}</p>
      <div class="summary-chips"><span class="sum-chip"><i class="fa-solid fa-fire"></i>${Progress.streak(p)} ${Progress.streak(p) > 1 ? L('jours', 'days') : L('jour', 'day')}</span><span class="sum-chip"><i class="fa-solid fa-bullseye"></i>${Progress.today(p)} / ${p.goal}</span></div>
      ${missed.length ? `<div class="missed"><h3 class="missed-h">${L('À revoir', 'To review')}</h3><div class="missed-list">${missed.map(w => `<button type="button" class="missed-item" style="border:0;text-align:left;cursor:pointer" data-sheet="${w.id}"><span class="hz" lang="ms">${esc(w.ms)}</span><span class="py">${esc(w.say)}</span><span class="mn">${esc(gist(w))}</span></button>`).join('')}</div></div>` : ''}</div>`;
    dock.innerHTML = `<div class="dock-inner"><div class="dock-row"><button type="button" class="btn" data-end>${L('Terminer', 'Finish')}</button><button type="button" class="btn primary" data-restart>${L('Continuer', 'Keep going')}</button></div></div>`;
    if (total && good / total >= 0.8) Confetti.burst(stage.querySelector('.summary-icon'));
  }

  Lang.onChange(() => { if (!S) drawHub(); });
  addEventListener('pageshow', e => { if (e.persisted && !S) { cards = Store.get('quiz.cards', {}); drawHub(); } });
  drawHub();
})();
