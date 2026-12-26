// Page Sons : l'exercice d'oreille. Le tableau des sons est dans la page (scripts/pages.mjs), les boutons sont gérés par core.js.
(async () => {
  const $ = id => document.getElementById(id);
  const { list } = await Data.words().catch(() => ({ list: [] }));
  if (!list.length) return;
  const standard = list.filter(w => w.level < 3);        // l'oreille s'exerce sur une seule variété, donc une seule voix
  let Q = null, good = 0, total = 0;
  const say = () => Speech.play('w/' + Q.word.id, Q.word.ms);
  function next(auto) {
    Q = SoundsCore.question(standard);
    $('earChoices').innerHTML = Q.choices.map(w => `<button type="button" data-id="${w.id}" lang="ms">${esc(w.ms)}</button>`).join('');
    $('earNext').hidden = true;
    out();
    if (auto) say();
  }
  function out(picked) {
    $('earScore').textContent = total ? `${good} / ${total}` : '';
    $('earOut').textContent = !picked ? L('Écoute, puis touche le mot que tu entends.', 'Listen, then tap the word you hear.')
      : `${picked === Q.word ? L('Oui', 'Yes') : L('Non', 'No')} : ${Q.word.ms}, ${gist(Q.word)}.`;
  }
  let picked = null;
  $('earChoices').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || !$('earNext').hidden) return;
    picked = list.find(w => w.id === b.dataset.id);
    total++; if (picked === Q.word) good++;
    $('earChoices').querySelectorAll('button').forEach(x => x.classList.toggle('right', x.dataset.id === Q.word.id));
    if (picked !== Q.word) b.classList.add('wrong');
    $('earNext').hidden = false;
    out(picked);
    say();
    $('earNext').focus({ preventScroll: true });
  });
  $('earPlay').addEventListener('click', say);
  $('earNext').addEventListener('click', () => { picked = null; next(true); });
  Lang.onChange(() => out(picked));
  next(false);
})();
