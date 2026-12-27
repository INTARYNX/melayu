// Accueil : dessins fixes, et la question d'essai. Les sons ([data-play]) sont gérés par core.js.
(() => {
  Pic.mount(document, true);
  const out = document.getElementById('tryOut');
  let last = null;
  const text = b => { out.textContent = `${b.dataset.ok === '1' ? L('Oui, ', 'Yes, ') : L('Non, ici c’est ', 'No, this is ')}${b.dataset.ms} : ${L(b.dataset.fr, b.dataset.enW)}.`; };
  document.querySelector('.try-pics').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    b.classList.add(b.dataset.ok === '1' ? 'good' : 'bad');
    last = b;
    text(b);
    Speech.play('w/' + b.dataset.id, b.dataset.ms);
  });
  Lang.onChange(() => last && text(last));
})();
