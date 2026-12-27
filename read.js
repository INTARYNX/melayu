// Pages à lire (textes, contes, dialogues, grammaire, fiches) : images, traduction masquée ou non, lecture suivie.
(() => {
  Pic.mount(document, document.querySelectorAll('canvas[data-scene]').length > 1);      // une liste reste fixe, la page d'un seul dessin est animée
  const main = document.querySelector('.seo-main'), tr = document.getElementById('btnTr'), all = document.getElementById('playAll'), slow = document.getElementById('btnSlow');
  const lines = [...document.querySelectorAll('.ph')];
  const press = (b, on) => b?.setAttribute('aria-pressed', String(on));
  let slowly = false, run = 0, runs = 0;
  if (tr) {
    const show = on => { main.classList.toggle('no-tr', !on); press(tr, on); Store.set('read.trans', on); };
    show(Store.get('read.trans', true));
    tr.addEventListener('click', () => show(main.classList.contains('no-tr')));
  }
  slow?.addEventListener('click', () => { slowly = !slowly; press(slow, slowly); });
  const light = el => lines.forEach(l => l.classList.toggle('on', l === el));
  const label = () => { if (all) all.innerHTML = run ? `<i class="fa-solid fa-stop"></i> ${L('Arrêter', 'Stop')}` : `<i class="fa-solid fa-play"></i> ${L('Tout écouter', 'Listen to all')}`; };
  const halt = () => { run = 0; Speech.stop(); light(null); label(); };
  const say = b => Speech.play(b.dataset.say, b.dataset.ms, slowly);
  document.addEventListener('click', async e => {
    const b = e.target.closest?.('[data-say]');
    if (!b) return;
    halt();
    const row = b.closest('.ph');
    light(row);
    await say(b);
    if (!run) row?.classList.remove('on');
  });
  all?.addEventListener('click', async () => {
    if (run) { halt(); return; }
    const mine = run = ++runs;
    label();
    for (const row of lines) {
      light(row);
      const r = row.getBoundingClientRect();
      if (r.top < 80 || r.bottom > innerHeight - 120) row.scrollIntoView({ block: 'center', behavior: 'smooth' });
      await say(row.querySelector('[data-say]'));
      if (run !== mine) return;
      await new Promise(ok => setTimeout(ok, 350));
      if (run !== mine) return;
    }
    halt();
  });
  Lang.onChange(label);
  label();
})();
