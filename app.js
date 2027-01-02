// Dictionnaire : recherche dans le malais (et ses formes), le français et l'anglais ; liste à gauche, fiche à droite (ou en feuille sur téléphone).
(async () => {
  const $ = id => document.getElementById(id);
  const PAGE = 60, wide = matchMedia('(min-width: 801px)');
  let list = [], map = new Map(), shown = PAGE, active = null;
  const S = { level: Store.get('dict.level', 0), cat: '', q: '' };
  const start = decodeURIComponent(location.hash.slice(1));

  try { ({ list, map } = await Data.words()); }
  catch { $('list').innerHTML = `<p class="empty">${L('Chargement impossible. Vérifie ta connexion, puis recharge la page.', 'Could not load. Check your connection, then reload the page.')}</p>`; return; }

  const results = () => DictSearch.search(list.filter(w => (!S.level || w.level === S.level) && (!S.cat || w.cat === S.cat)), S.q);

  function render() {
    const found = results();
    $('count').textContent = `${found.length} ${found.length > 1 ? L('mots', 'words') : L('mot', 'word')}`;
    $('list').innerHTML = found.slice(0, shown).map(w => `<button type="button" class="char-row${w === active ? ' active' : ''}" data-id="${w.id}">
        ${w.pic ? Pic.html(w, 'thumb') : `<span class="thumb" aria-hidden="true">${esc(w.ms[0])}</span>`}
        <span><span class="char-row-word" lang="ms">${esc(w.ms)}</span><span class="char-row-meaning">${w.std ? '<b class="row-tag">Sarawak</b> ' : ''}${esc(w[Lang.get()])}</span></span></button>`).join('')
      + (found.length > shown ? `<button type="button" class="btn char-more" id="more">${L('Voir la suite', 'Show more')}</button>` : '')
      || `<p class="empty">${L('Aucun mot trouvé. Essaie un autre mot, ou un autre niveau.', 'No word found. Try another word or another level.')}</p>`;
    Pic.mount($('list'), true);
    document.querySelectorAll('#levels button').forEach(b => { const on = +b.dataset.level === S.level; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
  }
  function detail() {
    if (!active) return;
    $('detail').innerHTML = WordSheet.html(active, 'h2');
    Pic.mount($('detail'));
  }
  function choose(w, speak) {
    active = w;
    document.querySelectorAll('.char-row').forEach(r => r.classList.toggle('active', r.dataset.id === w.id));
    if (!wide.matches) { WordSheet.open(w.id); return; }
    history.replaceState(history.state, '', '#' + w.id);
    detail();
    if (speak) Speech.play('w/' + w.id, w.ms);
  }
  function categories() {
    const cats = [...new Set(list.filter(w => !S.level || w.level === S.level).map(w => w.cat))];
    if (!cats.includes(S.cat)) S.cat = '';
    $('cat').innerHTML = `<option value="">${L('Tous les thèmes', 'All topics')}</option>` + cats.map(c => `<option value="${esc(c)}"${c === S.cat ? ' selected' : ''}>${esc(DictSearch.CATS[c][Lang.get()])}</option>`).join('');
  }

  $('list').addEventListener('click', e => {
    if (e.target.closest('#more')) { shown += PAGE; render(); return; }
    const row = e.target.closest('.char-row');
    if (row) choose(map.get(row.dataset.id), true);
  });
  $('q').addEventListener('input', () => { S.q = $('q').value; shown = PAGE; $('list').scrollTop = 0; render(); const panel = $('list').closest('.sidebar'); if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView(); });   // sur téléphone c'est la page qui défile
  $('q').addEventListener('keydown', e => { if (e.key === 'Enter') { const w = results()[0]; if (w) choose(w, true); } });
  $('cat').addEventListener('change', () => { S.cat = $('cat').value; shown = PAGE; render(); });
  $('levels').addEventListener('click', e => {
    const b = e.target.closest('[data-level]');
    if (!b) return;
    S.level = +b.dataset.level; Store.set('dict.level', S.level); shown = PAGE; categories(); render();
  });
  Lang.onChange(() => { categories(); render(); detail(); });

  categories();
  if (map.has(start)) { S.level = 0; categories(); render(); choose(map.get(start)); document.querySelector('.char-row.active')?.scrollIntoView({ block: 'center' }); }
  else { render(); if (wide.matches) choose(results()[0] || list[0]); }
})();
