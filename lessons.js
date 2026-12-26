// Leçons : le parcours à gauche, le dialogue au milieu, puis la grammaire et le vocabulaire. Exercices : practice.js.
(async () => {
  const $ = id => document.getElementById(id);
  let all, map;
  try { [all, { map }] = await Promise.all([Data.lessons(), Data.words()]); }
  catch { $('dialogue').innerHTML = `<p class="loading">${L('Chargement impossible. Vérifie ta connexion, puis recharge la page.', 'Could not load. Check your connection, then reload the page.')}</p>`; return; }

  const reviewed = new Set(Store.get('lessons.reviewed', []));
  const S = { level: 1, at: 0, trans: Store.get('lessons.trans', true), slow: false, run: 0 };
  const set = () => all.filter(l => l.level === S.level);
  const lesson = () => set()[S.at];
  const FACES = {
    B: '<path d="M6 48c1-10 9-13 18-13s17 3 18 13z" fill="#e23b32"/><circle cx="24" cy="22" r="12.5" fill="#e8b080"/><path d="M11.5 22c-1-9 5-14 12.5-14s13.5 5 12.5 14c-2-1-3-4-4-6-5 2-12 2-17 0-1 2-2 5-4 6z" fill="#26306b"/>',
    A: '<path d="M6 48c1-9 7-13 12-14h12c5 1 11 5 12 14z" fill="#2e86de"/><path d="M8 40C5 20 10 6 24 6s19 14 16 34c-9 5-23 5-32 0z" fill="#f2b705"/><ellipse cx="24" cy="23" rx="10.5" ry="11.5" fill="#e8b080"/>',
  };
  const face = who => `<svg viewBox="0 0 48 48"><g stroke="#1b2559" stroke-width="2.2" stroke-linejoin="round">${FACES[who]}</g><g fill="#1b2559"><circle cx="19.8" cy="23" r="1.7"/><circle cx="28.2" cy="23" r="1.7"/></g><path d="M20.5 27.8q3.5 3 7 0" fill="none" stroke="#1b2559" stroke-width="2" stroke-linecap="round"/></svg>`;

  function drawList() {
    const list = set(), lang = Lang.get(), done = list.filter(l => reviewed.has(l.id)).length, next = list.findIndex(l => !reviewed.has(l.id));
    $('pathCount').textContent = `${done} / ${list.length}`;
    $('pathFill').style.width = done / list.length * 100 + '%';
    document.querySelectorAll('#levels button').forEach(b => { const on = +b.dataset.level === S.level; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    $('lessonList').innerHTML = list.map((l, i) => `<button type="button" class="lesson-item${i === S.at ? ' active' : ''}${reviewed.has(l.id) ? ' done' : ''}${i === next ? ' next' : ''}" data-i="${i}"${i === S.at ? ' aria-current="true"' : ''}>
        <span class="lesson-node">${reviewed.has(l.id) ? '<i class="fa-solid fa-check"></i>' : i + 1}</span><span class="lesson-item-title">${esc(l.title[lang])}</span>
        <span class="lesson-item-meta"><span lang="ms">${esc(l.title.ms)}</span>${i === next ? `<span class="lesson-item-tag">${L('À suivre', 'Up next')}</span>` : ''}</span></button>`).join('');
    $('lessonSelect').innerHTML = list.map((l, i) => `<option value="${i}"${i === S.at ? ' selected' : ''}>${i + 1} · ${esc(l.title[lang])}${reviewed.has(l.id) ? ' ✓' : ''}</option>`).join('');
  }

  const mark = (ms, m) => { const i = ms.indexOf(m); return i < 0 ? esc(ms) : `${esc(ms.slice(0, i))}<mark>${esc(m)}</mark>${esc(ms.slice(i + m.length))}`; };
  function draw() {
    const l = lesson(), lang = Lang.get(), tr = S.trans ? '' : ' hidden';
    $('lessonTitle').textContent = l.title[lang];
    $('lessonSub').innerHTML = `<b lang="ms">${esc(l.title.ms)}</b> · ${l.lines.length} ${L('répliques', 'lines')} · ${l.words.length} ${L('mots', 'words')}`;
    $('lessonScene').textContent = l.scene[lang];
    if ($('lessonCover').dataset.id !== l.id) { $('lessonCover').dataset.id = l.id; $('lessonCover').innerHTML = Pic.html(map.get(l.cover), 'word-picture'); Pic.mount($('lessonCover')); }
    $('dialogue').innerHTML = l.lines.map((e, i) => `<div class="exchange ${e.who === 'B' ? 'b' : 'a'}" data-line="${i}"><div class="exchange-who" aria-hidden="true">${face(e.who)}</div>
        <div class="exchange-bubble"><div class="exchange-body"><div class="exchange-hanzi" lang="ms">${segHtml(e.seg)}</div><div class="exchange-tr${tr}">${esc(e[lang])}</div></div>
        <button type="button" class="speak-btn" data-say="${i}" aria-label="${L('Écouter la réplique', 'Listen to this line')}"><i class="fa-solid fa-volume-high"></i></button></div></div>`).join('');
    $('grammar').innerHTML = `<h2 class="lesson-grammar-title">${L('Grammaire de la leçon', 'Grammar of the lesson')} <span class="count">${l.grammar.length}</span></h2><div class="grammar-list">${l.grammar.map(g => `<article class="gp">
        <div class="gp-head"><span class="gp-pattern">${esc(g.pattern[lang])}</span></div><h3 class="gp-title">${esc(g.title[lang])}</h3><p class="gp-text">${esc(g.text[lang])}</p>
        <button type="button" class="gp-example" data-say="${g.line}"><i class="fa-solid fa-volume-high" aria-hidden="true"></i><span class="gp-ex-body"><span class="gp-hanzi" lang="ms">${mark(l.lines[g.line].ms, g.mark)}</span><span class="gp-tr${tr}">${esc(l.lines[g.line][lang])}</span></span></button></article>`).join('')}</div>`;
    const words = l.words.map(id => map.get(id)).sort((a, b) => (b.level === l.level) - (a.level === l.level));
    $('vocab').innerHTML = `<div class="lesson-vocab-head"><h2 class="lesson-vocab-title">${L('Vocabulaire de la leçon', 'Lesson vocabulary')}</h2><a class="btn" href="quiz.html?lesson=${l.id}"><i class="fa-solid fa-images" aria-hidden="true"></i> ${L('Apprendre ces mots', 'Learn these words')}</a></div>
      <div class="vocab-grid">${words.map(w => `<button type="button" class="vocab-item${l.level > 1 && w.level === l.level ? ' own' : ''}" data-sheet="${w.id}"><span class="vocab-char" lang="ms">${esc(w.ms)}</span><span class="vocab-fr">${esc(gist(w))}</span></button>`).join('')}</div>`;
    drawDock();
  }
  function drawDock() {
    const l = lesson(), done = reviewed.has(l.id);
    $('btnPlay').innerHTML = S.run ? `<i class="fa-solid fa-stop"></i><span>${L('Arrêter', 'Stop')}</span>` : `<i class="fa-solid fa-play"></i><span>${L('Écouter', 'Listen')}</span>`;
    $('btnReview').classList.toggle('done', done);
    $('btnReview').innerHTML = `<i class="fa-solid ${done ? 'fa-rotate-left' : 'fa-check'}"></i><span>${done ? L('À revoir', 'Needs review') : L('Marquer comme revu', 'Mark as reviewed')}</span>`;
    $('btnNext').hidden = !done || S.at >= set().length - 1;
    for (const [id, on] of [['btnTrans', S.trans], ['btnSlow', S.slow]]) { $(id).classList.toggle('active', on); $(id).setAttribute('aria-pressed', on); }
  }

  // ---------------------------------------------------------------- lecture
  const light = i => document.querySelectorAll('#dialogue .exchange').forEach((x, k) => x.classList.toggle('speaking', k === i));
  function halt() { if (S.run) { S.run = 0; Speech.stop(); } light(-1); drawDock(); }
  let runs = 0;
  async function playAll() {
    if (S.run) { halt(); return; }
    const mine = S.run = ++runs, l = lesson();
    drawDock();
    for (let i = 0; i < l.lines.length && S.run === mine; i++) {
      light(i);
      const row = document.querySelector(`#dialogue [data-line="${i}"]`), r = row.getBoundingClientRect();
      if (r.top < 60 || r.bottom > innerHeight - 160) row.scrollIntoView({ block: 'center', behavior: 'smooth' });
      await Speech.play(l.lines[i].a, l.lines[i].ms, S.slow);
      if (S.run === mine) await new Promise(ok => setTimeout(ok, 350));
    }
    if (S.run === mine) halt();
  }
  async function sayLine(i) {
    halt();
    light(i);
    await Speech.play(lesson().lines[i].a, lesson().lines[i].ms, S.slow);
    light(-1);
  }

  function markDone(on = true) {
    const l = lesson();
    if (on && !reviewed.has(l.id)) {
      const counted = new Set(Store.get('lessons.counted', []));          // une leçon compte une fois dans l'objectif du jour
      if (!counted.has(l.id)) { Progress.add(1); Store.set('lessons.counted', [...counted, l.id]); }
    }
    reviewed[on ? 'add' : 'delete'](l.id);
    Store.set('lessons.reviewed', [...reviewed]);
    drawList(); drawDock();
  }
  function select(i, scroll = true) {
    halt();
    S.at = i;
    const l = lesson();
    history.replaceState(history.state, '', '#' + l.id);
    drawList(); draw();
    Speech.preload(l.lines.map(e => e.a));
    if (scroll) document.querySelector('.lesson-panel').scrollIntoView({ block: 'start' });
    const item = document.querySelector('.lesson-item.active'), box = $('lessonList');
    if (item && box.clientHeight) box.scrollTop = item.offsetTop - box.clientHeight / 2;
  }

  $('lessonList').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) select(+b.dataset.i); });
  $('lessonSelect').addEventListener('change', () => select(+$('lessonSelect').value));
  $('levels').addEventListener('click', e => {
    const b = e.target.closest('[data-level]');
    if (!b || +b.dataset.level === S.level) return;
    S.level = +b.dataset.level; Store.set('lessons.level', S.level);
    select(Math.max(0, set().findIndex(l => !reviewed.has(l.id))), false);
  });
  document.querySelector('.lesson-panel').addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) sayLine(+b.dataset.say); });
  $('btnTrans').addEventListener('click', () => { S.trans = !S.trans; Store.set('lessons.trans', S.trans); document.querySelectorAll('.exchange-tr, .gp-tr').forEach(x => x.classList.toggle('hidden', !S.trans)); drawDock(); });
  $('btnSlow').addEventListener('click', () => { S.slow = !S.slow; drawDock(); });
  $('btnPlay').addEventListener('click', playAll);
  $('btnReview').addEventListener('click', () => markDone(!reviewed.has(lesson().id)));
  $('btnNext').addEventListener('click', () => select(S.at + 1));
  $('btnPractice').addEventListener('click', () => { halt(); Practice.open(lesson(), { lang: Lang.get(), words: map, onDone: () => markDone(true) }); });
  document.addEventListener('click', e => { if (S.run && e.target.closest('[data-sheet], [data-play]')) halt(); }, true);
  Lang.onChange(() => { drawList(); draw(); });

  const open = id => {                                   // lessons.html#di-pasar
    const l = all.find(x => x.id === id);
    if (l) S.level = l.level;
    else if (Store.get('lessons.level')) S.level = Store.get('lessons.level');
    else S.level = set().every(x => reviewed.has(x.id)) ? 2 : 1;
    select(l ? set().indexOf(l) : Math.max(0, set().findIndex(x => !reviewed.has(x.id))), false);
  };
  addEventListener('hashchange', () => open(location.hash.slice(1)));
  open(location.hash.slice(1));
})();
