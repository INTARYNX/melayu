// Exercice d'oreille de la page Sons : trouver des mots qui se ressemblent. Logique pure, testée dans tests/.
const SoundsCore = (() => {
  /** Distance d'édition : nombre de lettres à changer pour passer d'un mot à l'autre. */
  function distance(a, b) {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      row = next;
    }
    return row[b.length];
  }
  const simple = w => /^[a-z]+$/.test(w.ms) && w.ms.length > 2;
  /** Un mot et deux mots proches à l'écrit (deux lettres d'écart au plus) : ils ne se distinguent qu'à l'oreille. */
  function question(words, rnd = Math.random) {
    const pool = words.filter(simple);
    for (let n = 0; n < 200; n++) {
      const w = pool[Math.floor(rnd() * pool.length)];
      const close = pool.filter(x => x !== w && distance(x.ms, w.ms) <= 2).map(x => [rnd(), x]).sort((a, b) => a[0] - b[0]).slice(0, 2).map(x => x[1]);
      if (close.length === 2) return { word: w, choices: [w, ...close].map(x => [rnd(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]) };
    }
    return null;
  }
  return { distance, question };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = SoundsCore;
